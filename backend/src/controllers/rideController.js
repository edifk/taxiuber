const User = require('../models/User');
const Ride = require('../models/Ride');

// Calcular tarifa estimada (basada en distancia)
const calcularTarifa = (distanciaKm) => {
  const tarifaBase = 5.00; // S/.
  const precioPorKm = 2.50; // S/. por km
  return Math.round((tarifaBase + distanciaKm * precioPorKm) * 100) / 100;
};

// Solicitar un viaje
exports.solicitarViaje = async (req, res) => {
  try {
    const { origen, destino, distancia, duracion } = req.body;

    if (!origen || !destino) {
      return res.status(400).json({ mensaje: 'Origen y destino requeridos' });
    }

    const tarifa = calcularTarifa(distancia || 5);

    const ride = await Ride.create({
      pasajero: req.usuarioId,
      origen: {
        direccion: origen.direccion,
        coordinates: origen.coordinates,
      },
      destino: {
        direccion: destino.direccion,
        coordinates: destino.coordinates,
      },
      distancia: distancia || 0,
      duracion: duracion || 0,
      tarifa,
      estado: 'buscando_conductor',
    });

    // Buscar conductores cercanos al origen
    const conductores = await User.find({
      rol: 'conductor',
      online: true,
      enViaje: false,
      ubicacion: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: origen.coordinates,
          },
          $maxDistance: 5000, // 5km
        },
      },
    }).limit(5);

    // Emitir evento a conductores cercanos (se maneja desde socket)
    // El cliente socket se encargará de notificar

    const ridePopulated = await Ride.findById(ride._id)
      .populate('pasajero', 'nombre foto telefono');

    res.status(201).json({
      mensaje: 'Viaje solicitado, buscando conductor...',
      ride: ridePopulated,
      conductoresCercanos: conductores.map(c => c._id),
    });
  } catch (error) {
    console.error('Error al solicitar viaje:', error);
    res.status(500).json({ mensaje: 'Error al solicitar viaje' });
  }
};

// Conductor acepta un viaje
exports.aceptarViaje = async (req, res) => {
  try {
    const { rideId } = req.params;

    const ride = await Ride.findById(rideId);

    if (!ride) {
      return res.status(404).json({ mensaje: 'Viaje no encontrado' });
    }

    if (ride.estado !== 'buscando_conductor') {
      return res.status(400).json({ mensaje: 'Este viaje ya tiene un conductor asignado' });
    }

    // Verificar que el usuario es conductor
    const conductor = await User.findById(req.usuarioId);
    if (conductor.rol !== 'conductor') {
      return res.status(403).json({ mensaje: 'Solo los conductores pueden aceptar viajes' });
    }

    ride.conductor = req.usuarioId;
    ride.estado = 'conductor_asignado';
    await ride.save();

    conductor.enViaje = true;
    await conductor.save();

    const ridePopulated = await Ride.findById(ride._id)
      .populate('pasajero', 'nombre foto telefono')
      .populate('conductor', 'nombre foto telefono vehiculo ubicacion');

    res.json({
      mensaje: 'Viaje aceptado',
      ride: ridePopulated,
    });
  } catch (error) {
    console.error('Error al aceptar viaje:', error);
    res.status(500).json({ mensaje: 'Error al aceptar viaje' });
  }
};

// Actualizar estado del viaje
exports.actualizarEstadoViaje = async (req, res) => {
  try {
    const { rideId } = req.params;
    const { estado } = req.body;

    const estadosValidos = [
      'conductor_en_camino',
      'viaje_en_curso',
      'finalizado',
      'cancelado',
    ];

    if (!estadosValidos.includes(estado)) {
      return res.status(400).json({ mensaje: 'Estado inválido' });
    }

    const ride = await Ride.findById(rideId);

    if (!ride) {
      return res.status(404).json({ mensaje: 'Viaje no encontrado' });
    }

    ride.estado = estado;
    await ride.save();

    // Si finaliza o cancela, liberar al conductor
    if (['finalizado', 'cancelado'].includes(estado) && ride.conductor) {
      await User.findByIdAndUpdate(ride.conductor, { enViaje: false });
    }

    const ridePopulated = await Ride.findById(ride._id)
      .populate('pasajero', 'nombre foto telefono')
      .populate('conductor', 'nombre foto telefono vehiculo ubicacion');

    res.json({ ride: ridePopulated });
  } catch (error) {
    console.error('Error al actualizar estado:', error);
    res.status(500).json({ mensaje: 'Error al actualizar estado' });
  }
};

// Obtener viajes del usuario
exports.misViajes = async (req, res) => {
  try {
    const rol = req.usuarioRol;
    const filtro = rol === 'conductor'
      ? { conductor: req.usuarioId }
      : { pasajero: req.usuarioId };

    const viajes = await Ride.find(filtro)
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('pasajero', 'nombre foto')
      .populate('conductor', 'nombre foto vehiculo');

    res.json({ viajes });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener viajes' });
  }
};

// Obtener viaje activo
exports.viajeActivo = async (req, res) => {
  try {
    const ride = await Ride.findOne({
      $or: [
        { pasajero: req.usuarioId },
        { conductor: req.usuarioId },
      ],
      estado: { $nin: ['finalizado', 'cancelado'] },
    })
      .populate('pasajero', 'nombre foto telefono')
      .populate('conductor', 'nombre foto telefono vehiculo ubicacion');

    if (!ride) {
      return res.json({ ride: null });
    }

    res.json({ ride });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener viaje activo' });
  }
};

// Obtener viaje por ID
exports.getViaje = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.rideId)
      .populate('pasajero', 'nombre foto telefono')
      .populate('conductor', 'nombre foto telefono vehiculo ubicacion');

    if (!ride) {
      return res.status(404).json({ mensaje: 'Viaje no encontrado' });
    }

    res.json({ ride });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener viaje' });
  }
};

// Limpiar viajes activos (para testing/debug - cancela todos los viajes activos del usuario)
exports.limpiarViajes = async (req, res) => {
  try {
    const result = await Ride.updateMany(
      {
        $or: [
          { pasajero: req.usuarioId },
          { conductor: req.usuarioId },
        ],
        estado: { $nin: ['finalizado', 'cancelado'] },
      },
      {
        $set: { estado: 'cancelado' },
      }
    );

    // Liberar conductores
    if (result.modifiedCount > 0) {
      await User.findByIdAndUpdate(req.usuarioId, { enViaje: false });
    }

    res.json({
      mensaje: `Se cancelaron ${result.modifiedCount} viajes activos`,
      viajesLimpiados: result.modifiedCount,
    });
  } catch (error) {
    console.error('Error al limpiar viajes:', error);
    res.status(500).json({ mensaje: 'Error al limpiar viajes' });
  }
};

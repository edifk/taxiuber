const User = require('../models/User');

// Actualizar ubicación del conductor
exports.actualizarUbicacion = async (req, res) => {
  try {
    const { lat, lng } = req.body;

    if (lat === undefined || lng === undefined) {
      return res.status(400).json({ mensaje: 'Latitud y longitud requeridas' });
    }

    const usuario = await User.findByIdAndUpdate(
      req.usuarioId,
      {
        $set: {
          ubicacion: {
            type: 'Point',
            coordinates: [lng, lat],
          },
        },
      },
      { new: true }
    );

    res.json({ mensaje: 'Ubicación actualizada', ubicacion: usuario.ubicacion });
  } catch (error) {
    console.error('Error al actualizar ubicación:', error);
    res.status(500).json({ mensaje: 'Error al actualizar ubicación' });
  }
};

// Cambiar estado online/offline
exports.cambiarEstado = async (req, res) => {
  try {
    const { online } = req.body;
    const usuario = await User.findByIdAndUpdate(
      req.usuarioId,
      { $set: { online } },
      { new: true }
    );

    res.json({
      mensaje: online ? 'Conductor en línea' : 'Conductor fuera de línea',
      online: usuario.online,
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al cambiar estado' });
  }
};

// Obtener conductores cercanos
exports.conductoresCercanos = async (req, res) => {
  try {
    const { lat, lng, radio = 5000 } = req.query; // radio en metros

    if (!lat || !lng) {
      return res.status(400).json({ mensaje: 'Latitud y longitud requeridas' });
    }

    const conductores = await User.find({
      rol: 'conductor',
      online: true,
      enViaje: false,
      ubicacion: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          $maxDistance: parseInt(radio),
        },
      },
    }).select('nombre foto ubicacion vehiculo calificacion');

    res.json({ conductores });
  } catch (error) {
    console.error('Error al buscar conductores:', error);
    res.status(500).json({ mensaje: 'Error al buscar conductores' });
  }
};

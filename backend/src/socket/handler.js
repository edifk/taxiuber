const User = require('../models/User');
const jwt = require('jsonwebtoken');

const socketHandler = (io) => {
  // Middleware de autenticación para socket
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Token no proporcionado'));
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.usuarioId = decoded.id;
      socket.usuarioRol = decoded.rol;
      next();
    } catch (error) {
      next(new Error('Token inválido'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`Usuario conectado: ${socket.usuarioId} (${socket.usuarioRol})`);

    // Unirse a sala personal
    socket.join(`usuario:${socket.usuarioId}`);

    // --- Conductor: Actualizar ubicación en tiempo real ---
    socket.on('driver:ubicacion', async (data) => {
      if (socket.usuarioRol !== 'conductor') return;

      try {
        const { lat, lng } = data;
        await User.findByIdAndUpdate(socket.usuarioId, {
          ubicacion: {
            type: 'Point',
            coordinates: [lng, lat],
          },
        });

        // Emitir ubicación a la sala del viaje activo (si tiene)
        if (socket.rideId) {
          io.to(`ride:${socket.rideId}`).emit('ride:ubicacion_conductor', {
            conductorId: socket.usuarioId,
            lat,
            lng,
          });
        }
      } catch (error) {
        console.error('Error actualizando ubicación socket:', error);
      }
    });

    // --- Conductor: Online/Offline ---
    socket.on('driver:online', async () => {
      if (socket.usuarioRol !== 'conductor') return;
      await User.findByIdAndUpdate(socket.usuarioId, { online: true });
      socket.join('conductores_disponibles');
      console.log(`Conductor online: ${socket.usuarioId}`);
    });

    socket.on('driver:offline', async () => {
      if (socket.usuarioRol !== 'conductor') return;
      await User.findByIdAndUpdate(socket.usuarioId, { online: false });
      socket.leave('conductores_disponibles');
      console.log(`Conductor offline: ${socket.usuarioId}`);
    });

    // --- Pasajero: Solicitar viaje (notificar a conductores) ---
    socket.on('passenger:solicitar_viaje', async (data) => {
      const { rideId, lat, lng } = data;

      // 1. Buscar conductores cercanos (radio 5km)
      let conductores = await User.find({
        rol: 'conductor',
        online: true,
        enViaje: false,
        ubicacion: {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: [lng, lat],
            },
            $maxDistance: 5000,
          },
        },
      }).limit(5);

      // 2. Si no hay conductores cercanos, buscar CUALQUIER conductor online (fallback)
      if (conductores.length === 0) {
        console.log('⚠️ No hay conductores cercanos, buscando cualquier conductor online...');
        conductores = await User.find({
          rol: 'conductor',
          online: true,
          enViaje: false,
        }).limit(5);
      }

      // 3. Notificar a conductores
      conductores.forEach((conductor) => {
        io.to(`usuario:${conductor._id}`).emit('driver:nuevo_viaje', {
          rideId,
          pasajeroId: socket.usuarioId,
          origen: data.origen,
          destino: data.destino,
          distancia: data.distancia,
          tarifa: data.tarifa,
        });
      });

      socket.join(`ride:${rideId}`);
      socket.rideId = rideId;

      console.log(`Viaje ${rideId} solicitado, ${conductores.length} conductores notificados`);
    });

    // --- Conductor: Aceptar viaje ---
    socket.on('driver:aceptar_viaje', async (data) => {
      const { rideId } = data;

      socket.join(`ride:${rideId}`);
      socket.rideId = rideId;

      // Notificar al pasajero que un conductor aceptó
      io.to(`ride:${rideId}`).emit('passenger:conductor_asignado', {
        conductorId: socket.usuarioId,
        mensaje: 'Conductor asignado',
      });

      // Notificar a otros conductores que el viaje ya no está disponible
      io.to('conductores_disponibles').emit('driver:viaje_ocupado', { rideId });
    });

    // --- Conductor: Actualizar estado del viaje ---
    socket.on('ride:cambiar_estado', (data) => {
      const { rideId, estado } = data;
      io.to(`ride:${rideId}`).emit('ride:estado_actualizado', { rideId, estado });
    });

    // --- Conductor: Dejar sala del viaje ---
    socket.on('ride:finalizar', (data) => {
      if (socket.rideId) {
        socket.leave(`ride:${socket.rideId}`);
        socket.rideId = null;
      }
    });

    // --- Desconexión ---
    socket.on('disconnect', async () => {
      console.log(`Usuario desconectado: ${socket.usuarioId}`);

      if (socket.usuarioRol === 'conductor') {
        await User.findByIdAndUpdate(socket.usuarioId, { online: false });
      }

      if (socket.rideId) {
        socket.leave(`ride:${socket.rideId}`);
      }
    });
  });
};

module.exports = socketHandler;

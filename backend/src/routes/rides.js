const express = require('express');
const router = express.Router();
const rideController = require('../controllers/rideController');
const authMiddleware = require('../middleware/auth');

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// POST /api/rides - Solicitar viaje
router.post('/', rideController.solicitarViaje);

// PUT /api/rides/:rideId/aceptar - Conductor acepta viaje
router.put('/:rideId/aceptar', rideController.aceptarViaje);

// PUT /api/rides/:rideId/estado - Actualizar estado del viaje
router.put('/:rideId/estado', rideController.actualizarEstadoViaje);

// GET /api/rides/mis-viajes - Obtener viajes del usuario
router.get('/mis-viajes', rideController.misViajes);

// GET /api/rides/activo - Obtener viaje activo
router.get('/activo', rideController.viajeActivo);

// GET /api/rides/:rideId - Obtener viaje por ID
router.get('/:rideId', rideController.getViaje);

// DELETE /api/rides/limpiar - Cancelar todos los viajes activos (para debug/testing)
router.delete('/limpiar', rideController.limpiarViajes);

module.exports = router;

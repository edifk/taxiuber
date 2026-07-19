const express = require('express');
const router = express.Router();
const driverController = require('../controllers/driverController');
const authMiddleware = require('../middleware/auth');

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// PUT /api/drivers/ubicacion - Actualizar ubicación del conductor
router.put('/ubicacion', driverController.actualizarUbicacion);

// PUT /api/drivers/estado - Cambiar estado online/offline
router.put('/estado', driverController.cambiarEstado);

// GET /api/drivers/cercanos - Obtener conductores cercanos
router.get('/cercanos', driverController.conductoresCercanos);

module.exports = router;

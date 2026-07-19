const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');
const { validateRegister, validateLogin, validateCompletarPerfil } = require('../middleware/validators');

// POST /api/auth/register - Registro con email y contraseña
router.post('/register', validateRegister, authController.register);

// POST /api/auth/login - Inicio de sesión con email y contraseña
router.post('/login', validateLogin, authController.login);

// POST /api/auth/google - Login/registro con Google
router.post('/google', authController.googleLogin);

// PUT /api/auth/completar-perfil - Completar perfil (para usuarios de Google)
router.put('/completar-perfil', authMiddleware, validateCompletarPerfil, authController.completarPerfil);

// PUT /api/auth/rol - Cambiar rol
router.put('/rol', authMiddleware, authController.cambiarRol);

// GET /api/auth/perfil - Obtener perfil
router.get('/perfil', authMiddleware, authController.getPerfil);

// PUT /api/auth/perfil - Actualizar perfil
router.put('/perfil', authMiddleware, authController.actualizarPerfil);

// POST /api/auth/demo - Login demo (para pruebas)
router.post('/demo', authController.demoLogin);

module.exports = router;

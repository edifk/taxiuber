const { OAuth2Client } = require('google-auth-library');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generarToken = (usuario) => {
  return jwt.sign(
    { id: usuario._id, email: usuario.email, rol: usuario.rol },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );
};

const formatearUsuario = (usuario) => ({
  id: usuario._id,
  nombre: usuario.nombre,
  apellido: usuario.apellido,
  email: usuario.email,
  foto: usuario.foto,
  telefono: usuario.telefono,
  fechaNacimiento: usuario.fechaNacimiento,
  rol: usuario.rol,
  vehiculo: usuario.vehiculo,
  perfilCompleto: usuario.perfilCompleto,
});

// ──────────────────────────────────────────────
// REGISTRO manual (email + password)
// ──────────────────────────────────────────────
exports.register = async (req, res) => {
  try {
    const { nombre, apellido, email, password, telefono, rol, fechaNacimiento, vehiculo } = req.body;

    // Verificar si el email ya existe
    const existe = await User.findOne({ email });
    if (existe) {
      return res.status(400).json({ mensaje: 'Este email ya está registrado. ¿Deseas iniciar sesión?' });
    }

    // Hash de contraseña
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Crear usuario
    const userData = {
      nombre: nombre.trim(),
      apellido: apellido.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      telefono,
      rol,
    };

    if (fechaNacimiento) {
      userData.fechaNacimiento = new Date(fechaNacimiento);
    }

    if (rol === 'conductor' && vehiculo) {
      userData.vehiculo = { ...vehiculo };
    }

    // Los usuarios registrados manualmente tienen perfil completo
    userData.perfilCompleto = true;

    const usuario = await User.create(userData);
    const authToken = generarToken(usuario);

    res.status(201).json({
      mensaje: 'Cuenta creada exitosamente',
      token: authToken,
      usuario: formatearUsuario(usuario),
    });
  } catch (error) {
    console.error('Error en registro:', error);
    if (error.code === 11000) {
      return res.status(400).json({ mensaje: 'Este email ya está registrado' });
    }
    res.status(500).json({ mensaje: 'Error al crear cuenta' });
  }
};

// ──────────────────────────────────────────────
// LOGIN (email + password)
// ──────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Buscar usuario e incluir password explícitamente
    const usuario = await User.findOne({ email }).select('+password');

    if (!usuario) {
      return res.status(401).json({ mensaje: 'Email o contraseña incorrectos' });
    }

    // Si el usuario se registró con Google y no tiene password
    if (!usuario.password) {
      return res.status(401).json({
        mensaje: 'Esta cuenta fue creada con Google. Inicia sesión con Google.',
        loginConGoogle: true,
      });
    }

    // Verificar contraseña
    const esValida = await bcrypt.compare(password, usuario.password);
    if (!esValida) {
      return res.status(401).json({ mensaje: 'Email o contraseña incorrectos' });
    }

    const authToken = generarToken(usuario);

    res.json({
      mensaje: 'Inicio de sesión exitoso',
      token: authToken,
      usuario: formatearUsuario(usuario),
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ mensaje: 'Error al iniciar sesión' });
  }
};

// ──────────────────────────────────────────────
// LOGIN / REGISTRO con Google
// ──────────────────────────────────────────────
exports.googleLogin = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ mensaje: 'Token de Google requerido' });
    }

    // Verificar token de Google
    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { sub: googleId, email, given_name, family_name, picture } = payload;

    // Buscar usuario por googleId o email
    let usuario = await User.findOne({
      $or: [
        { googleId },
        { email: email?.toLowerCase() },
      ],
    });

    if (usuario) {
      // Usuario existente - actualizar googleId si no lo tenía
      if (!usuario.googleId) {
        usuario.googleId = googleId;
      }
      if (picture && !usuario.foto) {
        usuario.foto = picture;
      }
      await usuario.save();
    } else {
      // Crear nuevo usuario con datos de Google
      const userData = {
        googleId,
        email: email?.toLowerCase(),
        nombre: given_name || 'Usuario',
        apellido: family_name || '',
        foto: picture || '',
        telefono: '', // Se pedirá después
        rol: 'pasajero', // Por defecto pasajero
        perfilCompleto: false, // Necesita completar datos
      };
      usuario = await User.create(userData);
    }

    const authToken = generarToken(usuario);

    res.json({
      token: authToken,
      usuario: formatearUsuario(usuario),
      necesitaCompletarPerfil: !usuario.perfilCompleto || !usuario.telefono,
    });
  } catch (error) {
    console.error('Error en login Google:', error);
    res.status(500).json({ mensaje: 'Error al iniciar sesión con Google' });
  }
};

// ──────────────────────────────────────────────
// COMPLETAR PERFIL (para usuarios de Google)
// ──────────────────────────────────────────────
exports.completarPerfil = async (req, res) => {
  try {
    const { nombre, apellido, telefono, fechaNacimiento, rol, vehiculo } = req.body;
    const usuario = await User.findById(req.usuarioId);

    if (!usuario) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }

    if (nombre) usuario.nombre = nombre.trim();
    if (apellido) usuario.apellido = apellido.trim();
    if (telefono) usuario.telefono = telefono;
    if (fechaNacimiento) usuario.fechaNacimiento = new Date(fechaNacimiento);
    if (rol && ['pasajero', 'conductor'].includes(rol)) {
      usuario.rol = rol;
    }
    if (rol === 'conductor' && vehiculo) {
      usuario.vehiculo = { ...usuario.vehiculo, ...vehiculo };
    }

    // Verificar si el perfil está completo
    const completo = usuario.nombre && usuario.apellido && usuario.telefono;
    usuario.perfilCompleto = completo;

    await usuario.save();

    // Generar nuevo token con el rol actualizado
    const authToken = generarToken(usuario);

    res.json({
      mensaje: 'Perfil actualizado exitosamente',
      token: authToken,
      usuario: formatearUsuario(usuario),
    });
  } catch (error) {
    console.error('Error al completar perfil:', error);
    res.status(500).json({ mensaje: 'Error al actualizar perfil' });
  }
};

// ──────────────────────────────────────────────
// CAMBIAR ROL
// ──────────────────────────────────────────────
exports.cambiarRol = async (req, res) => {
  try {
    const { rol, vehiculo } = req.body;
    const usuario = await User.findById(req.usuarioId);

    if (!usuario) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }

    if (!['pasajero', 'conductor'].includes(rol)) {
      return res.status(400).json({ mensaje: 'Rol inválido' });
    }

    usuario.rol = rol;

    if (rol === 'conductor' && vehiculo) {
      usuario.vehiculo = { ...usuario.vehiculo, ...vehiculo };
    }

    await usuario.save();

    res.json({
      mensaje: `Rol cambiado a ${rol}`,
      usuario: formatearUsuario(usuario),
    });
  } catch (error) {
    console.error('Error al cambiar rol:', error);
    res.status(500).json({ mensaje: 'Error al cambiar rol' });
  }
};

// ──────────────────────────────────────────────
// OBTENER PERFIL
// ──────────────────────────────────────────────
exports.getPerfil = async (req, res) => {
  try {
    const usuario = await User.findById(req.usuarioId).select('-__v');
    if (!usuario) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }
    res.json({ usuario: formatearUsuario(usuario) });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener perfil' });
  }
};

// ──────────────────────────────────────────────
// ACTUALIZAR PERFIL
// ──────────────────────────────────────────────
exports.actualizarPerfil = async (req, res) => {
  try {
    const { telefono, vehiculo } = req.body;
    const actualizacion = {};

    if (telefono) {
      if (!/^9\d{8}$/.test(telefono)) {
        return res.status(400).json({ mensaje: 'El teléfono debe tener 9 dígitos y empezar con 9' });
      }
      actualizacion.telefono = telefono;
    }
    if (vehiculo) actualizacion.vehiculo = vehiculo;

    const usuario = await User.findByIdAndUpdate(
      req.usuarioId,
      { $set: actualizacion },
      { new: true }
    );

    if (!usuario) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }

    res.json({ usuario: formatearUsuario(usuario) });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al actualizar perfil' });
  }
};

// ──────────────────────────────────────────────
// LOGIN DEMO (mantener para pruebas, pero oculto en frontend)
// ──────────────────────────────────────────────
exports.demoLogin = async (req, res) => {
  try {
    const { rol } = req.body;

    if (!['pasajero', 'conductor'].includes(rol)) {
      return res.status(400).json({ mensaje: 'Rol inválido' });
    }

    let usuario = await User.findOne({ email: `demo.${rol}@taxiuber.local` });

    if (!usuario) {
      usuario = await User.create({
        email: `demo.${rol}@taxiuber.local`,
        nombre: rol === 'conductor' ? 'Carlos' : 'María',
        apellido: 'Demo',
        telefono: '999888777',
        fechaNacimiento: new Date('1990-01-01'),
        rol: rol,
        perfilCompleto: true,
        vehiculo: rol === 'conductor' ? {
          marca: 'Toyota',
          modelo: 'Corolla',
          año: '2022',
          placa: 'ABC-123',
          color: 'Blanco',
        } : {},
      });
    }

    const authToken = generarToken(usuario);

    res.json({
      token: authToken,
      usuario: formatearUsuario(usuario),
    });
  } catch (error) {
    console.error('Error en login demo:', error);
    res.status(500).json({ mensaje: 'Error al iniciar sesión demo' });
  }
};

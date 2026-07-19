const validateRegister = (req, res, next) => {
  const { nombre, apellido, email, password, telefono, rol, fechaNacimiento } = req.body;
  const errors = [];

  // Nombre
  if (!nombre || nombre.trim().length < 2) {
    errors.push('El nombre debe tener al menos 2 caracteres');
  }

  // Apellido
  if (!apellido || apellido.trim().length < 2) {
    errors.push('El apellido debe tener al menos 2 caracteres');
  }

  // Email
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('El email no es válido');
  }

  // Password
  if (!password || password.length < 6) {
    errors.push('La contraseña debe tener al menos 6 caracteres');
  }

  // Teléfono Perú: 9 dígitos, empieza con 9
  if (!telefono || !/^9\d{8}$/.test(telefono)) {
    errors.push('El teléfono debe tener 9 dígitos y empezar con 9');
  }

  // Rol
  if (!rol || !['pasajero', 'conductor'].includes(rol)) {
    errors.push('El rol debe ser "pasajero" o "conductor"');
  }

  // Fecha de nacimiento (requerida para conductores)
  if (rol === 'conductor') {
    if (!fechaNacimiento) {
      errors.push('La fecha de nacimiento es requerida para conductores');
    } else {
      const fecha = new Date(fechaNacimiento);
      const hoy = new Date();
      const edad = hoy.getFullYear() - fecha.getFullYear();
      if (edad < 18) {
        errors.push('Debes ser mayor de 18 años para ser conductor');
      }
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({ mensaje: 'Datos inválidos', errors });
  }

  next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  const errors = [];

  if (!email) errors.push('El email es requerido');
  if (!password) errors.push('La contraseña es requerida');

  if (errors.length > 0) {
    return res.status(400).json({ mensaje: 'Datos inválidos', errors });
  }

  next();
};

const validateCompletarPerfil = (req, res, next) => {
  const { nombre, apellido, telefono, fechaNacimiento } = req.body;
  const errors = [];

  if (nombre && nombre.trim().length < 2) {
    errors.push('El nombre debe tener al menos 2 caracteres');
  }

  if (apellido && apellido.trim().length < 2) {
    errors.push('El apellido debe tener al menos 2 caracteres');
  }

  if (telefono && !/^9\d{8}$/.test(telefono)) {
    errors.push('El teléfono debe tener 9 dígitos y empezar con 9');
  }

  if (fechaNacimiento) {
    const fecha = new Date(fechaNacimiento);
    const hoy = new Date();
    const edad = hoy.getFullYear() - fecha.getFullYear();
    if (edad < 18) {
      errors.push('Debes ser mayor de 18 años');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({ mensaje: 'Datos inválidos', errors });
  }

  next();
};

module.exports = { validateRegister, validateLogin, validateCompletarPerfil };

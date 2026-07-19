const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  googleId: {
    type: String,
    unique: true,
    sparse: true,
  },
  email: {
    type: String,
    unique: true,
    lowercase: true,
    sparse: true, // Allow null for Google-only users who haven't set email
  },
  password: {
    type: String,
    select: false, // Never return password by default
  },
  nombre: {
    type: String,
    required: true,
    trim: true,
  },
  apellido: {
    type: String,
    required: true,
    trim: true,
  },
  fechaNacimiento: {
    type: Date,
    required: function() { return this.rol === 'conductor'; },
  },
  telefono: {
    type: String,
    required: true,
    validate: {
      validator: function(v) {
        // Teléfono Perú: 9 dígitos, empieza con 9
        return /^9\d{8}$/.test(v);
      },
      message: props => `${props.value} no es un número de teléfono válido (9 dígitos, debe empezar con 9)`,
    },
  },
  foto: {
    type: String,
    default: '',
  },
  rol: {
    type: String,
    enum: ['pasajero', 'conductor'],
    default: 'pasajero',
  },
  perfilCompleto: {
    type: Boolean,
    default: false,
  },
  // Datos del conductor
  vehiculo: {
    marca: { type: String, default: '' },
    modelo: { type: String, default: '' },
    año: { type: String, default: '' },
    placa: { type: String, default: '' },
    color: { type: String, default: '' },
  },
  // Ubicación en tiempo real (GeoJSON)
  ubicacion: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    coordinates: {
      type: [Number], // [longitud, latitud]
      default: [0, 0],
    },
  },
  conductoresCercanos: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  online: {
    type: Boolean,
    default: false,
  },
  enViaje: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

// Índice geoespacial para búsqueda de conductores cercanos
userSchema.index({ ubicacion: '2dsphere' });
// Índice para búsqueda rápida por email
userSchema.index({ email: 1 }, { sparse: true });

module.exports = mongoose.model('User', userSchema);

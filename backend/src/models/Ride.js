const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema({
  pasajero: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  conductor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  estado: {
    type: String,
    enum: [
      'buscando_conductor',
      'conductor_asignado',
      'conductor_en_camino',
      'viaje_en_curso',
      'finalizado',
      'cancelado',
    ],
    default: 'buscando_conductor',
  },
  origen: {
    direccion: { type: String, required: true },
    coordinates: {
      type: [Number], // [longitud, latitud]
      required: true,
    },
  },
  destino: {
    direccion: { type: String, required: true },
    coordinates: {
      type: [Number], // [longitud, latitud]
      required: true,
    },
  },
  ruta: {
    type: Array,
    default: [],
  },
  distancia: {
    type: Number, // en km
    default: 0,
  },
  duracion: {
    type: Number, // en minutos
    default: 0,
  },
  tarifa: {
    type: Number,
    default: 0,
  },
  pagoMetodo: {
    type: String,
    enum: ['efectivo', 'tarjeta', 'yape', 'plin'],
    default: 'efectivo',
  },
  calificacion: {
    type: Number,
    min: 1,
    max: 5,
    default: null,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Ride', rideSchema);

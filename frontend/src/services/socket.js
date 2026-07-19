import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = {};
    this.connected = false;
  }

  connect(token) {
    // Si ya está conectado, no hacemos nada (evita recrear socket innecesariamente)
    if (this.socket?.connected) return;

    // Si hay un socket anterior desconectado, limpiarlo antes de crear uno nuevo
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket = null;
    }

    this.connected = false;
    this.socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    this.socket.on('connect', () => {
      console.log('🔌 Socket conectado');
      this.connected = true;
      // Re-registrar listeners evitando duplicados
      this._reregisterAll();
    });

    this.socket.on('disconnect', (reason) => {
      console.log('🔌 Socket desconectado:', reason);
      this.connected = false;
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ Error de conexión socket:', error.message);
    });
  }

  // Re-registra todos los listeners quitando los viejos primero (evita duplicados)
  _reregisterAll() {
    if (!this.socket) return;
    Object.entries(this.listeners).forEach(([event, callback]) => {
      // Remover listener existente para este evento (evita duplicados)
      this.socket.off(event, callback);
      // Registrar de nuevo
      this.socket.on(event, callback);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.connected = false;
  }

  on(event, callback) {
    this.listeners[event] = callback;
    if (this.socket) {
      // Remover listener viejo antes de registrar nuevo (evita duplicados)
      this.socket.off(event, callback);
      this.socket.on(event, callback);
    }
  }

  off(event) {
    delete this.listeners[event];
    if (this.socket) {
      this.socket.off(event);
    }
  }

  emit(event, data) {
    if (this.connected && this.socket?.connected) {
      this.socket.emit(event, data);
    } else {
      console.warn(`⚠️ Socket no conectado, no se pudo emitir: ${event}`);
    }
  }

  // ───── Eventos del conductor ─────
  driverUbicacion(lat, lng) {
    this.emit('driver:ubicacion', { lat, lng });
  }

  driverOnline() {
    this.emit('driver:online');
  }

  driverOffline() {
    this.emit('driver:offline');
  }

  driverAceptarViaje(rideId) {
    this.emit('driver:aceptar_viaje', { rideId });
  }

  // ───── Eventos del pasajero ─────
  passengerSolicitarViaje(data) {
    this.emit('passenger:solicitar_viaje', data);
  }

  // ───── Eventos del viaje ─────
  rideCambiarEstado(rideId, estado) {
    this.emit('ride:cambiar_estado', { rideId, estado });
  }

  rideFinalizar(rideId) {
    this.emit('ride:finalizar', { rideId });
  }

  isConnected() {
    return this.connected && this.socket?.connected;
  }
}

export default new SocketService();

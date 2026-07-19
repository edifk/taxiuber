const API_URL = import.meta.env.VITE_API_URL || '/api';

class ApiService {
  constructor() {
    this.token = localStorage.getItem('token');
  }

  setToken(token) {
    this.token = token;
    localStorage.setItem('token', token);
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('token');
  }

  async request(endpoint, options = {}) {
    const config = {
      headers: {
        'Content-Type': 'application/json',
      },
      ...options,
    };

    if (this.token) {
      config.headers.Authorization = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(`${API_URL}${endpoint}`, config);
      const data = await response.json();

      if (!response.ok) {
        throw data; // Devolver el objeto de error completo
      }

      return data;
    } catch (error) {
      if (error.mensaje) {
        // Si el error tiene mensaje del backend
        if (error.mensaje === 'Token no proporcionado' || error.mensaje === 'Token inválido o expirado') {
          this.clearToken();
          window.location.href = '/login';
        }
        throw error;
      }
      throw new Error(error.message || 'Error en la petición');
    }
  }

  // ───── Auth ─────
  async register(userData) {
    const data = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    this.setToken(data.token);
    return data;
  }

  async login(email, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.setToken(data.token);
    return data;
  }

  async googleLogin(token) {
    const data = await this.request('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
    this.setToken(data.token);
    return data;
  }

  async completarPerfil(data) {
    return this.request('/auth/completar-perfil', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async demoLogin(rol) {
    const data = await this.request('/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ rol }),
    });
    this.setToken(data.token);
    return data;
  }

  async cambiarRol(rol, vehiculo = {}) {
    return this.request('/auth/rol', {
      method: 'PUT',
      body: JSON.stringify({ rol, vehiculo }),
    });
  }

  async getPerfil() {
    return this.request('/auth/perfil');
  }

  async actualizarPerfil(data) {
    return this.request('/auth/perfil', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // ───── Rides ─────
  async solicitarViaje(data) {
    return this.request('/rides', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async aceptarViaje(rideId) {
    return this.request(`/rides/${rideId}/aceptar`, {
      method: 'PUT',
    });
  }

  async actualizarEstadoViaje(rideId, estado) {
    return this.request(`/rides/${rideId}/estado`, {
      method: 'PUT',
      body: JSON.stringify({ estado }),
    });
  }

  async getViajeActivo() {
    return this.request('/rides/activo');
  }

  async getMisViajes() {
    return this.request('/rides/mis-viajes');
  }

  async getViaje(rideId) {
    return this.request(`/rides/${rideId}`);
  }

  // ───── Drivers ─────
  async actualizarUbicacion(lat, lng) {
    return this.request('/drivers/ubicacion', {
      method: 'PUT',
      body: JSON.stringify({ lat, lng }),
    });
  }

  async cambiarEstadoDriver(online) {
    return this.request('/drivers/estado', {
      method: 'PUT',
      body: JSON.stringify({ online }),
    });
  }

  async conductoresCercanos(lat, lng, radio = 5000) {
    return this.request(`/drivers/cercanos?lat=${lat}&lng=${lng}&radio=${radio}`);
  }
}

export default new ApiService();

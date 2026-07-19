import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import socket from '../services/socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [isGuest, setIsGuest] = useState(false);

  // Cargar perfil al iniciar
  useEffect(() => {
    const cargarPerfil = async () => {
      const guestParam = new URLSearchParams(window.location.search).get('guest');
      if (guestParam === 'true') {
        setIsGuest(true);
        setLoading(false);
        return;
      }

      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const data = await api.getPerfil();
        setUsuario(data.usuario);
        socket.connect(token);
      } catch (error) {
        console.error('Error al cargar perfil:', error);
        logout();
      } finally {
        setLoading(false);
      }
    };
    cargarPerfil();
  }, [token]);

  // Registrar con email y contraseña
  const register = useCallback(async (userData) => {
    try {
      const data = await api.register(userData);
      setUsuario(data.usuario);
      setToken(data.token);
      setIsGuest(false);
      socket.connect(data.token);
      return data;
    } catch (error) {
      throw error;
    }
  }, []);

  // Login con email y contraseña
  const login = useCallback(async (email, password) => {
    try {
      const data = await api.login(email, password);
      setUsuario(data.usuario);
      setToken(data.token);
      setIsGuest(false);
      socket.connect(data.token);
      return data;
    } catch (error) {
      throw error;
    }
  }, []);

  // Login/Registro con Google
  const googleLogin = useCallback(async (googleToken) => {
    try {
      const data = await api.googleLogin(googleToken);
      setUsuario(data.usuario);
      setToken(data.token);
      setIsGuest(false);
      socket.connect(data.token);
      return data;
    } catch (error) {
      throw error;
    }
  }, []);

  // Demo login (oculto, solo para pruebas)
  const demoLogin = useCallback(async (rol) => {
    try {
      const data = await api.demoLogin(rol);
      setUsuario(data.usuario);
      setToken(data.token);
      setIsGuest(false);
      socket.connect(data.token);
      return data;
    } catch (error) {
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    socket.disconnect();
    api.clearToken();
    setUsuario(null);
    setToken(null);
    setIsGuest(false);
    localStorage.removeItem('token');
  }, []);

  const cambiarRol = useCallback(async (rol, vehiculo = {}) => {
    try {
      const data = await api.cambiarRol(rol, vehiculo);
      setUsuario(data.usuario);
      return data;
    } catch (error) {
      throw error;
    }
  }, []);

  const actualizarUsuario = useCallback((data) => {
    setUsuario(data);
  }, []);

  const setGuestMode = useCallback(() => {
    setIsGuest(true);
    setUsuario(null);
    setToken(null);
  }, []);

  const value = {
    usuario,
    loading,
    token,
    isGuest,
    register,
    login,
    googleLogin,
    demoLogin,
    logout,
    cambiarRol,
    actualizarUsuario,
    setGuestMode,
    isPasajero: usuario?.rol === 'pasajero',
    isConductor: usuario?.rol === 'conductor',
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
}

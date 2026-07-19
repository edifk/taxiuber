import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import socket from '../services/socket';
import AvatarWithColor from './AvatarWithColor';
import ProfileMenu from './ProfileMenu';
import WhatsAppButton from './WhatsAppButton';

const driverIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function MapCenterUpdater({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

export default function DriverMap() {
  const { usuario } = useAuth();
  const [location, setLocation] = useState(null);
  const [isOnline, setIsOnline] = useState(false);
  const [ride, setRide] = useState(null);
  const [viajeActivo, setViajeActivo] = useState(null);
  const [nuevoViaje, setNuevoViaje] = useState(null);
  const [driverLocation, setDriverLocation] = useState(null);
  const [ruta, setRuta] = useState([]);
  const [cleaningUp, setCleaningUp] = useState(false);
  const watcherId = useRef(null);
  const locationInterval = useRef(null);
  const pollingRef = useRef(null);
  const nuevoViajeRef = useRef(null);
  const mountedRef = useRef(true);

  // Mantener ref sincronizada con el state
  useEffect(() => {
    nuevoViajeRef.current = nuevoViaje;
  }, [nuevoViaje]);

  useEffect(() => {
    return () => { mountedRef.current = false; };
  }, []);

  // Obtener ubicación
  useEffect(() => {
    if (!navigator.geolocation) return;

    watcherId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const loc = [pos.coords.latitude, pos.coords.longitude];
        setLocation(loc);
        setDriverLocation(loc);
      },
      () => setLocation([-12.0464, -77.0428]),
      { enableHighAccuracy: true, timeout: 5000 }
    );

    return () => {
      if (watcherId.current) navigator.geolocation.clearWatch(watcherId.current);
    };
  }, []);

  // Limpiar viajes activos previos al montar (evita que aparezcan viajes viejos)
  useEffect(() => {
    const limpiar = async () => {
      try {
        setCleaningUp(true);
        // Solo limpiar viajes donde el conductor está asignado y son viejos
        await api.request('/rides/limpiar', { method: 'DELETE' });
      } catch (error) {
        // Silencioso
      } finally {
        setCleaningUp(false);
      }
    };
    limpiar();
  }, []);

  // Socket events
  useEffect(() => {
    const onNuevoViaje = (data) => {
      console.log('📩 Nuevo viaje recibido:', data);
      setNuevoViaje(data);
    };

    const onEstadoActualizado = (data) => {
      console.log('🔄 Estado actualizado:', data);
      setRide((prev) => prev ? { ...prev, estado: data.estado } : prev);
      setViajeActivo((prev) => prev ? { ...prev, estado: data.estado } : prev);
    };

    const onViajeOcupado = (data) => {
      console.log('❌ Viaje ocupado:', data);
      if (nuevoViajeRef.current?.rideId === data.rideId) {
        setNuevoViaje(null);
      }
    };

    socket.on('driver:nuevo_viaje', onNuevoViaje);
    socket.on('ride:estado_actualizado', onEstadoActualizado);
    socket.on('driver:viaje_ocupado', onViajeOcupado);

    return () => {
      socket.off('driver:nuevo_viaje');
      socket.off('ride:estado_actualizado');
      socket.off('driver:viaje_ocupado');
    };
  }, []);

  // Enviar ubicación periódicamente cuando está online
  useEffect(() => {
    if (isOnline && location) {
      socket.connect(localStorage.getItem('token'));
      socket.driverOnline();

      locationInterval.current = setInterval(async () => {
        socket.driverUbicacion(location[0], location[1]);
        try {
          await api.actualizarUbicacion(location[0], location[1]);
        } catch (error) {
          console.error('Error al actualizar ubicación:', error);
        }
      }, 3000);

      return () => {
        clearInterval(locationInterval.current);
        socket.driverOffline();
      };
    }
  }, [isOnline, location]);

  // Polling REST como FALLBACK
  useEffect(() => {
    if (!isOnline) {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
      return;
    }

    const pollViajes = async () => {
      try {
        const data = await api.getViajeActivo();
        if (data.ride && data.ride.estado === 'buscando_conductor' && !viajeActivo && !nuevoViajeRef.current) {
          // Solo mostrar si el viaje NO tiene conductor asignado aún
          if (!data.ride.conductor) {
            setNuevoViaje({
              rideId: data.ride._id,
              pasajeroId: data.ride.pasajero?._id,
              origen: data.ride.origen,
              destino: data.ride.destino,
              distancia: data.ride.distancia,
              tarifa: data.ride.tarifa,
            });
          }
        }
      } catch (error) {
        // Silencioso
      }
    };

    pollingRef.current = setInterval(pollViajes, 8000);

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [isOnline, viajeActivo]);

  const toggleOnline = async () => {
    try {
      const newState = !isOnline;
      await api.cambiarEstadoDriver(newState);
      setIsOnline(newState);

      if (!newState) {
        socket.disconnect();
      } else {
        socket.connect(localStorage.getItem('token'));
        socket.driverOnline();
      }
    } catch (error) {
      alert('Error al cambiar estado');
    }
  };

  const aceptarViaje = async () => {
    if (!nuevoViaje) return;
    try {
      const data = await api.aceptarViaje(nuevoViaje.rideId);
      setRide(data.ride);
      setViajeActivo(data.ride);
      setNuevoViaje(null);
      socket.driverAceptarViaje(nuevoViaje.rideId);
    } catch (error) {
      alert('Error al aceptar viaje: ' + error.message);
    }
  };

  const avanzarEstado = async (nuevoEstado) => {
    if (!ride) return;
    try {
      await api.actualizarEstadoViaje(ride._id, nuevoEstado);
      socket.rideCambiarEstado(ride._id, nuevoEstado);

      if (nuevoEstado === 'finalizado') {
        alert('✅ Viaje finalizado. Gracias por tu servicio.');
        setRide(null);
        setViajeActivo(null);
        setNuevoViaje(null);
        setRuta([]);
        socket.rideFinalizar(ride._id);
        setIsOnline(false);
      }
    } catch (error) {
      alert('Error al actualizar estado');
    }
  };

  const getEstadoTexto = (estado) => {
    const estados = {
      buscando_conductor: 'Nuevo viaje disponible',
      conductor_asignado: 'Dirígete al pasajero',
      conductor_en_camino: 'En camino al pasajero',
      viaje_en_curso: 'Viaje en curso',
      finalizado: 'Viaje finalizado',
      cancelado: 'Viaje cancelado',
    };
    return estados[estado] || estado;
  };

  const getSiguienteEstado = (estado) => {
    const pasos = {
      conductor_asignado: { texto: '🚗 En camino al pasajero', estado: 'conductor_en_camino' },
      conductor_en_camino: { texto: '🚀 Viaje en curso', estado: 'viaje_en_curso' },
      viaje_en_curso: { texto: '✅ Finalizar viaje', estado: 'finalizado' },
    };
    return pasos[estado];
  };

  if (!location) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Obteniendo ubicación...</p>
      </div>
    );
  }

  return (
    <div className="map-view">
      <MapContainer
        center={location}
        zoom={15}
        className="map-container"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        <MapCenterUpdater center={location} />

        <Marker position={location} icon={driverIcon}>
          <Popup>🚕 Mi ubicación</Popup>
        </Marker>
      </MapContainer>

      {/* Barra superior */}
      <div className="top-bar">
        <div className="user-info">
          <AvatarWithColor
            nombre={usuario?.nombre}
            foto={usuario?.foto}
            size={36}
          />
          <span>{usuario?.nombre?.split(' ')[0]}</span>
        </div>
        <ProfileMenu />
      </div>

      {/* Panel inferior */}
      <div className="bottom-panel">
        {/* Nuevo viaje disponible */}
        {nuevoViaje && !viajeActivo && (
          <div className="new-ride-card pulse-animation">
            <div className="new-ride-header">
              <span className="new-ride-badge pulse-badge">🆕 NUEVO VIAJE</span>
            </div>
            <div className="new-ride-info">
              <div className="ride-point">
                <span className="dot-green"></span>
                <span>{nuevoViaje.origen?.direccion || 'Cerca de ti'}</span>
              </div>
              <div className="ride-point">
                <span className="dot-red"></span>
                <span>{nuevoViaje.destino?.direccion}</span>
              </div>
            </div>
            <div className="new-ride-price">
              <strong>S/. {nuevoViaje.tarifa?.toFixed(2)}</strong>
              <small>{nuevoViaje.distancia || '—'} km aprox.</small>
            </div>
            <div className="new-ride-actions">
              <button className="accept-ride-btn" onClick={aceptarViaje}>
                ✅ Aceptar viaje
              </button>
              <div className="new-ride-whatsapp">
                {nuevoViaje.pasajeroId && (
                  <WhatsAppButton telefono={null} />
                )}
              </div>
              <button className="reject-ride-btn" onClick={() => setNuevoViaje(null)}>
                ❌
              </button>
            </div>
          </div>
        )}

        {/* Estado online/offline */}
        {!viajeActivo && !nuevoViaje && !cleaningUp && (
          <div className="driver-status-panel">
            <div className="driver-earnings">
              <span className="earnings-label">Tarifa mínima</span>
              <span className="earnings-value">S/. 5.00</span>
            </div>

            <div
              className={`online-toggle ${isOnline ? 'online' : 'offline'}`}
              onClick={toggleOnline}
            >
              <div className="toggle-circle">
                {isOnline ? '🟢' : '🔴'}
              </div>
              <div className="toggle-text">
                <strong>{isOnline ? 'En línea' : 'Fuera de línea'}</strong>
                <small>
                  {isOnline
                    ? 'Recibiendo solicitudes de viaje'
                    : 'Activa para recibir viajes'}
                </small>
              </div>
            </div>
          </div>
        )}

        {/* Limpiando */}
        {cleaningUp && (
          <div className="driver-status-panel">
            <div className="loading-spinner">
              <div className="spinner"></div>
              <p>Preparando...</p>
            </div>
          </div>
        )}

        {/* Viaje activo */}
        {viajeActivo && (
          <div className="driver-ride-panel">
            <div className="ride-status-header">
              <h3>{getEstadoTexto(viajeActivo.estado)}</h3>
            </div>

            {viajeActivo.pasajero && (
              <div className="passenger-info">
                <div className="passenger-header">
                  <AvatarWithColor
                    nombre={viajeActivo.pasajero.nombre}
                    foto={viajeActivo.pasajero.foto}
                    size={48}
                  />
                  <div className="passenger-details">
                    <strong>{viajeActivo.pasajero.nombre}</strong>
                    <small>📞 {viajeActivo.pasajero.telefono || 'No disponible'}</small>
                  </div>
                </div>
              </div>
            )}

            <div className="ride-details">
              <div className="ride-route">
                <div className="route-point">
                  <span className="dot-green"></span>
                  <span>{viajeActivo.origen?.direccion}</span>
                </div>
                <div className="route-line"></div>
                <div className="route-point">
                  <span className="dot-red"></span>
                  <span>{viajeActivo.destino?.direccion}</span>
                </div>
              </div>
              <div className="ride-price">
                <strong>S/. {viajeActivo.tarifa?.toFixed(2)}</strong>
              </div>
            </div>

            <div className="driver-ride-actions">
              <WhatsAppButton telefono={viajeActivo.pasajero?.telefono} />

              {getSiguienteEstado(viajeActivo.estado) && (
                <button
                  className="next-state-btn"
                  onClick={() => avanzarEstado(getSiguienteEstado(viajeActivo.estado).estado)}
                >
                  {getSiguienteEstado(viajeActivo.estado).texto}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

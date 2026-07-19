import { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, useMapEvents } from 'react-leaflet';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import socket from '../services/socket';
import AvatarWithColor from './AvatarWithColor';
import ProfileMenu from './ProfileMenu';
import WhatsAppButton from './WhatsAppButton';

// Íconos
const userIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const destIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const driverIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Calcular distancia entre dos coordenadas (fórmula de Haversine)
function calcularDistancia(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Calcular tarifa basada en distancia
function calcularTarifa(distanciaKm) {
  const tarifaBase = 5.00;
  const precioPorKm = 2.50;
  return Math.round((tarifaBase + distanciaKm * precioPorKm) * 100) / 100;
}

function LocationMarker({ onLocationSelect }) {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng);
    },
  });
  return null;
}

function MapCenterUpdater({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

export default function PassengerMap() {
  const { usuario, isGuest } = useAuth();
  const navigate = useNavigate();
  const [userLocation, setUserLocation] = useState(null);
  const [destino, setDestino] = useState(null);
  const [destinoTexto, setDestinoTexto] = useState('');
  const [sugerencias, setSugerencias] = useState([]);
  const [ride, setRide] = useState(null);
  const [driverLocation, setDriverLocation] = useState(null);
  const [ruta, setRuta] = useState([]);
  const [searching, setSearching] = useState(false);
  const [viajeActivo, setViajeActivo] = useState(null);
  const [showSearch, setShowSearch] = useState(true);
  const [showTarifa, setShowTarifa] = useState(false);
  const [distanciaReal, setDistanciaReal] = useState(0);
  const [duracionReal, setDuracionReal] = useState(0);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const searchTimeout = useRef(null);
  const watcherId = useRef(null);

  // Obtener ubicación del usuario
  useEffect(() => {
    if (!navigator.geolocation) return;

    watcherId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const loc = [pos.coords.latitude, pos.coords.longitude];
        setUserLocation(loc);
      },
      (err) => {
        console.error('Error de geolocalización:', err);
        setUserLocation([-12.0464, -77.0428]);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );

    return () => {
      if (watcherId.current) {
        navigator.geolocation.clearWatch(watcherId.current);
      }
    };
  }, []);

  // Buscar viaje activo al cargar (solo si está autenticado)
  useEffect(() => {
    if (isGuest || !usuario) return;

    const checkActiveRide = async () => {
      try {
        const data = await api.getViajeActivo();
        if (data.ride) {
          setRide(data.ride);
          setViajeActivo(data.ride);
          setShowSearch(false);
          setShowTarifa(false);
          socket.connect(localStorage.getItem('token'));
        }
      } catch (error) {
        console.error('Error al verificar viaje activo:', error);
      }
    };
    checkActiveRide();
  }, [isGuest, usuario]);

  // Escuchar eventos de socket (solo autenticado)
  useEffect(() => {
    if (!ride || isGuest) return;

    socket.on('ride:ubicacion_conductor', (data) => {
      setDriverLocation([data.lat, data.lng]);
    });

    socket.on('ride:estado_actualizado', (data) => {
      setRide((prev) => ({ ...prev, estado: data.estado }));
      setViajeActivo((prev) => prev ? { ...prev, estado: data.estado } : prev);
    });

    socket.on('passenger:conductor_asignado', (data) => {
      setRide((prev) => ({ ...prev, estado: 'conductor_asignado' }));
      setViajeActivo((prev) => prev ? { ...prev, estado: 'conductor_asignado' } : prev);
    });

    return () => {
      socket.off('ride:ubicacion_conductor');
      socket.off('ride:estado_actualizado');
      socket.off('passenger:conductor_asignado');
    };
  }, [ride, isGuest]);

  const buscarDireccion = useCallback(async (query) => {
    if (query.length < 3) {
      setSugerencias([]);
      return;
    }

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&countrycodes=pe`,
        { headers: { 'Accept-Language': 'es' } }
      );
      const data = await response.json();
      setSugerencias(data);
    } catch (error) {
      console.error('Error al buscar dirección:', error);
    }
  }, []);

  const handleDestinoChange = (e) => {
    const value = e.target.value;
    setDestinoTexto(value);

    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => buscarDireccion(value), 500);
  };

  const seleccionarDestino = async (sugerencia) => {
    const coords = [parseFloat(sugerencia.lat), parseFloat(sugerencia.lon)];
    setDestino(coords);
    setDestinoTexto(sugerencia.display_name);
    setSugerencias([]);
    setShowTarifa(true);

    if (userLocation) {
      try {
        const response = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${userLocation[1]},${userLocation[0]};${coords[1]},${coords[0]}?overview=full&geometries=geojson`
        );
        const data = await response.json();
        if (data.routes?.length > 0) {
          const route = data.routes[0];
          setRuta(route.geometry.coordinates.map(c => [c[1], c[0]]));
          const distKm = route.distance / 1000;
          setDistanciaReal(Math.round(distKm * 100) / 100);
          setDuracionReal(Math.round(route.duration / 60));
        } else {
          const dist = calcularDistancia(userLocation[0], userLocation[1], coords[0], coords[1]);
          setDistanciaReal(Math.round(dist * 100) / 100);
          setDuracionReal(Math.round(dist * 3));
        }
      } catch (error) {
        console.error('Error al calcular ruta:', error);
        const dist = calcularDistancia(userLocation[0], userLocation[1], coords[0], coords[1]);
        setDistanciaReal(Math.round(dist * 100) / 100);
        setDuracionReal(Math.round(dist * 3));
      }
    }
  };

  const solicitarViaje = async () => {
    // Si es invitado, mostrar modal de login
    if (isGuest || !usuario) {
      setShowLoginModal(true);
      return;
    }

    if (!userLocation || !destino) return;

    setSearching(true);
    try {
      const dist = distanciaReal || calcularDistancia(
        userLocation[0], userLocation[1],
        destino[0], destino[1]
      );
      const tarifa = calcularTarifa(dist);

      const data = await api.solicitarViaje({
        origen: {
          direccion: 'Mi ubicación',
          coordinates: [userLocation[1], userLocation[0]],
        },
        destino: {
          direccion: destinoTexto,
          coordinates: [destino[1], destino[0]],
        },
        distancia: dist,
        duracion: duracionReal,
        tarifa: tarifa,
      });

      setRide(data.ride);
      setViajeActivo(data.ride);

      socket.emit('passenger:solicitar_viaje', {
        rideId: data.ride._id,
        lat: userLocation[0],
        lng: userLocation[1],
        origen: {
          direccion: 'Mi ubicación',
          coordinates: [userLocation[1], userLocation[0]],
        },
        destino: {
          direccion: destinoTexto,
          coordinates: [destino[1], destino[0]],
        },
        distancia: dist,
        tarifa: tarifa,
      });

      setShowSearch(false);
      setShowTarifa(false);
    } catch (error) {
      alert('Error al solicitar viaje: ' + error.message);
      setSearching(false);
    }
  };

  const cancelarViaje = async () => {
    if (!ride) return;
    try {
      await api.actualizarEstadoViaje(ride._id, 'cancelado');
      socket.rideFinalizar(ride._id);
      setRide(null);
      setViajeActivo(null);
      setDriverLocation(null);
      setRuta([]);
      setShowSearch(true);
      setSearching(false);
      setDistanciaReal(0);
      setDuracionReal(0);
    } catch (error) {
      alert('Error al cancelar viaje');
    }
  };

  const getEstadoTexto = (estado) => {
    const estados = {
      buscando_conductor: '🔍 Buscando conductor...',
      conductor_asignado: '✅ Conductor asignado',
      conductor_en_camino: '🚗 Conductor en camino',
      viaje_en_curso: '🚀 Viaje en curso',
      finalizado: '✅ Viaje finalizado',
      cancelado: '❌ Viaje cancelado',
    };
    return estados[estado] || estado;
  };

  const getTarifaEstimada = () => {
    if (!userLocation || !destino) return 0;
    const dist = distanciaReal > 0
      ? distanciaReal
      : calcularDistancia(userLocation[0], userLocation[1], destino[0], destino[1]);
    return calcularTarifa(dist);
  };

  const tarifaEstimada = getTarifaEstimada();

  if (!userLocation) {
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
        center={userLocation}
        zoom={15}
        className="map-container"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        <MapCenterUpdater center={userLocation} />
        <LocationMarker onLocationSelect={(latlng) => {
          setDestino([latlng.lat, latlng.lng]);
          setShowTarifa(true);
        }} />

        <Marker position={userLocation} icon={userIcon}>
          <Popup>📍 Mi ubicación</Popup>
        </Marker>

        {destino && (
          <Marker position={destino} icon={destIcon}>
            <Popup>📍 {destinoTexto}</Popup>
          </Marker>
        )}

        {driverLocation && (
          <Marker position={driverLocation} icon={driverIcon}>
            <Popup>🚕 Conductor</Popup>
          </Marker>
        )}

        {ruta.length > 0 && (
          <Polyline
            positions={ruta}
            color="#2563eb"
            weight={4}
            opacity={0.7}
          />
        )}
      </MapContainer>

      {/* Barra superior */}
      <div className="top-bar">
        <div className="user-info">
          {isGuest ? (
            <>
              <div className="guest-avatar">👤</div>
              <span>Invitado</span>
            </>
          ) : (
            <>
              <AvatarWithColor
                nombre={usuario?.nombre}
                foto={usuario?.foto}
                size={36}
              />
              <span>{usuario?.nombre?.split(' ')[0]}</span>
            </>
          )}
        </div>
        {!isGuest && <ProfileMenu />}
        {isGuest && (
          <button
            className="menu-btn login-prompt-btn"
            onClick={() => navigate('/login')}
            title="Iniciar sesión"
          >
            🔐
          </button>
        )}
      </div>

      {/* Banner de invitado */}
      {isGuest && (
        <div className="guest-banner">
          <span>👋 Estás como invitado</span>
          <button onClick={() => navigate('/login')} className="guest-banner-btn">
            Iniciar sesión
          </button>
        </div>
      )}

      {/* Panel inferior */}
      <div className="bottom-panel">
        {showSearch && !viajeActivo && (
          <div className="search-panel">
            <div className="search-input-wrapper">
              <div className="search-dots">
                <span className="dot-green"></span>
                <span className="dot-red"></span>
              </div>
              <input
                type="text"
                placeholder="¿A dónde vas?"
                value={destinoTexto}
                onChange={handleDestinoChange}
                className="search-input"
              />
            </div>

            {sugerencias.length > 0 && (
              <div className="suggestions">
                {sugerencias.map((sug, i) => (
                  <div
                    key={i}
                    className="suggestion-item"
                    onClick={() => seleccionarDestino(sug)}
                  >
                    <span className="suggestion-icon">📍</span>
                    <div>
                      <strong>{sug.display_name.split(',')[0]}</strong>
                      <small>{sug.display_name}</small>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {showTarifa && destino && (
              <div className="tarifa-panel">
                <div className="tarifa-info">
                  <span className="tarifa-label">Tarifa estimada</span>
                  <span className="tarifa-value">S/. {tarifaEstimada}</span>
                </div>
                <div className="tarifa-detalle">
                  <span>{distanciaReal > 0 ? `${distanciaReal} km` : 'Calculando distancia...'}</span>
                  {duracionReal > 0 && <span> · {duracionReal} min</span>}
                </div>
                <button
                  className={`solicitar-btn ${isGuest ? 'guest-solicitar-btn' : ''}`}
                  onClick={solicitarViaje}
                  disabled={searching}
                >
                  {isGuest ? '🔐 Inicia sesión para solicitar' : (
                    searching ? (
                      <>
                        <span className="btn-spinner"></span>
                        Buscando conductor...
                      </>
                    ) : 'Solicitar viaje'
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {viajeActivo && (
          <div className="ride-status-panel">
            <div className="ride-status-header">
              <h3>{getEstadoTexto(viajeActivo.estado)}</h3>
              {viajeActivo.estado === 'buscando_conductor' && (
                <div className="searching-animation">
                  <div className="pulse-dot"></div>
                  <span>Buscando conductores cercanos...</span>
                </div>
              )}
            </div>

            {viajeActivo.conductor && (
              <div className="driver-info-card">
                <div className="driver-info-header">
                  <AvatarWithColor
                    nombre={viajeActivo.conductor.nombre}
                    foto={viajeActivo.conductor.foto}
                    size={48}
                  />
                  <div className="driver-details">
                    <strong>{viajeActivo.conductor.nombre}</strong>
                    <small>
                      {viajeActivo.conductor.vehiculo?.marca} {viajeActivo.conductor.vehiculo?.modelo} - {viajeActivo.conductor.vehiculo?.placa}
                    </small>
                  </div>
                </div>
                <div className="driver-contact">
                  <span>📞 {viajeActivo.conductor.telefono || 'No disponible'}</span>
                </div>
              </div>
            )}

            <div className="ride-details">
              <div className="ride-route">
                <div className="route-point">
                  <span className="dot-green"></span>
                  <span>{viajeActivo.origen?.direccion || 'Mi ubicación'}</span>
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

            <div className="ride-actions">
              {['conductor_en_camino', 'viaje_en_curso'].includes(viajeActivo.estado) && (
                <WhatsAppButton telefono={viajeActivo.conductor?.telefono} />
              )}
              {['buscando_conductor', 'conductor_asignado'].includes(viajeActivo.estado) && (
                <button className="cancel-btn" onClick={cancelarViaje}>
                  Cancelar viaje
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal de login para invitados */}
      {showLoginModal && (
        <div className="login-modal-overlay" onClick={() => setShowLoginModal(false)}>
          <div className="login-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowLoginModal(false)}>✕</button>
            <div className="modal-icon">🔐</div>
            <h3>Inicia sesión para continuar</h3>
            <p>Necesitas una cuenta para solicitar un viaje. Es rápido y fácil.</p>
            <div className="modal-actions">
              <button
                className="modal-btn modal-btn-primary"
                onClick={() => navigate('/login')}
              >
                Iniciar sesión
              </button>
              <button
                className="modal-btn modal-btn-secondary"
                onClick={() => navigate('/register')}
              >
                Crear cuenta
              </button>
            </div>
            <button
              className="modal-btn modal-btn-text"
              onClick={() => setShowLoginModal(false)}
            >
              Seguir explorando
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function RoleSelector() {
  const { usuario, cambiarRol } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showDriverForm, setShowDriverForm] = useState(false);
  const [vehiculo, setVehiculo] = useState({
    marca: '',
    modelo: '',
    año: '',
    placa: '',
    color: '',
  });

  const handleSelectPasajero = async () => {
    if (usuario.rol === 'pasajero') {
      navigate('/pasajero');
      return;
    }
    try {
      setLoading(true);
      await cambiarRol('pasajero');
      navigate('/pasajero');
    } catch (error) {
      alert('Error al cambiar rol');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectConductor = async () => {
    if (!showDriverForm) {
      setShowDriverForm(true);
      return;
    }
    try {
      setLoading(true);
      await cambiarRol('conductor', vehiculo);
      navigate('/conductor');
    } catch (error) {
      alert('Error al cambiar rol');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="role-selector-container">
      <div className="role-selector-card">
        <div className="role-header">
          <div className="role-avatar">
            {usuario?.foto ? (
              <img src={usuario.foto} alt={usuario.nombre} />
            ) : (
              <div className="avatar-placeholder">👤</div>
            )}
          </div>
          <h2>¡Bienvenido, {usuario?.nombre?.split(' ')[0]}!</h2>
          <p>¿Qué deseas hacer hoy?</p>
        </div>

        <div className="role-options">
          <button
            className="role-btn role-passenger"
            onClick={handleSelectPasajero}
            disabled={loading}
          >
            <span className="role-icon">🚗</span>
            <div className="role-info">
              <strong>Soy Pasajero</strong>
              <small>Quiero solicitar un viaje</small>
            </div>
            <span className="role-arrow">→</span>
          </button>

          <button
            className="role-btn role-driver"
            onClick={handleSelectConductor}
            disabled={loading}
          >
            <span className="role-icon">🚕</span>
            <div className="role-info">
              <strong>Soy Conductor</strong>
              <small>Quiero ofrecer viajes</small>
            </div>
            <span className="role-arrow">→</span>
          </button>
        </div>

        {showDriverForm && (
          <div className="driver-form">
            <h3>Datos del vehículo</h3>
            <div className="form-grid">
              <input
                type="text"
                placeholder="Marca"
                value={vehiculo.marca}
                onChange={(e) => setVehiculo({ ...vehiculo, marca: e.target.value })}
              />
              <input
                type="text"
                placeholder="Modelo"
                value={vehiculo.modelo}
                onChange={(e) => setVehiculo({ ...vehiculo, modelo: e.target.value })}
              />
              <input
                type="text"
                placeholder="Año"
                value={vehiculo.año}
                onChange={(e) => setVehiculo({ ...vehiculo, año: e.target.value })}
              />
              <input
                type="text"
                placeholder="Placa"
                value={vehiculo.placa}
                onChange={(e) => setVehiculo({ ...vehiculo, placa: e.target.value })}
              />
              <input
                type="text"
                placeholder="Color"
                value={vehiculo.color}
                onChange={(e) => setVehiculo({ ...vehiculo, color: e.target.value })}
              />
            </div>
            <button
              className="confirm-driver-btn"
              onClick={handleSelectConductor}
              disabled={loading}
            >
              {loading ? 'Guardando...' : 'Confirmar y comenzar'}
            </button>
          </div>
        )}

        <button className="logout-btn" onClick={() => {
          localStorage.clear();
          window.location.reload();
        }}>
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

export default function CompletarPerfil() {
  const { usuario, actualizarUsuario } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState([]);

  const [form, setForm] = useState({
    nombre: usuario?.nombre || '',
    apellido: usuario?.apellido || '',
    telefono: usuario?.telefono || '',
    fechaNacimiento: usuario?.fechaNacimiento ? usuario.fechaNacimiento.split('T')[0] : '',
    rol: 'pasajero',
    vehiculoMarca: '',
    vehiculoModelo: '',
    vehiculoAno: '',
    vehiculoPlaca: '',
    vehiculoColor: '',
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
    setErrors([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = [];

    if (!form.nombre || form.nombre.trim().length < 2) errs.push('El nombre debe tener al menos 2 caracteres');
    if (!form.apellido || form.apellido.trim().length < 2) errs.push('El apellido debe tener al menos 2 caracteres');
    if (!form.telefono || !/^9\d{8}$/.test(form.telefono)) errs.push('El teléfono debe tener 9 dígitos y empezar con 9');

    if (form.rol === 'conductor') {
      if (!form.fechaNacimiento) errs.push('La fecha de nacimiento es requerida');
      else {
        const fecha = new Date(form.fechaNacimiento);
        const hoy = new Date();
        const edad = hoy.getFullYear() - fecha.getFullYear();
        if (edad < 18) errs.push('Debes ser mayor de 18 años');
      }
    }

    if (errs.length > 0) {
      setErrors(errs);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const data = await api.completarPerfil({
        nombre: form.nombre,
        apellido: form.apellido,
        telefono: form.telefono,
        fechaNacimiento: form.fechaNacimiento || undefined,
        rol: form.rol,
        vehiculo: form.rol === 'conductor' ? {
          marca: form.vehiculoMarca,
          modelo: form.vehiculoModelo,
          año: form.vehiculoAno,
          placa: form.vehiculoPlaca,
          color: form.vehiculoColor,
        } : undefined,
      });

      // Actualizar token y usuario
      if (data.token) {
        localStorage.setItem('token', data.token);
      }
      actualizarUsuario(data.usuario);

      if (form.rol === 'conductor') {
        navigate('/conductor');
      } else {
        navigate('/pasajero');
      }
    } catch (err) {
      setError(err.message || 'Error al guardar datos');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card register-card">
        <div className="login-header">
          <div className="login-logo">📋</div>
          <h1>Completa tu perfil</h1>
          <p className="login-subtitle">
            Solo faltan algunos datos para continuar
          </p>
        </div>

        {error && (
          <div className="error-message">
            <span>⚠️</span> {error}
          </div>
        )}

        {errors.length > 0 && (
          <div className="error-list">
            {errors.map((err, i) => (
              <div key={i} className="error-item">• {err}</div>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="register-form">
          <div className="form-row">
            <div className="form-group">
              <label>Nombre *</label>
              <input
                type="text"
                name="nombre"
                value={form.nombre}
                onChange={handleChange}
                placeholder="Tu nombre"
                className="form-input"
                disabled={loading}
              />
            </div>
            <div className="form-group">
              <label>Apellido *</label>
              <input
                type="text"
                name="apellido"
                value={form.apellido}
                onChange={handleChange}
                placeholder="Tu apellido"
                className="form-input"
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Teléfono *</label>
            <input
              type="tel"
              name="telefono"
              value={form.telefono}
              onChange={handleChange}
              placeholder="9 dígitos, ej: 999888777"
              className="form-input"
              maxLength={9}
              disabled={loading}
            />
            <small className="form-hint">Número de 9 dígitos, debe empezar con 9</small>
          </div>

          <div className="form-group">
            <label>Quiero ser *</label>
            <div className="role-toggle">
              <button
                type="button"
                className={`toggle-btn ${form.rol === 'pasajero' ? 'active passenger' : ''}`}
                onClick={() => setForm({ ...form, rol: 'pasajero' })}
                disabled={loading}
              >
                🚗 Pasajero
              </button>
              <button
                type="button"
                className={`toggle-btn ${form.rol === 'conductor' ? 'active driver' : ''}`}
                onClick={() => setForm({ ...form, rol: 'conductor' })}
                disabled={loading}
              >
                🚕 Conductor
              </button>
            </div>
          </div>

          {form.rol === 'conductor' && (
            <>
              <div className="form-group">
                <label>Fecha de nacimiento *</label>
                <input
                  type="date"
                  name="fechaNacimiento"
                  value={form.fechaNacimiento}
                  onChange={handleChange}
                  className="form-input"
                  disabled={loading}
                />
              </div>

              <h4 className="section-title">🚙 Datos del vehículo</h4>

              <div className="form-row">
                <div className="form-group">
                  <label>Marca *</label>
                  <input
                    type="text"
                    name="vehiculoMarca"
                    value={form.vehiculoMarca}
                    onChange={handleChange}
                    placeholder="Toyota"
                    className="form-input"
                    disabled={loading}
                  />
                </div>
                <div className="form-group">
                  <label>Modelo *</label>
                  <input
                    type="text"
                    name="vehiculoModelo"
                    value={form.vehiculoModelo}
                    onChange={handleChange}
                    placeholder="Corolla"
                    className="form-input"
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Año</label>
                  <input
                    type="text"
                    name="vehiculoAno"
                    value={form.vehiculoAno}
                    onChange={handleChange}
                    placeholder="2022"
                    className="form-input"
                    disabled={loading}
                  />
                </div>
                <div className="form-group">
                  <label>Placa *</label>
                  <input
                    type="text"
                    name="vehiculoPlaca"
                    value={form.vehiculoPlaca}
                    onChange={handleChange}
                    placeholder="ABC-123"
                    className="form-input"
                    disabled={loading}
                    style={{ textTransform: 'uppercase' }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Color</label>
                <input
                  type="text"
                  name="vehiculoColor"
                  value={form.vehiculoColor}
                  onChange={handleChange}
                  placeholder="Blanco"
                  className="form-input"
                  disabled={loading}
                />
              </div>
            </>
          )}

          <button
            type="submit"
            className="register-submit-btn"
            disabled={loading}
          >
            {loading ? (
              <span className="btn-loading">
                <span className="btn-spinner"></span>
                Guardando...
              </span>
            ) : (
              'Guardar y continuar'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

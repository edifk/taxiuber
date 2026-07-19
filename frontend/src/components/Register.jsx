import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../contexts/AuthContext';

export default function Register() {
  const { register, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState([]);
  const [step, setStep] = useState(1); // 1: datos básicos, 2: datos específicos

  const [form, setForm] = useState({
    nombre: '',
    apellido: '',
    email: '',
    password: '',
    confirmPassword: '',
    telefono: '',
    fechaNacimiento: '',
    rol: 'pasajero',
    // Vehículo (solo conductor)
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

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setLoading(true);
      setError('');
      const data = await googleLogin(credentialResponse.credential);
      if (data.necesitaCompletarPerfil) {
        navigate('/completar-perfil');
      } else {
        navigate('/seleccionar-rol');
      }
    } catch (err) {
      setError(err.message || 'Error al iniciar sesión con Google');
    } finally {
      setLoading(false);
    }
  };

  const validarPaso1 = () => {
    const errs = [];
    if (!form.nombre || form.nombre.trim().length < 2) errs.push('El nombre debe tener al menos 2 caracteres');
    if (!form.apellido || form.apellido.trim().length < 2) errs.push('El apellido debe tener al menos 2 caracteres');
    if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.push('Ingresa un email válido');
    if (!form.password || form.password.length < 6) errs.push('La contraseña debe tener al menos 6 caracteres');
    if (form.password !== form.confirmPassword) errs.push('Las contraseñas no coinciden');
    if (!form.telefono || !/^9\d{8}$/.test(form.telefono)) errs.push('El teléfono debe tener 9 dígitos y empezar con 9');
    return errs;
  };

  const validarPaso2 = () => {
    const errs = [];
    if (form.rol === 'conductor') {
      if (!form.fechaNacimiento) errs.push('La fecha de nacimiento es requerida');
      else {
        const fecha = new Date(form.fechaNacimiento);
        const hoy = new Date();
        const edad = hoy.getFullYear() - fecha.getFullYear();
        if (edad < 18) errs.push('Debes ser mayor de 18 años para ser conductor');
      }
      if (!form.vehiculoMarca) errs.push('La marca del vehículo es requerida');
      if (!form.vehiculoModelo) errs.push('El modelo del vehículo es requerido');
      if (!form.vehiculoPlaca) errs.push('La placa del vehículo es requerida');
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setErrors([]);

    if (step === 1) {
      const errs = validarPaso1();
      if (errs.length > 0) {
        setErrors(errs);
        return;
      }
      setStep(2);
      return;
    }

    // Paso 2
    const errs = validarPaso2();
    if (errs.length > 0) {
      setErrors(errs);
      return;
    }

    try {
      setLoading(true);
      const data = await register({
        nombre: form.nombre,
        apellido: form.apellido,
        email: form.email,
        password: form.password,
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

      if (form.rol === 'conductor') {
        navigate('/conductor');
      } else {
        navigate('/pasajero');
      }
    } catch (err) {
      setError(err.message || 'Error al crear cuenta');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card register-card">
        <div className="login-header">
          <div className="login-logo">🚕</div>
          <h1>Crear cuenta</h1>
          <p className="login-subtitle">Completa tus datos para registrarte</p>
        </div>

        {/* Indicador de pasos */}
        <div className="step-indicator">
          <div className={`step-dot ${step >= 1 ? 'active' : ''}`}>
            <span>1</span>
            <small>Datos personales</small>
          </div>
          <div className="step-line"></div>
          <div className={`step-dot ${step >= 2 ? 'active' : ''}`}>
            <span>2</span>
            <small>{form.rol === 'conductor' ? 'Vehículo' : 'Confirmar'}</small>
          </div>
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
          {step === 1 && (
            <>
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
                <label>Correo electrónico *</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="correo@ejemplo.com"
                  className="form-input"
                  disabled={loading}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Contraseña *</label>
                  <input
                    type="password"
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Mínimo 6 caracteres"
                    className="form-input"
                    disabled={loading}
                  />
                </div>
                <div className="form-group">
                  <label>Confirmar contraseña *</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    placeholder="Repite la contraseña"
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
                <label>Quiero registrarme como *</label>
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
            </>
          )}

          {step === 2 && (
            <>
              {/* Resumen de datos personales */}
              <div className="step-summary">
                <h4>📋 Datos personales</h4>
                <div className="summary-grid">
                  <div><strong>Nombre:</strong> {form.nombre} {form.apellido}</div>
                  <div><strong>Email:</strong> {form.email}</div>
                  <div><strong>Teléfono:</strong> {form.telefono}</div>
                  <div><strong>Rol:</strong> {form.rol === 'conductor' ? '🚕 Conductor' : '🚗 Pasajero'}</div>
                </div>
                <button type="button" className="edit-btn" onClick={() => setStep(1)}>
                  ✏️ Editar datos
                </button>
              </div>

              {/* Campos específicos para conductor */}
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
                Creando cuenta...
              </span>
            ) : step === 1 ? (
              'Continuar →'
            ) : (
              'Crear cuenta'
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="login-divider">
          <span>O continúa con</span>
        </div>

        <div className="google-btn-wrapper">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setError('Error al iniciar sesión con Google')}
            theme="outline"
            size="large"
            text="signup_with"
            shape="pill"
            width="300"
          />
        </div>

        <p className="login-footer-text">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="auth-link">Inicia sesión</Link>
        </p>
      </div>
    </div>
  );
}

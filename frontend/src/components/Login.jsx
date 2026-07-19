import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const { login, googleLogin, setGuestMode } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });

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

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      setError('Por favor ingresa tu email y contraseña');
      return;
    }
    try {
      setLoading(true);
      setError('');
      await login(form.email, form.password);
      navigate('/seleccionar-rol');
    } catch (err) {
      if (err.loginConGoogle) {
        setError('Esta cuenta fue creada con Google. Usa el botón de Google.');
      } else {
        setError(err.message || 'Error al iniciar sesión');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGuestAccess = () => {
    setGuestMode();
    navigate('/pasajero');
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">🚕</div>
          <h1>TAXIUBER</h1>
          <p className="login-subtitle">Tu viaje, tu ciudad</p>
        </div>

        <div className="login-features">
          <div className="feature-item">
            <span className="feature-icon">📍</span>
            <span>Viajes rápidos y seguros</span>
          </div>
          <div className="feature-item">
            <span className="feature-icon">💳</span>
            <span>Pago en efectivo o digital</span>
          </div>
          <div className="feature-item">
            <span className="feature-icon">🛡️</span>
            <span>Conductores verificados</span>
          </div>
        </div>

        {/* Formulario de login */}
        <form onSubmit={handleEmailLogin} className="login-form">
          <div className="form-group">
            <input
              type="email"
              placeholder="Correo electrónico"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="form-input"
              disabled={loading}
            />
          </div>
          <div className="form-group">
            <input
              type="password"
              placeholder="Contraseña"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="form-input"
              disabled={loading}
            />
          </div>

          {error && (
            <div className="error-message">
              <span>⚠️</span> {error}
            </div>
          )}

          <button
            type="submit"
            className="login-submit-btn"
            disabled={loading}
          >
            {loading ? (
              <span className="btn-loading">
                <span className="btn-spinner"></span>
                Iniciando sesión...
              </span>
            ) : (
              'Iniciar sesión'
            )}
          </button>
        </form>

        <div className="login-divider">
          <span>O continúa con</span>
        </div>

        <div className="google-btn-wrapper">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setError('Error al iniciar sesión con Google')}
            theme="outline"
            size="large"
            text="signin_with"
            shape="pill"
            width="300"
          />
        </div>

        <p className="login-footer-text">
          ¿No tienes cuenta?{' '}
          <Link to="/register" className="auth-link">Crear cuenta</Link>
        </p>

        {/* Acceso como invitado */}
        <div className="guest-section">
          <div className="guest-divider">
            <span>O entra sin cuenta</span>
          </div>
          <button
            className="guest-btn"
            onClick={handleGuestAccess}
          >
            <span className="guest-icon">👤</span>
            <span>Entrar como invitado (Pasajero)</span>
            <span className="guest-arrow">→</span>
          </button>
          <p className="guest-hint">
            Podrás ver el mapa y buscar destinos. Para solicitar un viaje, deberás iniciar sesión.
          </p>
        </div>

        <p className="login-footer-text">
          Al continuar, aceptas nuestros Términos y Condiciones
        </p>
      </div>
    </div>
  );
}

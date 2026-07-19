import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import AvatarWithColor from './AvatarWithColor';

export default function ProfileMenu() {
  const { usuario, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setOpen(false);
    logout();
    window.location.href = '/login';
  };

  return (
    <div className="profile-menu" ref={menuRef}>
      <button
        className="menu-btn"
        onClick={() => setOpen(!open)}
        aria-label="Menú de perfil"
      >
        ☰
      </button>

      {open && (
        <div className="profile-dropdown">
          <div className="dropdown-header">
            <AvatarWithColor
              nombre={usuario?.nombre}
              foto={usuario?.foto}
              size={40}
            />
            <div className="dropdown-user-info">
              <strong>{usuario?.nombre || 'Usuario'}</strong>
              <small>{usuario?.rol === 'conductor' ? '🚕 Conductor' : '🚗 Pasajero'}</small>
            </div>
          </div>

          <div className="dropdown-divider" />

          <div className="dropdown-item" onClick={() => setOpen(false)}>
            <span className="dropdown-icon">👤</span>
            <span>Mi Perfil</span>
          </div>

          <div className="dropdown-item" onClick={() => {
            setOpen(false);
            window.location.href = '/seleccionar-rol';
          }}>
            <span className="dropdown-icon">🔄</span>
            <span>Cambiar Rol</span>
          </div>

          <div className="dropdown-divider" />

          <div className="dropdown-item dropdown-danger" onClick={handleLogout}>
            <span className="dropdown-icon">🚪</span>
            <span>Cerrar sesión</span>
          </div>
        </div>
      )}
    </div>
  );
}

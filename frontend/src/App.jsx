import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import Login from './components/Login';
import Register from './components/Register';
import CompletarPerfil from './components/CompletarPerfil';
import RoleSelector from './components/RoleSelector';
import PassengerMap from './components/PassengerMap';
import DriverMap from './components/DriverMap';
import WhatsAppButton from './components/WhatsAppButton';

function ProtectedRoute({ children }) {
  const { usuario, loading, isGuest } = useAuth();

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Cargando...</p>
      </div>
    );
  }

  // Allow access if user is logged in OR is a guest (for passenger map)
  if (!usuario && !isGuest) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default function App() {
  const { usuario } = useAuth();

  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/completar-perfil" element={
          <ProtectedRoute>
            <CompletarPerfil />
          </ProtectedRoute>
        } />
        <Route
          path="/seleccionar-rol"
          element={
            <ProtectedRoute>
              <RoleSelector />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pasajero"
          element={
            <ProtectedRoute>
              <PassengerMap />
            </ProtectedRoute>
          }
        />
        <Route
          path="/conductor"
          element={
            <ProtectedRoute>
              <DriverMap />
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>

      {/* Botón flotante de WhatsApp (visible solo para usuarios autenticados) */}
      {usuario && <WhatsAppButton floating={true} />}
    </>
  );
}

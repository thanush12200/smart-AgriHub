import { Navigate } from 'react-router-dom';
import { IS_DEMO } from '../api/mode';
import { useAuth } from '../context/AuthContext';
import StartPage from '../pages/StartPage';

const ProtectedRoute = ({ children, roles = [] }) => {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) return IS_DEMO ? <StartPage /> : <Navigate to="/login" replace />;
  if (roles.length && !roles.includes(user?.role)) return <Navigate to="/" replace />;

  return children;
};

export default ProtectedRoute;

import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function ProtectedRoute({ children, roles }) {
  const { token, user } = useAuth();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    const destination = user.role === 'admin'
      ? '/admin'
      : user.role === 'faculty'
        ? '/faculty'
        : '/student';
    return <Navigate to={destination} replace />;
  }

  return children;
}

export default ProtectedRoute;

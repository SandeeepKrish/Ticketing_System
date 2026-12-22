import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../store/AuthContext';
import { Spinner } from '../components/ui';
import { firstAllowedUserRoute, hasMenu } from '../utils/constants';

export default function ProtectedRoute({ roles, menu }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="grid min-h-screen place-items-center"><Spinner /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={firstAllowedUserRoute(user) || '/no-access'} replace />;
  if (menu && user.role !== 'admin' && !hasMenu(user, menu)) {
    const fallback = firstAllowedUserRoute(user);
    return <Navigate to={fallback || '/no-access'} replace />;
  }
  return <Outlet />;
}

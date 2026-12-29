import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { homePathFor, type Role } from '../types/auth';

export function FullPageSpinner() {
  return (
    <div className="min-h-[60vh] grid place-items-center text-blue-brand">
      <Loader2 className="animate-spin" size={32} />
    </div>
  );
}

interface Props {
  children: ReactNode;
  /** Roles allowed here. Omit to allow any signed-in user. */
  roles?: Role[];
  /** Pending, rejected and suspended accounts are sent to their status page unless this is false. */
  requireActive?: boolean;
}

export default function ProtectedRoute({ children, roles, requireActive = true }: Props) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (!user) {
    const adminOnly = roles?.length === 1 && roles[0] === 'ADMIN';
    return <Navigate to={adminOnly ? '/admin/login' : '/login'} replace state={{ from: location.pathname + location.search }} />;
  }
  if (roles && !roles.includes(user.role)) return <Navigate to={homePathFor(user)} replace />;
  if (requireActive && user.status !== 'ACTIVE') return <Navigate to="/account/status" replace />;
  return <>{children}</>;
}

import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { ROLE_SUBJECT, useAuth } from '@lark-apaas/client-toolkit/auth';

import { Skeleton } from '@client/src/components/ui/skeleton';

interface ProtectedOperationsRouteProps {
  children: ReactNode;
}

const ProtectedOperationsRoute = ({ children }: ProtectedOperationsRouteProps) => {
  const { ability, isLoading } = useAuth();

  if (isLoading) return <Skeleton className="h-64 w-full rounded-2xl" />;
  if (!ability.can('purchase_ops_admin', ROLE_SUBJECT)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

export default ProtectedOperationsRoute;

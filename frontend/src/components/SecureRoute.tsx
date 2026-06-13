import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, UserRole } from '../context/AuthContext';
import { useAppContext } from '../context/AppContext';

interface SecureRouteProps {
  children: React.ReactNode;
  requiredRole?: UserRole | UserRole[];
  fallbackPath?: string;
  loadingComponent?: React.ComponentType;
}

function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('telfresh_auth_token') || window.localStorage.getItem('telfresh_token');
}

function decodeJwtPayload(token: string): { id?: string; role?: string } | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;

    const payload = parts[1];
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + (4 - (base64.length % 4)) % 4, '=');

    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => `%${('00' + c.charCodeAt(0).toString(16)).slice(-2)}`)
        .join('')
    );

    const parsed = JSON.parse(json) as Record<string, unknown>;

    const rawId =
      (parsed.id as unknown) ??
      (parsed.userId as unknown) ??
      (parsed.sub as unknown) ??
      (parsed._id as unknown);

    const id =
      rawId != null && rawId !== ''
        ? String(rawId)
        : undefined;

    const rawRole = parsed.role ?? (parsed.roles as unknown);
    const role =
      rawRole == null
        ? undefined
        : Array.isArray(rawRole)
          ? rawRole[0] != null
            ? String(rawRole[0])
            : undefined
          : String(rawRole);

    return { id, role };
  } catch {
    return null;
  }
}

const SecureRoute: React.FC<SecureRouteProps> = ({
  children,
  requiredRole,
  fallbackPath = '/login',
  loadingComponent: LoadingComponent,
}) => {
  const auth = useAuth();
  const location = useLocation();
  const {
    isBusinessMode,
    currentBusiness,
    businessesLoading,
    hasLoadedBusinesses,
  } = useAppContext();
  const [isVerifying, setIsVerifying] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [redirectPath, setRedirectPath] = useState<string | null>(null);

  const activeToken = useMemo(() => auth.token ?? getStoredToken(), [auth.token]);
  const decodedPayload = useMemo(
    () => (activeToken ? decodeJwtPayload(activeToken) : null),
    [activeToken]
  );

  useEffect(() => {
    const verify = () => {
      setRedirectPath(null);

      if (!requiredRole) {
        setIsAuthorized(Boolean(activeToken) || auth.isAuthenticated);
        setIsVerifying(false);
        return;
      }

      const roleFromToken = decodedPayload?.role ?? null;
      const roleFromAuth = auth.user?.role ?? null;
      const roleToUse = (roleFromToken ?? roleFromAuth) as UserRole | null;

      if (!roleToUse) {
        setIsAuthorized(false);
        setIsVerifying(false);
        return;
      }

      const authorizedByRole = Array.isArray(requiredRole)
        ? requiredRole.includes(roleToUse)
        : roleToUse === requiredRole;

      if (!authorizedByRole) {
        setIsAuthorized(false);
        setIsVerifying(false);
        return;
      }

      const requiresBusinessman = Array.isArray(requiredRole)
        ? requiredRole.includes('businessman')
        : requiredRole === 'businessman';

      if (!requiresBusinessman) {
        setIsAuthorized(true);
        setIsVerifying(false);
        return;
      }

      if ((auth.isAuthenticated || Boolean(activeToken)) && (!hasLoadedBusinesses || businessesLoading)) {
        setIsAuthorized(false);
        setIsVerifying(true);
        return;
      }

      const authUserId = decodedPayload?.id ?? auth.user?.id;
      const businessBelongsToUser = Boolean(
        authUserId &&
          (auth.user?.role === 'admin' || currentBusiness?.ownerId === authUserId || false)
      );

      if (businessBelongsToUser) {
        setIsAuthorized(true);
        setIsVerifying(false);
        return;
      }

      const shouldRedirectToBusinessCreate =
        auth.isAuthenticated &&
        isBusinessMode &&
        auth.user?.role === 'user' &&
        !currentBusiness;

      if (shouldRedirectToBusinessCreate) {
        setIsAuthorized(false);
        setRedirectPath('/business/create');
        setIsVerifying(false);
        return;
      }

      setIsAuthorized(true);
      setIsVerifying(false);
    };

    verify();
  }, [
    activeToken,
    auth.isAuthenticated,
    auth.user?.id,
    auth.user?.role,
    businessesLoading,
    currentBusiness,
    decodedPayload?.id,
    decodedPayload?.role,
    hasLoadedBusinesses,
    isBusinessMode,
    requiredRole,
  ]);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' && window.localStorage.getItem('telfresh_debug_secure_route') === 'true') {
      // Keep as an opt-in diagnostic only.
      // eslint-disable-next-line no-console
      console.debug('[SECURE_ROUTE_STATE]', {
        pathname: location.pathname,
        requiredRole,
        isAuthenticated: auth.isAuthenticated,
        tokenPresent: Boolean(activeToken),
        roleFromToken: decodedPayload?.role ?? null,
        roleFromAuth: auth.user?.role ?? null,
        businessesLoading,
        hasLoadedBusinesses,
        currentBusinessId: currentBusiness?.id ?? null,
        currentBusinessOwnerId: currentBusiness?.ownerId ?? null,
      });
    }
  }, [
    activeToken,
    auth.isAuthenticated,
    auth.user?.role,
    businessesLoading,
    currentBusiness?.id,
    currentBusiness?.ownerId,
    decodedPayload?.role,
    hasLoadedBusinesses,
    location.pathname,
    requiredRole,
  ]);

  if (isVerifying) {
    if (LoadingComponent) return <LoadingComponent />;
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4" />
          <p>Verifying access...</p>
        </div>
      </div>
    );
  }

  if (redirectPath) {
    return <Navigate to={redirectPath} state={{ from: location }} replace />;
  }

  if (!isAuthorized) {
    return <Navigate to={fallbackPath} state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

export default SecureRoute;

import { useLayoutEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { publicPage } from './catalog';
import { googleLoaded, isPartnerPath, stopGoogle } from './google';

export function MeasurementBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const blocked = googleLoaded() && !publicPage(pathname) && pathname !== '/empresas' && !isPartnerPath(pathname);
  useLayoutEffect(() => {
    if (blocked) {
      stopGoogle();
      // A loaded container stays in its document. Mount excluded routes in a fresh one.
      window.location.reload();
    }
  }, [blocked, pathname]);
  return blocked ? null : children;
}

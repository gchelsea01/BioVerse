import { useCallback, useEffect, useState } from 'react';
import type { AdminSection } from './roles';

export type AdminRoute =
  | { name: 'home' }
  | { name: 'login' }
  | { name: 'projects' }
  | { name: 'project-new' }
  | { name: 'project-edit'; id: string }
  | { name: 'zones' }
  | { name: 'news' }
  | { name: 'reviews' }
  | { name: 'evidence' }
  | { name: 'incidents' }
  | { name: 'audit' }
  | { name: 'not-found' };

export function matchRoute(pathname: string): AdminRoute {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/admin') return { name: 'home' };
  if (path === '/admin/login') return { name: 'login' };
  if (path === '/admin/projects') return { name: 'projects' };
  if (path === '/admin/projects/new') return { name: 'project-new' };
  const m = /^\/admin\/projects\/([^/]+)$/.exec(path);
  if (m) return { name: 'project-edit', id: decodeURIComponent(m[1]) };
  if (path === '/admin/zones') return { name: 'zones' };
  if (path === '/admin/news') return { name: 'news' };
  if (path === '/admin/reviews') return { name: 'reviews' };
  if (path === '/admin/evidence') return { name: 'evidence' };
  if (path === '/admin/incidents') return { name: 'incidents' };
  if (path === '/admin/audit') return { name: 'audit' };
  return { name: 'not-found' };
}

export function sectionOf(route: AdminRoute): AdminSection | null {
  switch (route.name) {
    case 'projects':
    case 'project-new':
    case 'project-edit':
      return 'projects';
    case 'zones':
      return 'zones';
    case 'news':
      return 'news';
    case 'reviews':
      return 'reviews';
    case 'evidence':
      return 'evidence';
    case 'incidents':
      return 'incidents';
    case 'audit':
      return 'audit';
    default:
      return null;
  }
}

export type Navigate = (to: string, opts?: { replace?: boolean }) => void;

export function useAdminLocation(): [string, Navigate] {
  const [path, setPath] = useState(() => window.location.pathname);
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const navigate = useCallback<Navigate>((to, opts) => {
    if (to === window.location.pathname) {
      setPath(to);
      return;
    }
    if (opts?.replace) window.history.replaceState(null, '', to);
    else window.history.pushState(null, '', to);
    setPath(to);
    if (!/jsdom/i.test(navigator.userAgent)) window.scrollTo(0, 0);
  }, []);
  return [path, navigate];
}

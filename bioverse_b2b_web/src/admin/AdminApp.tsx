import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckSquare, Camera, FolderHeart, History, LogOut, MapPinned, Newspaper } from 'lucide-react';
import './admin.css';
import { AdminApiClient } from './api/client';
import { ROLE_LABELS, SECTIONS, canAccess, defaultPathFor, menuFor, type AdminSection } from './roles';
import { matchRoute, sectionOf, useAdminLocation } from './router';
import { clearSession, loadSession, saveSession, type AdminSession } from './session';
import { Link, ToastProvider } from './components';
import { LoginPage } from './pages/LoginPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectFormPage } from './pages/ProjectFormPage';
import { ZonesPage } from './pages/ZonesPage';
import { NewsPage } from './pages/NewsPage';
import { MissionReviewsPage } from './pages/MissionReviewsPage';
import { FieldEvidencePage } from './pages/FieldEvidencePage';
import { IncidentsPage } from './pages/IncidentsPage';
import { AuditLogsPage } from './pages/AuditLogsPage';

const ICONS: Record<AdminSection, typeof FolderHeart> = {
  projects: FolderHeart,
  zones: MapPinned,
  evidence: Camera,
  reviews: CheckSquare,
  incidents: AlertTriangle,
  news: Newspaper,
  audit: History,
};

export function AdminApp({ client: injected }: { client?: AdminApiClient } = {}) {
  const [session, setSession] = useState<AdminSession | null>(() => loadSession());
  const [notice, setNotice] = useState('');
  const [path, navigate] = useAdminLocation();
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const expire = useCallback(() => {
    clearSession();
    setSession(null);
    setNotice('Your session expired. Sign in again.');
  }, []);

  const client = useMemo(() => {
    if (injected) return injected;
    return new AdminApiClient({
      getSession: () => sessionRef.current,
      onSessionRefreshed: (s) => {
        saveSession(s);
        sessionRef.current = s;
        setSession(s);
      },
      onSessionExpired: expire,
    });
  }, [injected, expire]);

  useEffect(() => {
    document.title = 'BioVerse admin console';
  }, []);

  const route = matchRoute(path);

  // Redirects: signed out -> login, signed in on login/home -> first allowed page.
  useEffect(() => {
    if (!session && route.name !== 'login') {
      navigate('/admin/login', { replace: true });
    } else if (session && (route.name === 'login' || route.name === 'home')) {
      navigate(defaultPathFor(session.role) || '/admin/projects', { replace: true });
    }
  }, [session, route.name, navigate]);

  if (!session) {
    return (
      <ToastProvider>
        <div className="adm-root">
          <LoginPage
            client={client}
            notice={notice}
            onSignedIn={(s) => {
              setNotice('');
              sessionRef.current = s;
              setSession(s);
            }}
          />
        </div>
      </ToastProvider>
    );
  }

  const signOut = async () => {
    await client.logout();
    clearSession();
    setSession(null);
    setNotice('You signed out.');
  };

  const section = sectionOf(route);
  const menu = menuFor(session.role);
  const meta = section ? SECTIONS.find((s) => s.section === section) : undefined;
  const allowed = section ? canAccess(session.role, section) : false;

  let content: React.ReactNode = null;
  if (route.name === 'not-found' || (!section && route.name !== 'home' && route.name !== 'login')) {
    content = <Blocked title="Page not found" navigate={navigate} fallback={defaultPathFor(session.role)} />;
  } else if (section && !allowed) {
    content = (
      <Blocked
        title="Your role can't open this page"
        detail={`You're signed in as ${ROLE_LABELS[session.role].toLowerCase()}. Ask a super admin if you need access.`}
        navigate={navigate}
        fallback={defaultPathFor(session.role)}
      />
    );
  } else {
    switch (route.name) {
      case 'projects':
        content = <ProjectsPage client={client} role={session.role} navigate={navigate} />;
        break;
      case 'project-new':
        content = <ProjectFormPage key="new" client={client} role={session.role} navigate={navigate} />;
        break;
      case 'project-edit':
        content = <ProjectFormPage key={route.id} client={client} role={session.role} navigate={navigate} projectId={route.id} />;
        break;
      case 'zones':
        content = <ZonesPage client={client} />;
        break;
      case 'news':
        content = <NewsPage client={client} />;
        break;
      case 'reviews':
        content = <MissionReviewsPage client={client} />;
        break;
      case 'evidence':
        content = <FieldEvidencePage client={client} />;
        break;
      case 'incidents':
        content = <IncidentsPage client={client} />;
        break;
      case 'audit':
        content = <AuditLogsPage client={client} />;
        break;
      default:
        content = null;
    }
  }

  return (
    <ToastProvider>
      <div className="adm-root app-shell">
        <aside className="sidebar">
          <div className="brand-row">
            <img src="/logo_mark_dark.png" alt="BioVerse" />
            <span className="brand-title">BioVerse</span>
            <span className="brand-b2b-tag">Admin</span>
          </div>
          <div className="partner-card">
            <div className="partner-avatar">{(session.email || 'A').slice(0, 2).toUpperCase()}</div>
            <div className="adm-ellipsis">
              <div className="partner-name adm-ellipsis" title={session.email}>
                {session.email || 'Admin'}
              </div>
              <div className="partner-role">{ROLE_LABELS[session.role]}</div>
            </div>
          </div>
          <div className="adm-nav-label">Menu</div>
          <nav className="nav-list" aria-label="Admin navigation">
            {menu.map((m) => {
              const Icon = ICONS[m.section];
              return (
                <Link key={m.section} to={m.path} navigate={navigate} className={`nav-btn ${section === m.section ? 'active' : ''}`}>
                  <Icon size={16} /> <span>{m.label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="nav-footer">
            <button type="button" className="nav-btn" onClick={() => void signOut()}>
              <LogOut size={16} /> <span>Sign out</span>
            </button>
          </div>
        </aside>
        <div className="main-area">
          <header className="topbar">
            <div>
              <h1 className="topbar-title">{meta?.label || 'Admin console'}</h1>
              {meta && <div className="adm-topbar-sub">{meta.description}</div>}
            </div>
            <span className="badge-pill" title={client.baseUrl}>
              {new URL(client.baseUrl, window.location.href).host}
            </span>
          </header>
          <main className="content-body">{content}</main>
        </div>
      </div>
    </ToastProvider>
  );
}

function Blocked({
  title,
  detail,
  navigate,
  fallback,
}: {
  title: string;
  detail?: string;
  navigate: (to: string) => void;
  fallback: string | null;
}) {
  return (
    <div className="card adm-blocked">
      <h2 className="section-title">{title}</h2>
      {detail && <p className="adm-muted">{detail}</p>}
      {fallback && (
        <button type="button" className="btn-navy" onClick={() => navigate(fallback)}>
          Go to my pages
        </button>
      )}
    </div>
  );
}

export default AdminApp;

import { useEffect, useState } from 'react';
import { ApiLoginModal } from './components/ApiLoginModal';
import { Sidebar } from './components/Sidebar';
import { Toast } from './components/Toast';
import { Topbar } from './components/Topbar';
import { INITIAL_B2B_STATE } from './data/mockB2BData';
import { BrandAssetsPage } from './pages/BrandAssetsPage';
import { DashboardPage } from './pages/DashboardPage';
import { EsgReportsPage } from './pages/EsgReportsPage';
import { MissionReviewPage } from './pages/MissionReviewPage';
import { SettingsPage } from './pages/SettingsPage';
import { VisualProofPage } from './pages/VisualProofPage';
import {
  clearSession,
  fetchClientDashboard,
  fetchClientReports,
  getStoredEmail,
  getStoredToken,
  loginB2B,
} from './services/b2bApi';
import type {
  B2BPageId,
  B2BPortalState,
  CorporateOfficer,
  CorporateSettingsState,
  EsgReportFiling,
} from './types/b2b';
import {
  downloadExifManifest,
  downloadPojk51Report,
  downloadPrMediaRelease,
} from './utils/downloads';

const SETTINGS_STORAGE_KEY = 'bioverse_b2b_settings_v1';

export default function App() {
  const [activePage, setActivePage] = useState<B2BPageId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [state, setState] = useState<B2BPortalState>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        return {
          ...INITIAL_B2B_STATE,
          settings: { ...INITIAL_B2B_STATE.settings, ...JSON.parse(saved) },
        };
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_B2B_STATE;
  });

  function notify(msg: string) {
    setToastMsg(msg);
  }

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  async function syncWithLiveApi(token: string, email: string | null) {
    try {
      const [dash, reports] = await Promise.all([
        fetchClientDashboard(token),
        fetchClientReports(token),
      ]);

      const mappedReports: EsgReportFiling[] =
        reports.length > 0
          ? reports.map((r) => ({
              id: r.id,
              title: `Q${r.fiscal_quarter} ${r.fiscal_year} Marine ESG Progress Report`,
              period: `Q${r.fiscal_quarter} ${r.fiscal_year}`,
              generatedDate: new Date(r.created_at).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              }),
              auditorStatus:
                r.auditor_status === 'audited'
                  ? 'Audited'
                  : r.auditor_status === 'submitted'
                    ? 'Submitted to OJK'
                    : 'Approved',
              pdfUrl: r.chapter_pdf_url,
              csvUrl: r.raw_dataset_csv_url,
            }))
          : INITIAL_B2B_STATE.reports;

      setState((prev) => ({
        ...prev,
        isLiveApi: true,
        userEmail: email,
        fragmentsPlanted:
          dash.total_fragments_planted ?? prev.fragmentsPlanted,
        annualGoal: dash.annual_fragment_target ?? prev.annualGoal,
        survivalRate: dash.survival_rate_pct ?? prev.survivalRate,
        auditReadiness: dash.pojk51_readiness_pct ?? prev.auditReadiness,
        sroiRatio: dash.sroi_ratio ?? prev.sroiRatio,
        reports: mappedReports,
        settings: {
          ...prev.settings,
          legalName: dash.company_name || prev.settings.legalName,
          ojkTicker: dash.ojk_ticker || prev.settings.ojkTicker,
        },
      }));
    } catch {
      setState((prev) => ({ ...prev, isLiveApi: true, userEmail: email }));
    }
  }

  useEffect(() => {
    const token = getStoredToken();
    if (token) {
      void syncWithLiveApi(token, getStoredEmail());
    }
  }, []);

  async function handleLogin(email: string, password: string) {
    const { accessToken } = await loginB2B(email, password);
    await syncWithLiveApi(accessToken, email);
    notify(`Connected to BioVerse Live API as ${email}`);
  }

  function handleLogout() {
    clearSession();
    setState((prev) => ({ ...prev, isLiveApi: false, userEmail: null }));
    notify('Switched back to Demo Mode');
  }

  function handleSettingsChange(next: CorporateSettingsState) {
    setState((prev) => ({ ...prev, settings: next }));
  }

  function handleSaveSettings() {
    try {
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(state.settings)
      );
    } catch {
      // ignore
    }
    notify('Corporate profile & ESG settings saved');
  }

  function handleAddOfficer(officer: CorporateOfficer) {
    setState((prev) => ({
      ...prev,
      officers: [...prev.officers, officer],
    }));
  }

  function handleGenerateAuditPackage() {
    const newReport: EsgReportFiling = {
      id: `rep-${Date.now()}`,
      title: `Q4 2026 Marine ESG Audit Package (${state.settings.ojkTicker})`,
      period: 'Oct - Dec 2026',
      generatedDate: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      auditorStatus: 'Audited',
    };
    setState((prev) => ({
      ...prev,
      reports: [newReport, ...prev.reports],
    }));
    downloadPojk51Report(state, newReport.title);
    notify('New POJK 51 Audit Package generated & downloaded');
  }

  const pageMeta: Record<
    B2BPageId,
    { title: string; pill: string; cta: string; onCta: () => void }
  > = {
    dashboard: {
      title: 'B2B ESG Compliance Dashboard',
      pill: state.period,
      cta: 'Download Audit-Ready Report',
      onCta: () => {
        downloadPojk51Report(state);
        notify('POJK 51 Audit-Ready Report downloaded');
      },
    },
    'visual-proof': {
      title: 'Visual Proof & Subsea Telemetry',
      pill: state.settings.assignedSpiderFrame,
      cta: 'Download Raw 4K Media Archive (ZIP)',
      onCta: () => {
        downloadExifManifest(state);
        notify('Raw 4K Media EXIF Archive downloaded');
      },
    },
    'esg-reports': {
      title: 'ESG Reports & OJK POJK 51 Compliance Hub',
      pill: 'FY 2026 Sustainability',
      cta: 'Generate New Audit Package',
      onCta: handleGenerateAuditPackage,
    },
    'brand-assets': {
      title: 'Corporate Brand Assets & Subsea Plaque',
      pill: 'Spider Frame #04 Plaque',
      cta: 'Download Full PR Media Kit (ZIP)',
      onCta: () => {
        downloadPrMediaRelease(state);
        notify('Full PR Media Kit downloaded');
      },
    },
    'mission-review': {
      title: 'Admin Mission Proof Review',
      pill: 'CV Guard: Manual Review',
      cta: 'Sync Live Queue',
      onCta: () => {
        if (!state.isLiveApi) {
          setLoginOpen(true);
        } else {
          notify('Mission review queue synced with live API');
        }
      },
    },
    settings: {
      title: 'Corporate Account & ESG Settings',
      pill: 'Role: Corporate Admin',
      cta: 'Save Changes',
      onCta: handleSaveSettings,
    },
  };

  const currentMeta = pageMeta[activePage];
  const userInitials = state.settings.esgPic
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'BS';

  return (
    <div className="flex min-h-screen bg-[#F4FAF9] text-[#02364A]">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        settings={state.settings}
        auditReadiness={state.auditReadiness}
        isLiveApi={state.isLiveApi}
        userEmail={state.userEmail}
        onOpenLogin={() => setLoginOpen(true)}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={currentMeta.title}
          pillText={currentMeta.pill}
          ctaLabel={currentMeta.cta}
          onCtaClick={currentMeta.onCta}
          userInitials={userInitials}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-5 lg:p-7">
          {activePage === 'dashboard' && (
            <DashboardPage
              state={state}
              onNavigate={setActivePage}
              onNotify={notify}
            />
          )}
          {activePage === 'visual-proof' && (
            <VisualProofPage state={state} onNotify={notify} />
          )}
          {activePage === 'esg-reports' && (
            <EsgReportsPage state={state} onNotify={notify} />
          )}
          {activePage === 'brand-assets' && (
            <BrandAssetsPage state={state} onNotify={notify} />
          )}
          {activePage === 'mission-review' && (
            <MissionReviewPage
              isLiveApi={state.isLiveApi}
              onNotify={notify}
            />
          )}
          {activePage === 'settings' && (
            <SettingsPage
              settings={state.settings}
              officers={state.officers}
              onChangeSettings={handleSettingsChange}
              onAddOfficer={handleAddOfficer}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <ApiLoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLogin={handleLogin}
      />
      <Toast message={toastMsg} />
    </div>
  );
}

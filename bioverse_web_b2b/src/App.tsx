import { useEffect, useState } from 'react';
import { ApiLoginModal } from './components/ApiLoginModal';
import { Sidebar } from './components/Sidebar';
import { Toast } from './components/Toast';
import { Topbar } from './components/Topbar';
import { INITIAL_B2B_STATE } from './data/mockB2BData';
import { BrandAssetsPage } from './pages/BrandAssetsPage';
import { ContractsInvoicesPage } from './pages/ContractsInvoicesPage';
import { DashboardPage } from './pages/DashboardPage';
import { EsgReportsPage } from './pages/EsgReportsPage';
import { MissionReviewPage } from './pages/MissionReviewPage';
import { SettingsPage } from './pages/SettingsPage';
import { VisualProofPage } from './pages/VisualProofPage';
import {
  clearSession,
  downloadClientMediaArchive,
  downloadClientPRKit,
  downloadClientReportFile,
  fetchClientDashboard,
  fetchClientMembers,
  fetchClientMetrics,
  fetchClientReports,
  fetchClientSettings,
  generateClientReport,
  getStoredEmail,
  getStoredToken,
  inviteClientMember,
  loginB2B,
  updateClientSettings,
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
      const [dashRes, reportsRes, metricsRes, settingsRes, membersRes] =
        await Promise.allSettled([
          fetchClientDashboard(token),
          fetchClientReports(token),
          fetchClientMetrics(token),
          fetchClientSettings(token),
          fetchClientMembers(token),
        ]);

      const dash = dashRes.status === 'fulfilled' ? dashRes.value : null;
      const reports = reportsRes.status === 'fulfilled' ? reportsRes.value : [];
      const metricsData =
        metricsRes.status === 'fulfilled' ? metricsRes.value : null;
      const liveSettings =
        settingsRes.status === 'fulfilled' ? settingsRes.value : null;
      const liveMembers =
        membersRes.status === 'fulfilled' ? membersRes.value : [];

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
                r.auditor_status === 'certified' || r.auditor_status === 'audited'
                  ? 'Audited'
                  : r.auditor_status === 'submitted'
                    ? 'Submitted to OJK'
                    : r.auditor_status === 'draft'
                      ? 'Draft'
                      : 'Approved',
              pdfUrl: r.chapter_pdf_url,
              csvUrl: r.raw_dataset_csv_url,
            }))
          : INITIAL_B2B_STATE.reports;

      const mappedMetrics =
        metricsData && metricsData.items.length > 0
          ? metricsData.items.map((m) => ({
              id: m.id,
              indicator: m.indicator_name,
              baseline: `${m.baseline_value} ${m.unit}`,
              currentQ3: `${m.current_value} ${m.unit}`,
              target: `${m.target_value} ${m.unit}`,
              variance: `${Number(m.variance_percentage) >= 0 ? '+' : ''}${m.variance_percentage}%`,
              status: (m.status === 'compliant'
                ? 'Compliant'
                : m.status === 'at_risk'
                  ? 'Warning'
                  : 'Pending') as 'Compliant' | 'Pending' | 'Warning',
            }))
          : null;

      const mappedOfficers: CorporateOfficer[] | null =
        liveMembers.length > 0
          ? liveMembers.map((m) => ({
              id: m.id,
              initials: m.full_name
                .split(' ')
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() || '')
                .join(''),
              name: m.full_name,
              email: m.invited_email,
              role:
                m.role === 'corporate_admin'
                  ? 'Corporate Admin'
                  : m.role === 'external_auditor'
                    ? 'External Auditor'
                    : 'CSR Analyst',
              permission:
                m.permission === 'admin' || m.permission === 'sign_off'
                  ? 'Full Sign-Off'
                  : m.permission === 'view_only'
                    ? 'Read-Only'
                    : 'Draft & View',
            }))
          : null;

      const sroiStr =
        dash?.sroi && dash.sroi.sroi_ratio > 0
          ? `${dash.sroi.sroi_ratio.toFixed(2)}x`
          : dash?.sroi_ratio;

      setState((prev) => ({
        ...prev,
        isLiveApi: true,
        userEmail: email,
        fragmentsPlanted:
          dash?.sroi?.total_units_tracked ??
          dash?.used_sponsored_quota ??
          dash?.total_fragments_planted ??
          prev.fragmentsPlanted,
        annualGoal: dash?.annual_fragment_target ?? prev.annualGoal,
        survivalRate:
          dash?.sroi?.survival_rate_pct ??
          dash?.survival_rate_pct ??
          prev.survivalRate,
        auditReadiness: dash?.pojk51_readiness_pct ?? prev.auditReadiness,
        sroiRatio: sroiStr ?? prev.sroiRatio,
        biodiversityMetrics: mappedMetrics ?? prev.biodiversityMetrics,
        officers: mappedOfficers ?? prev.officers,
        reports: mappedReports,
        settings: {
          ...prev.settings,
          legalName:
            liveSettings?.legal_name ||
            dash?.legal_name ||
            dash?.company_name ||
            prev.settings.legalName,
          ojkTicker:
            liveSettings?.idx_ojk_ticker ||
            dash?.ojk_ticker ||
            prev.settings.ojkTicker,
          esgPic: liveSettings?.pic_name || prev.settings.esgPic,
          workEmail: liveSettings?.work_email || prev.settings.workEmail,
          contactPhone: liveSettings?.contact_phone || prev.settings.contactPhone,
          complianceFramework:
            liveSettings?.mandatory_framework || prev.settings.complianceFramework,
          biodiversityStandard:
            liveSettings?.biodiversity_standard ||
            prev.settings.biodiversityStandard,
          reportingFrequency:
            liveSettings?.reporting_frequency || prev.settings.reportingFrequency,
          exportFormat:
            liveSettings?.export_format || prev.settings.exportFormat,
          auditorDirectAccess:
            liveSettings?.external_auditor_direct_access ??
            prev.settings.auditorDirectAccess,
          laserInscription:
            liveSettings?.default_plaque_inscription_text ||
            prev.settings.laserInscription,
          publicTransparencyFeed:
            liveSettings?.public_transparency_feed_enabled ??
            prev.settings.publicTransparencyFeed,
          monthlyBiofoulingCert:
            liveSettings?.send_monthly_cleaning_cert ??
            prev.settings.monthlyBiofoulingCert,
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

  async function handleSaveSettings() {
    try {
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(state.settings)
      );
    } catch {
      // ignore
    }

    const token = getStoredToken();
    if (state.isLiveApi && token) {
      try {
        await updateClientSettings(token, {
          mandatory_framework: state.settings.complianceFramework,
          biodiversity_standard: state.settings.biodiversityStandard,
          reporting_frequency: state.settings.reportingFrequency,
          export_format: state.settings.exportFormat,
          external_auditor_direct_access: state.settings.auditorDirectAccess,
          default_plaque_inscription_text: state.settings.laserInscription,
          public_transparency_feed_enabled: state.settings.publicTransparencyFeed,
          send_monthly_cleaning_cert: state.settings.monthlyBiofoulingCert,
        });
        notify('Corporate settings saved to BioVerse Live API');
        return;
      } catch (err) {
        notify(
          err instanceof Error
            ? `API Save failed: ${err.message}`
            : 'Failed saving settings to live API'
        );
        return;
      }
    }

    notify('Corporate profile & ESG settings saved');
  }

  async function handleAddOfficer(officer: CorporateOfficer) {
    const token = getStoredToken();
    if (state.isLiveApi && token) {
      const roleMap = {
        'Corporate Admin': 'corporate_admin',
        'CSR Analyst': 'esg_manager',
        'External Auditor': 'external_auditor',
      } as const;
      const permMap = {
        'Full Sign-Off': 'sign_off',
        'Draft & View': 'edit',
        'Read-Only': 'view_only',
      } as const;
      try {
        await inviteClientMember(token, {
          full_name: officer.name,
          email: officer.email,
          role: roleMap[officer.role],
          permission: permMap[officer.permission],
        });
        notify(`Invited ${officer.email} via BioVerse Live API`);
      } catch (err) {
        notify(
          err instanceof Error
            ? `Invite failed: ${err.message}`
            : 'Failed inviting member via API'
        );
        return;
      }
    }

    setState((prev) => ({
      ...prev,
      officers: [...prev.officers, officer],
    }));
  }

  async function handleGenerateAuditPackage() {
    const token = getStoredToken();
    if (state.isLiveApi && token) {
      try {
        const res = await generateClientReport(token, {
          title: `Q4 2026 Marine ESG Audit Package (${state.settings.ojkTicker})`,
          fiscal_year: 2026,
          fiscal_quarter: 4,
        });
        await downloadClientReportFile(token, res.report.id, 'zip');
        await syncWithLiveApi(token, state.userEmail);
        notify('Live ESG Audit Package (PDF+CSV+ZIP) generated & downloaded');
        return;
      } catch (err) {
        notify(
          err instanceof Error
            ? `Report generation failed: ${err.message}`
            : 'Failed generating live report'
        );
        return;
      }
    }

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
      onCta: async () => {
        const token = getStoredToken();
        if (state.isLiveApi && token) {
          try {
            await downloadClientMediaArchive(token);
            notify('Live 4K Media & Telemetry Archive (ZIP) downloaded');
            return;
          } catch (err) {
            notify(
              err instanceof Error ? err.message : 'Live media archive download failed'
            );
            return;
          }
        }
        downloadExifManifest(state);
        notify('Raw 4K Media EXIF Archive downloaded');
      },
    },
    'esg-reports': {
      title: 'ESG Reports & OJK POJK 51 Compliance Hub',
      pill: 'FY 2026 Sustainability',
      cta: 'Generate New Audit Package',
      onCta: () => {
        void handleGenerateAuditPackage();
      },
    },
    'brand-assets': {
      title: 'Corporate Brand Assets & Subsea Plaque',
      pill: 'Spider Frame #04 Plaque',
      cta: 'Download Full PR Media Kit (ZIP)',
      onCta: async () => {
        const token = getStoredToken();
        if (state.isLiveApi && token) {
          try {
            await downloadClientPRKit(token);
            notify('Live Corporate PR Media Kit (ZIP) downloaded');
            return;
          } catch (err) {
            notify(
              err instanceof Error ? err.message : 'Live PR kit download failed'
            );
            return;
          }
        }
        downloadPrMediaRelease(state);
        notify('Full PR Media Kit downloaded');
      },
    },
    contracts: {
      title: 'Corporate Contracts & Billing Invoices',
      pill: 'FY 2026 Sponsorship',
      cta: 'Download Audit-Ready Report',
      onCta: () => {
        downloadPojk51Report(state);
        notify('POJK 51 Audit-Ready Report downloaded');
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
          {activePage === 'contracts' && (
            <ContractsInvoicesPage
              isLiveApi={state.isLiveApi}
              onNotify={notify}
            />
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

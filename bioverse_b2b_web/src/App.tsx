import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Box,
  Download,
  FileCheck2,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { ApiError, B2BApiClient } from './api';
import {
  DEMO_BRAND_ASSETS,
  DEMO_CONTRACTS,
  DEMO_DASHBOARD,
  DEMO_INVOICES,
  DEMO_MEMBERS,
  DEMO_PACKAGES,
  DEMO_REPORTS,
  DEMO_SETTINGS,
  DEMO_VISUAL_PROOF,
} from './demoData';
import { buildDemoMetricsCSV, demoSampleFor, saveBlob, saveUrl } from './demoDownloads';
import { BrandAssetsPage } from './pages/BrandAssetsPage';
import { ContractsPage } from './pages/ContractsPage';
import { DashboardPage } from './pages/DashboardPage';
import { EsgReportsPage } from './pages/EsgReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { VisualProofPage } from './pages/VisualProofPage';
import type {
  B2BContract,
  B2BInvoice,
  B2BPackage,
  BrandAssetsPortal,
  CompanyMember,
  CompanySettings,
  CorporateDashboard,
  EsgReport,
  MediaEvidence,
  PortalTab,
  SettingsResponse,
  VisualProof,
} from './types';

export function App() {
  const client = useMemo(() => new B2BApiClient(), []);

  const [mode, setMode] = useState<'auth' | 'live' | 'demo'>('auth');
  const [tab, setTab] = useState<PortalTab>('dashboard');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');
  const [errToast, setErrToast] = useState('');

  const [dashboard, setDashboard] = useState<CorporateDashboard>(DEMO_DASHBOARD);
  const [visualProof, setVisualProof] = useState<VisualProof>(DEMO_VISUAL_PROOF);
  const [reports, setReports] = useState<EsgReport[]>(DEMO_REPORTS);
  const [brandAssets, setBrandAssets] = useState<BrandAssetsPortal>(DEMO_BRAND_ASSETS);
  const [settingsRes, setSettingsRes] = useState<SettingsResponse>(DEMO_SETTINGS);
  const [members, setMembers] = useState<CompanyMember[]>(DEMO_MEMBERS);
  const [contracts, setContracts] = useState<B2BContract[]>(DEMO_CONTRACTS);
  const [invoices, setInvoices] = useState<B2BInvoice[]>(DEMO_INVOICES);
  const [packages, setPackages] = useState<B2BPackage[]>(DEMO_PACKAGES);

  const [monthFilter, setMonthFilter] = useState(0);
  const [periodLabel, setPeriodLabel] = useState('FY 2026 - Q3 (Jul - Sep)');
  const [inspecting, setInspecting] = useState<MediaEvidence | null>(null);
  const [auditModalOpen, setAuditModalOpen] = useState(false);

  const notify = (msg: string) => {
    setErrToast('');
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  useEffect(() => {
    if (mode === 'demo') {
      setContracts(DEMO_CONTRACTS);
      setInvoices(DEMO_INVOICES);
      setPackages(DEMO_PACKAGES);
      return;
    }
    if (mode !== 'live') return;
    let active = true;
    Promise.all([client.getContracts(), client.getInvoices(), client.getPackages()])
      .then(([c, i, p]) => {
        if (!active) return;
        setContracts(c.items);
        setInvoices(i.items);
        setPackages(p.items);
      })
      .catch(() => {
        // Keep previously loaded or empty state without blocking dashboard render
      });
    return () => {
      active = false;
    };
  }, [mode, client]);

  const notifyErr = (err: unknown) => {
    setToast('');
    setErrToast(err instanceof Error ? err.message : 'Operation failed');
  };

  const downloadDemoFile = (file: string, message: string) => {
    saveUrl(`${import.meta.env.BASE_URL}demo/${file}`, file);
    notify(message);
  };

  const loadAllLive = async () => {
    const [d, vp, reps, ba, st, mem] = await Promise.all([
      client.getDashboard(),
      client.getVisualProof(),
      client.getReports(),
      client.getBrandAssets(),
      client.getSettings(),
      client.getMembers(),
    ]);
    setDashboard(d);
    setVisualProof(vp);
    setReports(reps);
    setBrandAssets(ba);
    setSettingsRes(st);
    setMembers(mem.items || []);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);
    try {
      await client.login(email, password);
      await loadAllLive();
      setMode('live');
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'Unable to sign in to corporate portal');
    } finally {
      setLoading(false);
    }
  };

  const enterDemo = () => {
    setDashboard(DEMO_DASHBOARD);
    setVisualProof(DEMO_VISUAL_PROOF);
    setReports(DEMO_REPORTS);
    setBrandAssets(DEMO_BRAND_ASSETS);
    setSettingsRes(DEMO_SETTINGS);
    setMembers(DEMO_MEMBERS);
    setMode('demo');
  };

  const handleMonthChange = async (month: number) => {
    setMonthFilter(month);
    if (mode === 'live') {
      try {
        const vp = await client.getVisualProof(month || undefined);
        setVisualProof(vp);
      } catch (err) {
        notifyErr(err);
      }
    }
  };

  const canWrite = settingsRes.permission === 'admin' || settingsRes.permission === 'sign_off' || settingsRes.permission === 'edit';
  const canSignOff = settingsRes.permission === 'admin' || settingsRes.permission === 'sign_off';

  const handleUpdateAuditorStatus = async (reportId: string, status: 'submitted' | 'certified') => {
    if (mode === 'demo') {
      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, auditor_status: status } : r)));
      notify(`Report auditor status updated to ${status.toUpperCase()} (Demo Preview).`);
      return;
    }
    try {
      const updated = await client.updateReportAuditorStatus(reportId, status);
      setReports((prev) => prev.map((r) => (r.id === reportId ? updated : r)));
      notify(`Report auditor status updated to ${updated.auditor_status.toUpperCase()}.`);
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleGenerateReport = async (title: string, year: number, quarter: number) => {
    if (mode === 'demo') {
      const created: EsgReport = {
        id: `demo-${Date.now()}`,
        company_id: dashboard.company_id,
        title,
        fiscal_year: year,
        fiscal_quarter: quarter,
        reporting_period_label: `Q${quarter} ${year}`,
        pojk51_readiness_pct: dashboard.pojk51_readiness_pct.toFixed(2),
        assurance_grade: 'Grade_A',
        auditor_status: 'certified',
        created_at: new Date().toISOString(),
      };
      setReports((prev) => [created, ...prev]);
      notify('Audit report compiled (Demo Preview).');
      return;
    }
    try {
      const rep = await client.generateReport(title, year, quarter);
      setReports((prev) => [rep, ...prev]);
      notify('Audit report generated successfully.');
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleDownloadReport = async (reportId: string, format: 'pdf' | 'csv' | 'zip') => {
    if (mode === 'demo') {
      if (format === 'csv') {
        saveBlob(new Blob([buildDemoMetricsCSV(dashboard)], { type: 'text/csv;charset=utf-8' }), 'bioverse-biodiversity-metrics-demo.csv');
        notify('Downloaded biodiversity dataset (CSV, demo data).');
        return;
      }
      // Demo mode serves sample files built by the backend report generator
      // from the same demo data shown in the portal.
      const sample = demoSampleFor(reportId);
      const file = format === 'pdf' ? `bioverse-esg-report-${sample}.pdf` : `bioverse-esg-bundle-${sample}.zip`;
      saveUrl(`${import.meta.env.BASE_URL}demo/${file}`, file);
      notify(`Downloaded sample ESG ${format === 'pdf' ? 'report (PDF)' : 'audit bundle (ZIP)'} for ${sample.toUpperCase().replace('-', ' ')}.`);
      return;
    }
    try {
      await client.downloadFile(`/b2b/reports/${reportId}/download?format=${format}`, `bioverse-esg-${reportId.slice(0, 8)}.${format}`);
      notify(`Downloaded ESG report (${format.toUpperCase()}).`);
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleCreateServiceRequest = async (frameId: string, requestType: string, scheduledDate: string) => {
    if (mode === 'demo') {
      setBrandAssets((prev) => ({
        ...prev,
        service_requests: [
          {
            id: `sr-${Date.now()}`,
            spider_frame_id: frameId,
            frame_code: prev.frames.find((f) => f.id === frameId)?.frame_code || 'SLM-04A',
            request_type: requestType,
            status: 'requested',
            scheduled_date: scheduledDate,
            created_at: new Date().toISOString(),
          },
          ...prev.service_requests,
        ],
      }));
      notify('Diver field service request submitted.');
      return;
    }
    try {
      const created = await client.createServiceRequest(frameId, requestType, scheduledDate);
      setBrandAssets((prev) => ({ ...prev, service_requests: [created, ...prev.service_requests] }));
      notify('Diver field service request submitted.');
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleSaveSettings = async (patch: Partial<CompanySettings>) => {
    if (mode === 'demo') {
      setSettingsRes((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
      setDashboard((prev) => ({
        ...prev,
        legal_name: patch.legal_name || prev.legal_name,
        annual_fragment_target: patch.annual_fragment_target ?? prev.annual_fragment_target,
        brand_asset_summary: prev.brand_asset_summary
          ? { ...prev.brand_asset_summary, plaque_inscription_text: patch.default_plaque_inscription_text || prev.brand_asset_summary.plaque_inscription_text }
          : undefined,
      }));
      notify('Organization settings updated.');
      return;
    }
    try {
      const updated = await client.updateSettings(patch);
      setSettingsRes((prev) => ({ ...prev, settings: updated }));
      await loadAllLive();
      notify('Organization settings saved to backend.');
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleInviteMember = async (fullName: string, invEmail: string, role: string, permission: string) => {
    if (mode === 'demo') {
      setMembers((prev) => [
        ...prev,
        { id: `mem-${Date.now()}`, company_id: dashboard.company_id, full_name: fullName, invited_email: invEmail, role, permission, is_accepted: true },
      ]);
      notify(`Invited ${fullName} (${role}).`);
      return;
    }
    try {
      const created = await client.inviteMember(fullName, invEmail, role, permission);
      setMembers((prev) => [...prev, created]);
      notify(`Invited ${created.full_name}.`);
    } catch (err) {
      notifyErr(err);
    }
  };

  if (mode === 'auth') {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, background: 'linear-gradient(145deg, #073140 0%, #0f5666 55%, #eaf7f5 100%)' }}>
        <div className="card" style={{ width: '100%', maxWidth: 440, padding: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <img src="/logo_mark_dark.png" alt="BioVerse" style={{ width: 34, height: 34, objectFit: 'contain' }} />
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 800 }}>Bioverse B2B Portal</h1>
              <div style={{ fontSize: 12, color: 'var(--slate-500)' }}>Corporate ESG Compliance &amp; Subsea Telemetry</div>
            </div>
          </div>

          {authError && <div className="banner-error" style={{ marginBottom: 14 }}>{authError}</div>}

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <label htmlFor="login-email">Corporate Work Email</label>
              <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="esg@company.co.id" required />
            </div>
            <div className="field">
              <label htmlFor="login-password">Password</label>
              <input id="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required />
            </div>
            <button type="submit" className="btn-navy" style={{ justifyContent: 'center', padding: '12px 16px' }} disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in to Corporate Portal'}
            </button>
          </form>

          <div style={{ margin: '18px 0 10px', borderTop: '1px solid var(--slate-200)', paddingTop: 16 }}>
            <button type="button" className="btn-teal" style={{ width: '100%' }} onClick={enterDemo}>
              Open Interactive Demo (PT Samudera Nusantara Tbk)
            </button>
          </div>
          <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--slate-500)' }}>
            BioVerse Operations Team?{' '}
            <a href="/admin" style={{ color: 'var(--navy-900)', fontWeight: 700, textDecoration: 'none' }}>
              Open Admin Console →
            </a>
          </div>
        </div>
      </div>
    );
  }

  const headerMeta: Record<PortalTab, { title: string; sub: string }> = {
    dashboard: { title: 'B2B ESG Compliance Dashboard', sub: 'ACTIVE MONITORING • MARINE RESTORATION' },
    'visual-proof': { title: 'Visual Proof & Subsea Telemetry', sub: 'REAL-TIME RESTORATION MONITORING' },
    'esg-reports': { title: 'ESG Reports & Audit Center', sub: 'POJK 51/2017 & GRI BIODIVERSITY EXPORTS' },
    contracts: { title: 'Contracts & Sponsorship Billing', sub: 'CSR AGREEMENTS, INVOICES & ENTERPRISE TIERS' },
    'brand-assets': { title: 'Brand Assets & Diver Maintenance', sub: 'SEABED LOGO PLAQUE & PR MEDIA KIT' },
    settings: { title: 'Organization & Compliance Settings', sub: 'FRAMEWORKS, PLAQUE INSCRIPTION & AUDITOR RBAC' },
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-row">
          <img src="/logo_mark_dark.png" alt="BioVerse" />
          <span className="brand-title">BioVerse</span>
          <span className="brand-b2b-tag">B2B</span>
        </div>

        <div className="partner-card">
          <div className="partner-avatar">
            {dashboard.legal_name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
          </div>
          <div>
            <div className="partner-name">{dashboard.legal_name}</div>
            <div className="partner-role">OJK Ticker: {dashboard.idx_ojk_ticker || 'SMDR.JK'}</div>
          </div>
        </div>

        <div className="nav-section-label">ENTERPRISE MENU</div>
        <nav className="nav-list" aria-label="B2B Navigation">
          <button type="button" className={`nav-btn ${tab === 'dashboard' ? 'active' : ''}`} onClick={() => setTab('dashboard')}>
            <LayoutDashboard size={16} /> <span>Dashboard</span>
          </button>
          <button type="button" className={`nav-btn ${tab === 'visual-proof' ? 'active' : ''}`} onClick={() => setTab('visual-proof')}>
            <HelpCircle size={16} /> <span>Visual Proof</span>
          </button>
          <button type="button" className={`nav-btn ${tab === 'esg-reports' ? 'active' : ''}`} onClick={() => setTab('esg-reports')}>
            <FileText size={16} /> <span>ESG Reports</span>
          </button>
          <button type="button" className={`nav-btn ${tab === 'contracts' ? 'active' : ''}`} onClick={() => setTab('contracts')}>
            <FileCheck2 size={16} /> <span>Contracts &amp; Billing</span>
          </button>
          <button type="button" className={`nav-btn ${tab === 'brand-assets' ? 'active' : ''}`} onClick={() => setTab('brand-assets')}>
            <Box size={16} /> <span>Brand Assets</span>
          </button>
          <button type="button" className={`nav-btn ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>
            <Settings size={16} /> <span>Settings</span>
          </button>
        </nav>

        <div className="sidebar-audit-card">
          <div className="sidebar-audit-eyebrow">POJK 51 / {dashboard.biodiversity_standard || 'GRI 304'}</div>
          <div className="sidebar-audit-title">Audit Readiness: {dashboard.pojk51_readiness_pct.toFixed(1)}%</div>
          <div className="sidebar-audit-track">
            <div className="sidebar-audit-fill" style={{ width: `${Math.min(100, dashboard.pojk51_readiness_pct)}%` }} />
          </div>
          <div className="sidebar-audit-foot">Verified by Pokmaswas &amp; PwC</div>
        </div>

        <div className="nav-footer">
          <button type="button" className="nav-btn" onClick={() => setMode('auth')}>
            <LogOut size={16} /> <span>Switch Account</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <h1 className="topbar-title">{headerMeta[tab].title}</h1>
            <div className="topbar-sub">{headerMeta[tab].sub}</div>
          </div>
          <div className="topbar-actions">
            <span className="badge-pill">
              <ShieldCheck size={13} />
              {mode === 'live' ? 'LIVE API' : 'DEMO'}
            </span>
            {tab === 'visual-proof' ? (
              <>
                <span className="pill-select">● {visualProof.frames[0]?.frame_code || 'Spider Frame #SLM-04A'}</span>
                <button
                  type="button"
                  className="btn-navy"
                  onClick={() =>
                    mode === 'live'
                      ? client.downloadFile('/b2b/media-archive.zip', 'bioverse-4k-media-archive.zip').catch(notifyErr)
                      : downloadDemoFile('bioverse-media-archive.zip', 'Downloaded media archive index (ZIP, demo data).')
                  }
                >
                  <Archive size={15} />
                  <span>Download Raw 4K Media Archive (ZIP)</span>
                </button>
              </>
            ) : (
              <>
                <select className="pill-select" value={periodLabel} onChange={(e) => setPeriodLabel(e.target.value)} aria-label="Reporting period">
                  <option>FY 2026 - Q3 (Jul - Sep)</option>
                  <option>FY 2026 - Q2 (Apr - Jun)</option>
                  <option>FY 2026 - Full Year</option>
                </select>
                <button
                  type="button"
                  className="btn-navy"
                  onClick={() => handleDownloadReport(reports[0]?.id || 'latest', 'pdf')}
                >
                  <Download size={15} />
                  <span>Download Audit-Ready Report</span>
                </button>
              </>
            )}
            <div className="topbar-avatar" title={settingsRes.settings.legal_name}>
              {dashboard.legal_name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
            </div>
          </div>
        </header>

        <main className="content-body">
          {toast && <div className="banner-toast">{toast}</div>}
          {errToast && <div className="banner-error">{errToast}</div>}

          {tab === 'dashboard' && (
            <DashboardPage
              dashboard={dashboard}
              onOpenVisualProof={() => setTab('visual-proof')}
              onDownloadReport={() => handleDownloadReport(reports[0]?.id || 'latest', 'pdf')}
              onDownloadMetricsCSV={() =>
                mode === 'live'
                  ? client.downloadFile('/b2b/metrics/export', 'bioverse-biodiversity-metrics.csv').catch(notifyErr)
                  : handleDownloadReport('metrics', 'csv')
              }
              onDownloadPRKit={() =>
                mode === 'live'
                  ? client.downloadFile('/b2b/pr-kit', 'bioverse-pr-media-kit.zip').catch(notifyErr)
                  : downloadDemoFile('bioverse-pr-media-kit.zip', 'Downloaded PR media kit (ZIP, demo data).')
              }
              onInspectEvidence={setInspecting}
            />
          )}

          {tab === 'visual-proof' && (
            <VisualProofPage
              visualProof={visualProof}
              selectedMonth={monthFilter}
              onChangeMonth={handleMonthChange}
              onRequestPhotoPass={(frameId) => {
                if (!canWrite) {
                  notifyErr(new Error('Read-only auditor role cannot request photo passes'));
                  return;
                }
                void handleCreateServiceRequest(frameId, 'photo_documentation', new Date().toISOString().slice(0, 10));
              }}
              onInspectEvidence={setInspecting}
              onViewAuditLog={() => setAuditModalOpen(true)}
            />
          )}

          {tab === 'esg-reports' && (
            <EsgReportsPage
              dashboard={dashboard}
              reports={reports}
              canWrite={canWrite}
              canSignOff={canSignOff}
              onGenerateReport={handleGenerateReport}
              onUpdateAuditorStatus={handleUpdateAuditorStatus}
              onDownloadFormat={handleDownloadReport}
            />
          )}

          {tab === 'contracts' && (
            <ContractsPage
              contracts={contracts}
              invoices={invoices}
              packages={packages}
              onRequestPackageInfo={(pkg) =>
                notify(`Expansion proposal inquiry noted for ${pkg.sku_code} (${pkg.name}). Our B2B team will contact ${settingsRes.settings.legal_name}.`)
              }
            />
          )}

          {tab === 'brand-assets' && (
            <BrandAssetsPage
              brandAssets={brandAssets}
              canWrite={canWrite}
              onDownloadPRKit={() =>
                mode === 'live'
                  ? client.downloadFile('/b2b/pr-kit', 'bioverse-pr-media-kit.zip').catch(notifyErr)
                  : downloadDemoFile('bioverse-pr-media-kit.zip', 'Downloaded PR media kit (ZIP, demo data).')
              }
              onCreateServiceRequest={handleCreateServiceRequest}
            />
          )}

          {tab === 'settings' && (
            <SettingsPage
              settingsRes={settingsRes}
              members={members}
              onSaveSettings={handleSaveSettings}
              onInviteMember={handleInviteMember}
            />
          )}
        </main>
      </div>

      {inspecting && (
        <div className="modal-backdrop" onClick={() => setInspecting(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="section-title">{inspecting.milestone_title}</h2>
            <p className="section-sub" style={{ marginBottom: 12 }}>
              Frame: {inspecting.frame_code || 'SLM-04A'} • GPS: {inspecting.gps_latitude}, {inspecting.gps_longitude} • Depth: {inspecting.depth_meters}m
            </p>
            <img src={inspecting.media_url} alt={inspecting.milestone_title} style={{ width: '100%', height: 220, objectFit: 'cover', borderRadius: 10 }} />
            <pre style={{ background: 'var(--slate-50)', padding: 12, borderRadius: 8, fontSize: 12, overflowX: 'auto', marginTop: 12 }}>
              {JSON.stringify(inspecting.exif_metadata || { has_gps: true, depth_meters: inspecting.depth_meters }, null, 2)}
            </pre>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
              <button type="button" className="btn-navy" onClick={() => setInspecting(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {auditModalOpen && (
        <div className="modal-backdrop" onClick={() => setAuditModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="section-title">Immutable Evidence Hash &amp; Audit Log</h2>
            <p className="section-sub">SHA-256 Digest: {visualProof.metadata_transparency.full_sha256}</p>
            <p style={{ fontSize: 13 }}>
              Verified Evidence Records: <strong>{visualProof.metadata_transparency.evidence_count}</strong> • Last Audit:{' '}
              <strong>{visualProof.metadata_transparency.last_audit_label}</strong>
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
              <button type="button" className="btn-navy" onClick={() => setAuditModalOpen(false)}>Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

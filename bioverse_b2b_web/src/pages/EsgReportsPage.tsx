import { useState } from 'react';
import { Archive, BadgeCheck, FileSpreadsheet, FileText, PlusCircle } from 'lucide-react';
import type { CorporateDashboard, EsgReport } from '../types';

interface Props {
  dashboard: CorporateDashboard;
  reports: EsgReport[];
  canWrite: boolean;
  canSignOff: boolean;
  onGenerateReport: (title: string, year: number, quarter: number) => Promise<void>;
  onUpdateAuditorStatus: (reportId: string, status: 'submitted' | 'certified') => Promise<void>;
  onDownloadFormat: (reportId: string, format: 'pdf' | 'csv' | 'zip') => void;
}

export function EsgReportsPage({
  dashboard,
  reports,
  canWrite,
  canSignOff,
  onGenerateReport,
  onUpdateAuditorStatus,
  onDownloadFormat,
}: Props) {
  const [title, setTitle] = useState('FY 2026 Q4 POJK 51 Biodiversity Audit');
  const [year, setYear] = useState(2026);
  const [quarter, setQuarter] = useState(4);
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onGenerateReport(title, year, quarter);
    } finally {
      setSubmitting(false);
    }
  };

  const latestId = reports[0]?.id || 'latest';

  return (
    <>
      <div className="kpi-grid">
        <div className="card-mint">
          <div className="kpi-top-row">
            <div className="kpi-label">POJK 51/2017 Audit Readiness</div>
            <span className="kpi-pill-badge">Ready for Filing</span>
          </div>
          <div className="kpi-row">
            <span className="kpi-value">{dashboard.pojk51_readiness_pct.toFixed(1)}%</span>
          </div>
          <div className="kpi-foot" style={{ marginTop: 14 }}>
            <span>All mandatory environmental disclosures completed</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-top-row">
            <div className="kpi-label">{dashboard.biodiversity_standard || 'GRI 304'} Compliance</div>
            <span className="kpi-pill-badge">100% Verified</span>
          </div>
          <div className="kpi-row">
            <span className="kpi-value">5 / 5 Criteria Met</span>
          </div>
          <div className="kpi-foot" style={{ marginTop: 14 }}>
            <span>Marine species tracking &amp; habitat baseline established</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-top-row">
            <div className="kpi-label">Independent Assurance Status</div>
            <span className="kpi-pill-badge">PwC Assured</span>
          </div>
          <div className="kpi-row">
            <span className="kpi-value">Grade A Certified</span>
          </div>
          <div className="kpi-foot" style={{ marginTop: 14 }}>
            <span>SROI 1 : {dashboard.sroi_ratio.toFixed(2)} • Ready for external auditor sign-off</span>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="section-head">
          <div>
            <h2 className="section-title">Audit-Ready Download Center</h2>
            <div className="section-sub">Pre-formatted sustainability disclosures and raw marine telemetry packages for regulatory submission</div>
          </div>
        </div>
        <div className="download-grid-3">
          <div className="download-box featured">
            <span className="download-tag">PDF REPORT</span>
            <strong style={{ fontSize: 13 }}>Annual Sustainability Report Chapter (POJK 51)</strong>
            <span style={{ fontSize: 11.5, color: 'var(--slate-500)', flex: 1 }}>
              Pre-formatted executive summary, SROI calculation, and biodiversity impact metrics.
            </span>
            <button type="button" className="btn-navy" onClick={() => onDownloadFormat(latestId, 'pdf')}>
              <FileText size={14} /> Download PDF Chapter
            </button>
          </div>
          <div className="download-box">
            <span className="download-tag">CSV / EXCEL</span>
            <strong style={{ fontSize: 13 }}>Marine Biodiversity Raw Dataset (CSV/Excel)</strong>
            <span style={{ fontSize: 11.5, color: 'var(--slate-500)', flex: 1 }}>
              Benthic cover surveys, fish biomass transect logs, and survival rate tracking tables.
            </span>
            <button type="button" className="btn-teal" onClick={() => onDownloadFormat(latestId, 'csv')}>
              <FileSpreadsheet size={14} /> Download CSV Dataset
            </button>
          </div>
          <div className="download-box">
            <span className="download-tag">ZIP ARCHIVE</span>
            <strong style={{ fontSize: 13 }}>Visual Audit Annex &amp; GPS Certificate (ZIP)</strong>
            <span style={{ fontSize: 11.5, color: 'var(--slate-500)', flex: 1 }}>
              Verified 4K photos with embedded GPS EXIF tags and Pokmaswas diver stamps.
            </span>
            <button type="button" className="btn-teal" onClick={() => onDownloadFormat(latestId, 'zip')}>
              <Archive size={14} /> Download Visual Archive
            </button>
          </div>
        </div>
      </div>

      {canWrite && (
        <form className="card" onSubmit={handleCreate}>
          <div className="section-head">
            <div>
              <h2 className="section-title">Generate New Audit Report</h2>
              <div className="section-sub">Compiles live coral fragments, SROI, survival benchmarks, and verified media into PDF/CSV/ZIP</div>
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="report-title">Report Title</label>
              <input id="report-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="field">
                <label htmlFor="report-year">Fiscal Year</label>
                <input id="report-year" type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} min={2024} max={2035} required />
              </div>
              <div className="field">
                <label htmlFor="report-quarter">Quarter</label>
                <select id="report-quarter" value={quarter} onChange={(e) => setQuarter(Number(e.target.value))}>
                  <option value={1}>Q1</option>
                  <option value={2}>Q2</option>
                  <option value={3}>Q3</option>
                  <option value={4}>Q4</option>
                </select>
              </div>
            </div>
          </div>
          <div style={{ marginTop: 14 }}>
            <button type="submit" className="btn-navy" disabled={submitting}>
              <PlusCircle size={15} />
              <span>{submitting ? 'Compiling Report...' : 'Generate Audit Report'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="card">
        <div className="section-head">
          <div>
            <h2 className="section-title">ESG Audit Report Archive</h2>
            <div className="section-sub">Download certified compliance chapters for board &amp; external auditor review</div>
          </div>
        </div>
        <table className="metrics-table">
          <thead>
            <tr>
              <th>Report Title</th>
              <th>Period</th>
              <th>POJK 51</th>
              <th>Grade</th>
              <th>Status</th>
              <th>Exports</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r.id}>
                <td><strong>{r.title}</strong></td>
                <td>{r.reporting_period_label || `Q${r.fiscal_quarter} ${r.fiscal_year}`}</td>
                <td>{r.pojk51_readiness_pct}%</td>
                <td>{r.assurance_grade}</td>
                <td><span className="badge-pill">{r.auditor_status.toUpperCase()}</span></td>
                <td>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button type="button" className="btn-outline" onClick={() => onDownloadFormat(r.id, 'pdf')}>
                      <FileText size={13} /> PDF
                    </button>
                    <button type="button" className="btn-outline" onClick={() => onDownloadFormat(r.id, 'csv')}>
                      <FileSpreadsheet size={13} /> CSV
                    </button>
                    <button type="button" className="btn-navy" style={{ padding: '7px 11px', fontSize: 12 }} onClick={() => onDownloadFormat(r.id, 'zip')}>
                      <Archive size={13} /> ZIP
                    </button>
                    {canSignOff && r.auditor_status === 'draft' && (
                      <button
                        type="button"
                        className="btn-teal"
                        style={{ padding: '7px 11px', fontSize: 12 }}
                        onClick={() => void onUpdateAuditorStatus(r.id, 'submitted')}
                      >
                        <BadgeCheck size={13} /> Submit for Audit
                      </button>
                    )}
                    {canSignOff && (r.auditor_status === 'submitted' || r.auditor_status === 'under_review') && (
                      <button
                        type="button"
                        className="btn-teal"
                        style={{ padding: '7px 11px', fontSize: 12 }}
                        onClick={() => void onUpdateAuditorStatus(r.id, 'certified')}
                      >
                        <BadgeCheck size={13} /> Certify Report
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

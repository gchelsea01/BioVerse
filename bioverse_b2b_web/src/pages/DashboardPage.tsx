import { CheckCircle2, Download, FileSpreadsheet, MapPin } from 'lucide-react';
import type { CorporateDashboard, MediaEvidence } from '../types';

interface Props {
  dashboard: CorporateDashboard;
  onOpenVisualProof: () => void;
  onDownloadReport: () => void;
  onDownloadMetricsCSV: () => void;
  onDownloadPRKit: () => void;
  onInspectEvidence: (ev: MediaEvidence) => void;
}

export function DashboardPage({
  dashboard,
  onOpenVisualProof,
  onDownloadReport,
  onDownloadMetricsCSV,
  onDownloadPRKit,
  onInspectEvidence,
}: Props) {
  const targetPct = dashboard.annual_fragment_target > 0
    ? Math.round((dashboard.total_coral_fragments_planted / dashboard.annual_fragment_target) * 100)
    : 100;
  const survivalPct = dashboard.baseline_survival_rate;
  const sroiPct = Math.min(100, Math.round((dashboard.sroi_ratio / Math.max(dashboard.target_sroi_ratio, 1)) * 82));
  const sroiDiff = dashboard.target_sroi_ratio > 0
    ? (((dashboard.sroi_ratio - dashboard.target_sroi_ratio) / dashboard.target_sroi_ratio) * 100).toFixed(1)
    : '15.7';

  return (
    <>
      <div className="kpi-grid">
        <div className="card-mint">
          <div className="kpi-top-row">
            <div className="kpi-label">Total Coral Fragments Planted</div>
            <span className="kpi-pill-badge">+{Math.max(0, targetPct - 100)}% vs Target</span>
          </div>
          <div className="kpi-row">
            <span className="kpi-value">{dashboard.total_coral_fragments_planted.toLocaleString()}</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${Math.min(100, targetPct)}%` }} />
          </div>
          <div className="kpi-foot">
            <span>Goal: {dashboard.annual_fragment_target.toLocaleString()} Fragments</span>
            <strong>{targetPct}% Achieved</strong>
          </div>
        </div>

        <div className="card">
          <div className="kpi-top-row">
            <div className="kpi-label">Baseline Survival Rate</div>
            <span className="kpi-pill-badge">{survivalPct >= dashboard.target_survival_benchmark ? 'Over Benchmark' : 'Monitoring'}</span>
          </div>
          <div className="kpi-row">
            <span className="kpi-value">{survivalPct.toFixed(2)}%</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${Math.min(100, survivalPct)}%` }} />
          </div>
          <div className="kpi-foot">
            <span>OJK / GRI 304 Benchmark: &gt; {dashboard.target_survival_benchmark.toFixed(2)}%</span>
            <strong>{survivalPct >= dashboard.target_survival_benchmark ? 'Above Target' : 'Below Target'}</strong>
          </div>
        </div>

        <div className="card">
          <div className="kpi-top-row">
            <div className="kpi-label">Social Return on Investment (SROI)</div>
            <span className="kpi-pill-badge">Verified Socio-Impact</span>
          </div>
          <div className="kpi-row">
            <span className="kpi-value">1 : {dashboard.sroi_ratio.toFixed(2)}</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${sroiPct}%` }} />
          </div>
          <div className="kpi-foot">
            <span>Target Benchmark: &gt; 1 : {dashboard.target_sroi_ratio.toFixed(2)}</span>
            <strong>+{sroiDiff}% Impact</strong>
          </div>
        </div>
      </div>

      <div className="mid-grid">
        <div className="card">
          <div className="section-head">
            <div>
              <h2 className="section-title">Visual Transparency Feed</h2>
              <div className="section-sub">GPS-tagged, time-stamped 4K underwater progress monitoring</div>
            </div>
            <button type="button" className="btn-outline" onClick={onOpenVisualProof}>
              View Gallery
            </button>
          </div>
          <div className="evidence-grid-3">
            {dashboard.visual_transparency_feed.slice(0, 3).map((ev) => (
              <div key={ev.id} className="evidence-card" onClick={() => onInspectEvidence(ev)} style={{ cursor: 'pointer' }}>
                <div className="evidence-thumb">
                  <img src={ev.media_url} alt={ev.milestone_title} />
                  <span className="month-pill">MONTH {ev.milestone_month}</span>
                </div>
                <div className="evidence-body">
                  <div className="evidence-title">{ev.milestone_title}</div>
                  <div className="evidence-meta">
                    <MapPin size={12} color="#169a90" />
                    <span>{ev.gps_latitude}, {ev.gps_longitude} • {ev.depth_meters}m</span>
                  </div>
                  <div className="verified-pill">
                    <CheckCircle2 size={12} />
                    <span>VERIFIED SUBSEA</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card-mint" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <h2 className="section-title">Brand Sponsorship Asset</h2>
            <div className="section-sub">Custom underwater logo frame on seabed</div>
          </div>

          <div className="plaque-box">
            <div className="plaque-stainless" style={{ padding: '16px 18px' }}>
              <span className="plaque-bolt tl" />
              <span className="plaque-bolt tr" />
              <span className="plaque-bolt bl" />
              <span className="plaque-bolt br" />
              <div className="plaque-plate-title" style={{ fontSize: 14 }}>
                {dashboard.legal_name.toUpperCase()}
              </div>
              <div className="plaque-plate-sub" style={{ fontSize: 10 }}>
                {dashboard.brand_asset_summary?.plaque_inscription_text || 'MARINE RESTORATION SPONSOR • #04'}
              </div>
            </div>
          </div>

          <div style={{ fontSize: 12, color: 'var(--navy-800)', lineHeight: 1.5, textAlign: 'center' }}>
            <strong>{dashboard.brand_asset_summary?.frame_code || 'Spider Frame #04'}</strong> • Depth: {dashboard.brand_asset_summary?.depth_meters || '6.2'}m • {dashboard.brand_asset_summary?.zone_name || 'Bangsring Zone'}
          </div>

          <button type="button" className="btn-teal" style={{ marginTop: 'auto' }} onClick={onDownloadPRKit}>
            <Download size={15} />
            <span>Download PR Media Kit</span>
          </button>
        </div>
      </div>

      <div className="card">
        <div className="section-head">
          <div>
            <h2 className="section-title">OJK-Ready Reporting: Live Marine Biodiversity Metrics</h2>
            <div className="section-sub">POJK No. 51/POJK.03/2017 &amp; {dashboard.biodiversity_standard} Biodiversity Standards</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn-outline" onClick={onDownloadMetricsCSV}>
              <FileSpreadsheet size={15} />
              <span>Export Data (.CSV)</span>
            </button>
            <button type="button" className="btn-navy" onClick={onDownloadReport}>
              <Download size={15} />
              <span>Audit PDF</span>
            </button>
          </div>
        </div>

        <table className="metrics-table">
          <thead>
            <tr>
              <th>Indicator</th>
              <th>Baseline</th>
              <th>Current Q3</th>
              <th>Target</th>
              <th>Variance</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {dashboard.biodiversity_metrics.map((m) => (
              <tr key={m.id}>
                <td><strong>{m.indicator_name}</strong></td>
                <td>{m.baseline_value}</td>
                <td><strong>{m.current_value}</strong></td>
                <td>{m.target_value}</td>
                <td style={{ color: '#13968c', fontWeight: 700 }}>{m.variance_percentage}</td>
                <td>
                  <span className="badge-pill">{m.status.toUpperCase()}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

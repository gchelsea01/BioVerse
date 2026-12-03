import { useState } from 'react';
import { CheckCircle2, Download, Wrench } from 'lucide-react';
import type { BrandAssetsPortal } from '../types';

interface Props {
  brandAssets: BrandAssetsPortal;
  canWrite: boolean;
  onDownloadPRKit: () => void;
  onCreateServiceRequest: (frameId: string, requestType: string, scheduledDate: string) => Promise<void>;
}

const PR_GALLERY_ITEMS = [
  {
    tag: '4K RAW JPG',
    title: 'Plaque Subsea 4K Photos',
    sub: 'Macro & diver wide-angle shots',
    cta: 'Download JPG Pack',
    navy: false,
    img: 'https://images.unsplash.com/photo-1546026423-cc4642628d2b?auto=format&fit=crop&w=700&q=80',
  },
  {
    tag: 'LINKEDIN / IG',
    title: 'Social Media Impact Cards',
    sub: 'Pre-designed ESG KPI story & post',
    cta: 'Download PNG Pack',
    navy: false,
    img: 'https://images.unsplash.com/photo-1582967788606-a171c1080cb0?auto=format&fit=crop&w=700&q=80',
  },
  {
    tag: 'PR TEMPLATE',
    title: 'CSR Media Release Draft',
    sub: 'Bilingual press release with metrics',
    cta: 'Download Media Kit',
    navy: false,
    img: 'https://images.unsplash.com/photo-1583212292454-1fe6229603b7?auto=format&fit=crop&w=700&q=80',
  },
  {
    tag: 'LEGAL DEED',
    title: 'Official Marine Deed (Akta)',
    sub: 'Signed Pokmaswas & BioVerse deed',
    cta: 'Download Certified PDF',
    navy: true,
    img: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=700&q=80',
  },
];

export function BrandAssetsPage({ brandAssets, canWrite, onDownloadPRKit, onCreateServiceRequest }: Props) {
  const [frameId, setFrameId] = useState(brandAssets.frames[0]?.id || '');
  const [reqType, setReqType] = useState('diver_cleaning');
  const [schedDate, setSchedDate] = useState('2026-12-05');
  const [busy, setBusy] = useState(false);

  const primaryFrame = brandAssets.frames[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!frameId) return;
    setBusy(true);
    try {
      await onCreateServiceRequest(frameId, reqType, schedDate);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="mid-grid">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="section-head" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="section-title">Underwater Plaque Visual Placement (Subsea Laser Plaque Visualizer)</h2>
              <div className="section-sub">Live preview of marine-grade 316L stainless steel inscription at 6.2m depth</div>
            </div>
            <button type="button" className="btn-navy" onClick={onDownloadPRKit}>
              <Download size={14} /> Download Full PR Kit (ZIP)
            </button>
          </div>

          <div className="plaque-box" style={{ minHeight: 235 }}>
            <div className="plaque-stainless">
              <span className="plaque-bolt tl" />
              <span className="plaque-bolt tr" />
              <span className="plaque-bolt bl" />
              <span className="plaque-bolt br" />
              <div className="plaque-plate-eyebrow">BIOVERSE MARINE SANCTUARY • {primaryFrame?.zone_name?.toUpperCase() || 'TELUK BANGSRING'}</div>
              <div className="plaque-plate-title">{brandAssets.legal_name.toUpperCase()}</div>
              <div className="plaque-plate-sub">{brandAssets.plaque_inscription_text}</div>
              <div className="plaque-plate-meta">
                Laser-Engraved 316L Marine Stainless Steel • Deployed at {primaryFrame?.depth_meters || 6.2}m Depth
              </div>
            </div>
          </div>
        </div>

        <form className="card-mint" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <h2 className="section-title">Plaque Specifications</h2>
            <div className="section-sub">Physical durability &amp; scheduled diver maintenance</div>
          </div>

          <div className="card" style={{ padding: '4px 14px', boxShadow: 'none' }}>
            <div className="spec-row">
              <span style={{ color: 'var(--slate-500)' }}>Material Grade</span>
              <strong>Marine Stainless 316L</strong>
            </div>
            <div className="spec-row">
              <span style={{ color: 'var(--slate-500)' }}>Dimensions</span>
              <strong>40 cm × 20 cm (4mm)</strong>
            </div>
            <div className="spec-row">
              <span style={{ color: 'var(--slate-500)' }}>Subsea Location</span>
              <strong>{primaryFrame?.zone_name || 'Bangsring Zone B'} ({primaryFrame?.depth_meters || 6.2}m)</strong>
            </div>
            <div className="spec-row">
              <span style={{ color: 'var(--slate-500)' }}>Frame Code</span>
              <strong>#{primaryFrame?.frame_code || 'SLM-04A'}</strong>
            </div>
          </div>

          <div className="form-grid" style={{ gap: 8 }}>
            <div className="field">
              <label htmlFor="frame-select">Target Frame</label>
              <select id="frame-select" value={frameId} onChange={(e) => setFrameId(e.target.value)} disabled={!canWrite}>
                {brandAssets.frames.map((f) => (
                  <option key={f.id} value={f.id}>{f.frame_code} — {f.zone_name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="req-type">Service Type</label>
              <select id="req-type" value={reqType} onChange={(e) => setReqType(e.target.value)} disabled={!canWrite}>
                <option value="diver_cleaning">Diver Biofouling Cleaning</option>
                <option value="plaque_maintenance">Plaque Polish</option>
                <option value="photo_documentation">4K Photo Pass</option>
                <option value="inspection">Telemetry Inspection</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="sched-date">Preferred Date</label>
            <input id="sched-date" type="date" value={schedDate} onChange={(e) => setSchedDate(e.target.value)} disabled={!canWrite} />
          </div>
          <button type="submit" className="btn-navy" style={{ marginTop: 'auto' }} disabled={!canWrite || busy || !frameId}>
            <Wrench size={14} />
            <span>{busy ? 'Submitting...' : canWrite ? 'Request Scheduled Diver Cleaning' : 'Read-Only Access'}</span>
          </button>
        </form>
      </div>

      <div className="card">
        <div className="section-head">
          <div>
            <h2 className="section-title">Downloadable Public Relations &amp; CSR Media Kit</h2>
            <div className="section-sub">Verified high-resolution promotional photography, social impact cards, and legal marine deeds</div>
          </div>
        </div>
        <div className="evidence-grid-4">
          {PR_GALLERY_ITEMS.map((item) => (
            <div key={item.title} className="evidence-card">
              <div className="evidence-thumb">
                <img src={item.img} alt={item.title} />
                <span className="month-pill">{item.tag}</span>
              </div>
              <div className="evidence-body">
                <div className="evidence-title">{item.title}</div>
                <div className="evidence-meta">{item.sub}</div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--teal-600)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                  <CheckCircle2 size={12} /> Verified for Public ESG Disclosure
                </div>
                <button
                  type="button"
                  className={item.navy ? 'btn-navy' : 'btn-teal'}
                  style={{ marginTop: 10, width: '100%' }}
                  onClick={onDownloadPRKit}
                >
                  {item.cta}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2 className="section-title" style={{ marginBottom: 12 }}>Diver Service &amp; Plaque Cleaning Log</h2>
        <table className="metrics-table">
          <thead>
            <tr>
              <th>Frame</th>
              <th>Service Type</th>
              <th>Scheduled Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {brandAssets.service_requests.map((sr) => (
              <tr key={sr.id}>
                <td><strong>{sr.frame_code || sr.spider_frame_id.slice(0, 8)}</strong></td>
                <td>{sr.request_type.replace(/_/g, ' ')}</td>
                <td>{sr.scheduled_date || 'Immediate'}</td>
                <td><span className="badge-pill">{sr.status.toUpperCase()}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

import { useState } from 'react';
import { Camera, Database, ShieldCheck } from 'lucide-react';
import type { MediaEvidence, SpiderFrame, VisualProof } from '../types';

interface Props {
  visualProof: VisualProof;
  selectedMonth: number;
  onChangeMonth: (month: number) => void;
  onRequestPhotoPass: (frameId: string) => void;
  onInspectEvidence: (ev: MediaEvidence) => void;
  onViewAuditLog: () => void;
}

export function VisualProofPage({
  visualProof,
  selectedMonth,
  onChangeMonth,
  onRequestPhotoPass,
  onInspectEvidence,
  onViewAuditLog,
}: Props) {
  const [selectedFrame, setSelectedFrame] = useState<SpiderFrame | null>(visualProof.frames[0] || null);
  const tel = visualProof.oceanographic_telemetry;
  const filteredEvidence = selectedMonth === 0
    ? visualProof.photographic_evidence
    : visualProof.photographic_evidence.filter((e) => e.milestone_month === selectedMonth);

  return (
    <>
      <div className="mid-grid">
        <div className="card">
          <div className="section-head">
            <div>
              <h2 className="section-title">Subsea Deployment Map</h2>
              <div className="section-sub">
                GPS Coordinates: {selectedFrame?.latitude || '-8.1234'}, {selectedFrame?.longitude || '114.4321'}
              </div>
            </div>
            <span className="badge-pill">{visualProof.active_frames_count} ACTIVE FRAMES</span>
          </div>

          <div className="map-canvas">
            {visualProof.frames.map((frame, i) => (
              <button
                key={frame.id}
                type="button"
                className="map-pin"
                style={{ left: `${36 + i * 24}%`, top: `${42 + i * 16}%` }}
                onClick={() => setSelectedFrame(frame)}
              >
                <span className="map-dot" />
                <span>{frame.frame_code} ({frame.fragments_planted}/{frame.max_capacity_fragments})</span>
              </button>
            ))}
            <div className="map-legend">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="map-dot" />
                <span>Monitoring Station Alpha</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="map-dot" style={{ background: '#5eead4' }} />
                <span>Active Restoration Zones</span>
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h2 className="section-title" style={{ marginBottom: 14 }}>Oceanographic Telemetry</h2>
          <div className="telemetry-row">
            <span style={{ color: 'var(--slate-500)' }}>Water Temp</span>
            <strong>{tel ? `${tel.water_temperature_celsius} °C (${tel.temperature_status})` : '27.4 °C (Normal)'}</strong>
          </div>
          <div className="telemetry-row">
            <span style={{ color: 'var(--slate-500)' }}>Salinity</span>
            <strong>{tel ? `${tel.salinity_psu} PSU` : '34.2 PSU'}</strong>
          </div>
          <div className="telemetry-row">
            <span style={{ color: 'var(--slate-500)' }}>Visibility</span>
            <strong>{tel ? `${tel.visibility_meters} Meters` : '12.5 Meters'}</strong>
          </div>
          <div className="telemetry-row">
            <span style={{ color: 'var(--slate-500)' }}>Camera Station</span>
            <strong>{tel?.camera_station_code || 'Akaso Brave 4K #02'}</strong>
          </div>

          <button
            type="button"
            className="btn-outline"
            style={{ marginTop: 'auto', justifyContent: 'center', padding: '11px 14px' }}
            onClick={() => onRequestPhotoPass(selectedFrame?.id || visualProof.frames[0]?.id || '')}
          >
            <Camera size={15} />
            <span>Request Diver Ad-Hoc Photo Pass</span>
          </button>
        </div>
      </div>

      <div className="card">
        <div className="section-head">
          <div>
            <h2 className="section-title">Verified Underwater Photographic Evidence</h2>
            <div className="section-sub">Immutable visual record of ecosystem progress</div>
          </div>
          <div className="segment-tabs" role="tablist" aria-label="Milestone filter">
            {[
              { label: 'All Months', val: 0 },
              { label: 'Month 1', val: 1 },
              { label: 'Month 3', val: 3 },
              { label: 'Month 6', val: 6 },
            ].map((tab) => (
              <button
                key={tab.val}
                type="button"
                className={`segment-btn ${selectedMonth === tab.val ? 'active' : ''}`}
                onClick={() => onChangeMonth(tab.val)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="evidence-grid-4">
          {filteredEvidence.map((ev) => (
            <div key={ev.id} className="evidence-card">
              <div className="evidence-thumb">
                <img src={ev.media_url} alt={ev.milestone_title} />
                <span className="month-pill teal">
                  {ev.milestone_month === 0 ? 'DAY 0' : `MONTH ${ev.milestone_month}`}
                </span>
              </div>
              <div className="evidence-body">
                <div className="evidence-title">{ev.milestone_title}</div>
                <div className="evidence-meta">{ev.subtitle_metrics}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 6 }}>
                  <span style={{ fontSize: 10.5, fontWeight: 800, color: '#0e7c74' }}>
                    {ev.is_verified_healthy ? 'VERIFIED HEALTHY' : 'UNDER REVIEW'}
                  </span>
                  <button
                    type="button"
                    className="btn-outline"
                    style={{ padding: '4px 9px', fontSize: 11 }}
                    onClick={() => onInspectEvidence(ev)}
                  >
                    DETAILS &gt;
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div
          className="card-dark"
          style={{ marginTop: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(255,255,255,0.1)', display: 'grid', placeItems: 'center' }}>
              <Database size={18} color="#5eead4" />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>Metadata Transparency (EXIF + SHA-256)</div>
              <div style={{ fontSize: 11.5, color: '#9cd6dc', letterSpacing: '0.03em' }}>
                HASH VERIFIED: {visualProof.metadata_transparency.hash_verified} • LAST AUDIT: {visualProof.metadata_transparency.last_audit_label}
              </div>
            </div>
          </div>
          <button type="button" className="btn-outline" onClick={onViewAuditLog}>
            <ShieldCheck size={14} />
            <span>VIEW FULL AUDIT LOG</span>
          </button>
        </div>
      </div>
    </>
  );
}

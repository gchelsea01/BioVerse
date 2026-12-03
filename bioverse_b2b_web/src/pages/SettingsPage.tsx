import { useState } from 'react';
import { Info, Save, Shield, UserPlus } from 'lucide-react';
import type { CompanyMember, CompanySettings, SettingsResponse } from '../types';

interface Props {
  settingsRes: SettingsResponse;
  members: CompanyMember[];
  onSaveSettings: (patch: Partial<CompanySettings>) => Promise<void>;
  onInviteMember: (fullName: string, email: string, role: string, permission: string) => Promise<void>;
}

export function SettingsPage({ settingsRes, members, onSaveSettings, onInviteMember }: Props) {
  const [form, setForm] = useState<CompanySettings>(settingsRes.settings);
  const [saving, setSaving] = useState(false);

  const [invName, setInvName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invRole, setInvRole] = useState('external_auditor');
  const [invPerm, setInvPerm] = useState('view_only');
  const [inviting, setInviting] = useState(false);

  const canWrite = settingsRes.permission === 'admin' || settingsRes.permission === 'sign_off' || settingsRes.permission === 'edit';
  const isAdmin = settingsRes.permission === 'admin';
  const plaqueLength = (form.default_plaque_inscription_text || '').length;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({
        legal_name: form.legal_name,
        idx_ojk_ticker: form.idx_ojk_ticker,
        mandatory_framework: form.mandatory_framework,
        biodiversity_standard: form.biodiversity_standard,
        reporting_frequency: form.reporting_frequency,
        export_format: form.export_format,
        annual_fragment_target: form.annual_fragment_target,
        default_plaque_inscription_text: form.default_plaque_inscription_text,
        external_auditor_direct_access: form.external_auditor_direct_access,
        public_transparency_feed_enabled: form.public_transparency_feed_enabled,
        send_monthly_cleaning_cert: form.send_monthly_cleaning_cert,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    try {
      await onInviteMember(invName, invEmail, invRole, invPerm);
      setInvName('');
      setInvEmail('');
    } finally {
      setInviting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className="settings-grid-2">
          <div className="card">
            <div className="section-head">
              <div>
                <h2 className="section-title">Corporate Organization Profile</h2>
                <div className="section-sub">Company legal entity and OJK sustainability identification</div>
              </div>
              <span className="badge-pill">
                <Shield size={12} /> {settingsRes.my_role.replace(/_/g, ' ').toUpperCase()}
              </span>
            </div>

            <div className="form-grid">
              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="legal-name">Company Legal Name</label>
                <input id="legal-name" value={form.legal_name} onChange={(e) => setForm({ ...form, legal_name: e.target.value })} disabled={!canWrite} />
              </div>
              <div className="field">
                <label htmlFor="ojk-ticker">OJK Issuer Code (Ticker)</label>
                <input id="ojk-ticker" value={form.idx_ojk_ticker} onChange={(e) => setForm({ ...form, idx_ojk_ticker: e.target.value })} disabled={!canWrite} />
              </div>
              <div className="field">
                <label htmlFor="target-frag">Annual Fragment Target</label>
                <input
                  id="target-frag"
                  type="number"
                  value={form.annual_fragment_target}
                  onChange={(e) => setForm({ ...form, annual_fragment_target: Number(e.target.value) })}
                  disabled={!canWrite}
                />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="section-head">
              <div>
                <h2 className="section-title">ESG Reporting &amp; Regulatory Framework</h2>
                <div className="section-sub">Assurance standards, audit frequency, and telemetry exports</div>
              </div>
            </div>

            <div className="form-grid">
              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="framework">Mandatory ESG Compliance Framework</label>
                <select id="framework" value={form.mandatory_framework} onChange={(e) => setForm({ ...form, mandatory_framework: e.target.value })} disabled={!canWrite}>
                  <option value="POJK_51_2017">POJK No. 51/POJK.03/2017 (OJK Indonesia)</option>
                  <option value="TNFD_V1">TNFD Biodiversity Disclosure</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="bio-std">Biodiversity Standard</label>
                <select id="bio-std" value={form.biodiversity_standard} onChange={(e) => setForm({ ...form, biodiversity_standard: e.target.value })} disabled={!canWrite}>
                  <option value="GRI_304">GRI 304: Biodiversity</option>
                  <option value="GRI_101">GRI 101: Biodiversity 2024</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="rep-freq">Audit Frequency</label>
                <select id="rep-freq" value={form.reporting_frequency} onChange={(e) => setForm({ ...form, reporting_frequency: e.target.value })} disabled={!canWrite}>
                  <option value="quarterly">Quarterly (Q1-Q3 + Full Year)</option>
                  <option value="monthly">Monthly</option>
                  <option value="annual">Annual</option>
                </select>
              </div>
            </div>

            <div className="toggle-banner">
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--navy-900)' }}>External Auditor Direct Access</div>
                <div style={{ fontSize: 11, color: 'var(--navy-800)' }}>Allow verified assurance auditor to inspect raw GPS logs</div>
              </div>
              <button
                type="button"
                className={form.external_auditor_direct_access ? 'btn-navy' : 'btn-outline'}
                disabled={!canWrite}
                onClick={() => setForm({ ...form, external_auditor_direct_access: !form.external_auditor_direct_access })}
              >
                {form.external_auditor_direct_access ? '✓ Active' : 'Disabled'}
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="section-head">
            <div>
              <h2 className="section-title">Subsea Plaque &amp; Brand Inscription Settings</h2>
              <div className="section-sub">Manage laser engraving text and community visibility permissions</div>
            </div>
            <button type="submit" className="btn-navy" disabled={!canWrite || saving}>
              <Save size={14} />
              <span>{saving ? 'Saving...' : canWrite ? 'Save Changes' : 'View-Only Permission'}</span>
            </button>
          </div>

          <div className="field" style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="plaque-text">Subsea Laser Inscription Text (Max 45 Chars)</label>
              <span style={{ fontSize: 11, fontWeight: 700, color: plaqueLength > 45 ? '#b91c1c' : 'var(--slate-500)' }}>
                {plaqueLength} / 45
              </span>
            </div>
            <input
              id="plaque-text"
              maxLength={45}
              value={form.default_plaque_inscription_text}
              onChange={(e) => setForm({ ...form, default_plaque_inscription_text: e.target.value })}
              disabled={!canWrite}
            />
          </div>

          <div className="form-grid">
            <label className="check-row-card">
              <input
                type="checkbox"
                checked={form.public_transparency_feed_enabled}
                onChange={(e) => setForm({ ...form, public_transparency_feed_enabled: e.target.checked })}
                disabled={!canWrite}
              />
              <span>Public Transparency Feed (Visible on BioVerse B2C Community)</span>
            </label>
            <label className="check-row-card">
              <input
                type="checkbox"
                checked={form.send_monthly_cleaning_cert}
                onChange={(e) => setForm({ ...form, send_monthly_cleaning_cert: e.target.checked })}
                disabled={!canWrite}
              />
              <span>Send Monthly Diver Biofouling Cleaning Photo Certificate to PIC</span>
            </label>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: 'var(--navy-800)', marginTop: 12 }}>
            <Info size={14} /> Changes to laser inscription take 7–14 business days for diver fabrication.
          </div>
        </div>
      </form>

      <div className="card">
        <div className="section-head">
          <div>
            <h2 className="section-title">ESG Team &amp; External Auditor Access (RBAC)</h2>
            <div className="section-sub">Multi-tenant access control for ESG managers, finance, and read-only auditors (PwC / EY)</div>
          </div>
        </div>

        <table className="metrics-table" style={{ marginBottom: 18 }}>
          <thead>
            <tr>
              <th>Team Member</th>
              <th>Role</th>
              <th>Permissions</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="partner-avatar" style={{ width: 30, height: 30, fontSize: 10 }}>
                      {m.full_name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
                    </div>
                    <div>
                      <strong>{m.full_name}</strong>
                      <div style={{ fontSize: 11, color: 'var(--slate-500)' }}>{m.invited_email}</div>
                    </div>
                  </div>
                </td>
                <td style={{ textTransform: 'capitalize' }}>{m.role.replace(/_/g, ' ')}</td>
                <td><span className="badge-pill">{m.permission.toUpperCase()}</span></td>
              </tr>
            ))}
          </tbody>
        </table>

        {isAdmin && (
          <form onSubmit={handleInvite} className="form-grid" style={{ paddingTop: 14, borderTop: '1px solid var(--slate-200)' }}>
            <div className="field">
              <label htmlFor="inv-name">Member / Auditor Name</label>
              <input id="inv-name" value={invName} onChange={(e) => setInvName(e.target.value)} placeholder="e.g. Auditor PwC" required />
            </div>
            <div className="field">
              <label htmlFor="inv-email">Work Email</label>
              <input id="inv-email" type="email" value={invEmail} onChange={(e) => setInvEmail(e.target.value)} placeholder="auditor@pwc.com" required />
            </div>
            <div className="field">
              <label htmlFor="inv-role">Role</label>
              <select id="inv-role" value={invRole} onChange={(e) => setInvRole(e.target.value)}>
                <option value="external_auditor">External Auditor</option>
                <option value="esg_manager">ESG Manager</option>
                <option value="finance">Finance</option>
                <option value="corporate_admin">Corporate Admin</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="inv-perm">Permission</label>
              <select id="inv-perm" value={invPerm} onChange={(e) => setInvPerm(e.target.value)}>
                <option value="view_only">view_only (Auditor Read-Only)</option>
                <option value="edit">edit</option>
                <option value="sign_off">sign_off</option>
                <option value="admin">admin</option>
              </select>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <button type="submit" className="btn-teal" style={{ width: '100%' }} disabled={inviting}>
                <UserPlus size={14} />
                <span>{inviting ? 'Inviting...' : '+ Invite New ESG Officer / External Auditor'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Check, Info, X } from 'lucide-react';
import type {
  CorporateOfficer,
  CorporateSettingsState,
} from '../types/b2b';

interface SettingsPageProps {
  settings: CorporateSettingsState;
  officers: CorporateOfficer[];
  onChangeSettings: (next: CorporateSettingsState) => void;
  onAddOfficer: (officer: CorporateOfficer) => void;
  onNotify: (msg: string) => void;
}

export function SettingsPage({
  settings,
  officers,
  onChangeSettings,
  onAddOfficer,
  onNotify,
}: SettingsPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] =
    useState<CorporateOfficer['role']>('CSR Analyst');

  function updateField<K extends keyof CorporateSettingsState>(
    key: K,
    value: CorporateSettingsState[K]
  ) {
    onChangeSettings({ ...settings, [key]: value });
  }

  function handleLogoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateField('logoDataUrl', String(reader.result));
      onNotify(`Uploaded company logo: ${file.name}`);
    };
    reader.readAsDataURL(file);
  }

  function handleInviteSubmit(e: FormEvent) {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) return;
    const initials = inviteName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('');
    const permission: CorporateOfficer['permission'] =
      inviteRole === 'Corporate Admin'
        ? 'Full Sign-Off'
        : inviteRole === 'CSR Analyst'
          ? 'Draft & View'
          : 'Read-Only';

    onAddOfficer({
      id: `off-${Date.now()}`,
      initials: initials || 'ES',
      name: inviteName.trim(),
      email: inviteEmail.trim(),
      role: inviteRole,
      permission,
    });
    setInviteName('');
    setInviteEmail('');
    setInviteOpen(false);
    onNotify(`Invitation sent to ${inviteName.trim()} (${inviteRole})`);
  }

  const companyInitials = settings.shortName
    .split(' ')
    .filter((w) => w.toUpperCase() !== 'PT')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'SM';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-[#DCECE9] bg-white p-6 shadow-xs">
          <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
            Corporate Organization Profile
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#5C838C]">
            Company legal entity and OJK sustainability identification
          </p>

          <div className="mt-5 flex items-center gap-4">
            {settings.logoDataUrl ? (
              <img
                src={settings.logoDataUrl}
                alt="Company Logo"
                className="h-12 w-12 rounded-xl border border-[#CBE8E3] bg-white object-contain p-1.5"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#02364A] text-sm font-bold text-white">
                {companyInitials}
              </div>
            )}
            <div>
              <p className="text-[12.5px] font-bold text-[#02364A]">
                Company Vector Logo (Subsea Plaque &amp; PDF)
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".svg,.png,.jpg,.jpeg"
                onChange={handleLogoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-1.5 cursor-pointer rounded-lg border border-[#96D5CE] bg-[#E3F7F3] px-3 py-1 text-[11.5px] font-bold text-[#024D60] transition hover:bg-[#D2F0EA]"
              >
                Upload SVG Logo
              </button>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-[10.5px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
                Company Legal Name
              </label>
              <input
                type="text"
                value={settings.legalName}
                onChange={(e) => {
                  const val = e.target.value;
                  onChangeSettings({
                    ...settings,
                    legalName: val,
                    shortName: val.replace(/\s+Tbk$/i, ''),
                  });
                }}
                className="w-full rounded-xl border border-[#CBE8E3] bg-[#F4FAF9] px-3.5 py-2.5 text-[13.5px] font-medium text-[#02364A] outline-none focus:border-[#2CACAD] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[10.5px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
                  OJK Issuer Code (Ticker)
                </label>
                <input
                  type="text"
                  value={settings.ojkTicker}
                  onChange={(e) => updateField('ojkTicker', e.target.value)}
                  className="w-full rounded-xl border border-[#CBE8E3] bg-[#F4FAF9] px-3.5 py-2.5 text-[13.5px] font-medium text-[#02364A] outline-none focus:border-[#2CACAD] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[10.5px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
                  Corporate ESG PIC
                </label>
                <input
                  type="text"
                  value={settings.esgPic}
                  onChange={(e) => updateField('esgPic', e.target.value)}
                  className="w-full rounded-xl border border-[#CBE8E3] bg-[#F4FAF9] px-3.5 py-2.5 text-[13.5px] font-medium text-[#02364A] outline-none focus:border-[#2CACAD] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[10.5px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
                  Work Email Address
                </label>
                <input
                  type="email"
                  value={settings.workEmail}
                  onChange={(e) => updateField('workEmail', e.target.value)}
                  className="w-full rounded-xl border border-[#CBE8E3] bg-[#F4FAF9] px-3.5 py-2.5 text-[13.5px] font-medium text-[#02364A] outline-none focus:border-[#2CACAD] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[10.5px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
                  Contact Telephone
                </label>
                <input
                  type="text"
                  value={settings.contactPhone}
                  onChange={(e) => updateField('contactPhone', e.target.value)}
                  className="w-full rounded-xl border border-[#CBE8E3] bg-[#F4FAF9] px-3.5 py-2.5 text-[13.5px] font-medium text-[#02364A] outline-none focus:border-[#2CACAD] focus:bg-white"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#DCECE9] bg-white p-6 shadow-xs">
          <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
            ESG Reporting &amp; Regulatory Framework
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#5C838C]">
            Assurance standards, audit frequency, and telemetry exports
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-[10.5px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
                Mandatory ESG Compliance Framework
              </label>
              <select
                value={settings.complianceFramework}
                onChange={(e) =>
                  updateField('complianceFramework', e.target.value)
                }
                className="w-full rounded-xl border border-[#CBE8E3] bg-[#EAF6F4] px-3.5 py-2.5 text-[13.5px] font-medium text-[#02364A] outline-none focus:border-[#2CACAD]"
              >
                <option>POJK No. 51/POJK.03/2017 (OJK Indonesia)</option>
                <option>POJK No. 51 + ISSB IFRS S1/S2 Alignment</option>
                <option>ASEAN Taxonomy for Sustainable Finance</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[10.5px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
                International Biodiversity Standard
              </label>
              <select
                value={settings.biodiversityStandard}
                onChange={(e) =>
                  updateField('biodiversityStandard', e.target.value)
                }
                className="w-full rounded-xl border border-[#CBE8E3] bg-[#EAF6F4] px-3.5 py-2.5 text-[13.5px] font-medium text-[#02364A] outline-none focus:border-[#2CACAD]"
              >
                <option>GRI 304: Biodiversity 2016 (Marine Transects)</option>
                <option>GRI 101: Biodiversity 2024 (Updated)</option>
                <option>TNFD LEAP Marine Assessment</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[10.5px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
                  Audit Reporting Frequency
                </label>
                <select
                  value={settings.reportingFrequency}
                  onChange={(e) =>
                    updateField('reportingFrequency', e.target.value)
                  }
                  className="w-full rounded-xl border border-[#CBE8E3] bg-[#EAF6F4] px-3.5 py-2.5 text-[13px] font-medium text-[#02364A] outline-none focus:border-[#2CACAD]"
                >
                  <option>Quarterly (Q1, Q2, Q3 + Full Year Summary)</option>
                  <option>Semi-Annual (H1 &amp; H2)</option>
                  <option>Annual Sustainability Filing</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[10.5px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
                  Data Telemetry Export Format
                </label>
                <select
                  value={settings.exportFormat}
                  onChange={(e) => updateField('exportFormat', e.target.value)}
                  className="w-full rounded-xl border border-[#CBE8E3] bg-[#EAF6F4] px-3.5 py-2.5 text-[13px] font-medium text-[#02364A] outline-none focus:border-[#2CACAD]"
                >
                  <option>Audit-Ready PDF + CSV Raw Data</option>
                  <option>Full ZIP (PDF + CSV + 4K EXIF)</option>
                  <option>XBRL / JSON API Feed</option>
                </select>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#96D5CE] bg-[#E3F7F3] px-4 py-3.5">
              <div>
                <p className="text-[13.5px] font-bold text-[#02364A]">
                  External Auditor Direct Access
                </p>
                <p className="text-[11.5px] text-[#35636E]">
                  Allow verified independent assurance auditor to inspect raw
                  GPS logs
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateField(
                    'auditorDirectAccess',
                    !settings.auditorDirectAccess
                  )
                }
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-bold transition ${
                  settings.auditorDirectAccess
                    ? 'bg-[#02364A] text-white'
                    : 'border border-[#96D5CE] bg-white text-[#5C838C]'
                }`}
              >
                {settings.auditorDirectAccess && <Check className="h-3.5 w-3.5" />}
                {settings.auditorDirectAccess ? 'Active' : 'Disabled'}
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#DCECE9] bg-white p-6 shadow-xs">
          <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
            Subsea Plaque &amp; Brand Inscription Settings
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#5C838C]">
            Manage laser engraving text and community visibility permissions
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-[10.5px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
                  Subsea Laser Inscription Text (Max 45 Chars)
                </label>
                <span className="text-[11px] font-semibold text-[#5C838C]">
                  {settings.laserInscription.length}/45
                </span>
              </div>
              <input
                type="text"
                maxLength={45}
                value={settings.laserInscription}
                onChange={(e) =>
                  updateField('laserInscription', e.target.value)
                }
                className="w-full rounded-xl border border-[#CBE8E3] bg-[#F4FAF9] px-3.5 py-2.5 text-[13px] font-semibold text-[#02364A] outline-none focus:border-[#2CACAD] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[10.5px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
                  Target Restoration Reef Zone
                </label>
                <input
                  type="text"
                  value={settings.targetReefZone}
                  onChange={(e) =>
                    updateField('targetReefZone', e.target.value)
                  }
                  className="w-full rounded-xl border border-[#CBE8E3] bg-[#F4FAF9] px-3.5 py-2.5 text-[13px] font-medium text-[#02364A] outline-none focus:border-[#2CACAD] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[10.5px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
                  Assigned Spider Frame ID
                </label>
                <input
                  type="text"
                  value={settings.assignedSpiderFrame}
                  onChange={(e) =>
                    updateField('assignedSpiderFrame', e.target.value)
                  }
                  className="w-full rounded-xl border border-[#CBE8E3] bg-[#F4FAF9] px-3.5 py-2.5 text-[13px] font-medium text-[#02364A] outline-none focus:border-[#2CACAD] focus:bg-white"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#DCECE9] bg-[#EAF6F4] px-4 py-3.5">
              <input
                type="checkbox"
                checked={settings.publicTransparencyFeed}
                onChange={(e) =>
                  updateField('publicTransparencyFeed', e.target.checked)
                }
                className="h-4.5 w-4.5 rounded accent-[#2CACAD]"
              />
              <span className="text-[13px] font-bold text-[#02364A]">
                Public Transparency Feed (Visible on BioVerse B2C Community)
              </span>
            </label>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#DCECE9] bg-[#EAF6F4] px-4 py-3.5">
              <input
                type="checkbox"
                checked={settings.monthlyBiofoulingCert}
                onChange={(e) =>
                  updateField('monthlyBiofoulingCert', e.target.checked)
                }
                className="h-4.5 w-4.5 rounded accent-[#2CACAD]"
              />
              <span className="text-[13px] font-bold text-[#02364A]">
                Send Monthly Diver Biofouling Cleaning Photo Certificate to PIC
              </span>
            </label>

            <p className="flex items-center gap-2 pt-1 text-[11.5px] text-[#5C838C]">
              <Info className="h-4 w-4 shrink-0 text-[#5C838C]" />
              Changes to laser inscription take 7–14 business days for diver
              fabrication.
            </p>
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-2xl border border-[#DCECE9] bg-white p-6 shadow-xs">
          <div>
            <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
              Authorized ESG Officers &amp; Sign-Off Team
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#5C838C]">
              Manage users with corporate authority to sign sustainability
              filings
            </p>

            <div className="mt-5 overflow-x-auto rounded-xl border border-[#DCECE9]">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#E3F7F3] text-[10.5px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
                    <th className="px-4 py-3">Team Member</th>
                    <th className="px-3 py-3">Role</th>
                    <th className="px-4 py-3 text-right">Permissions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7F2F0] text-[13px]">
                  {officers.map((officer) => (
                    <tr key={officer.id} className="hover:bg-[#F7FCFB]">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                              officer.role === 'CSR Analyst'
                                ? 'bg-[#2CACAD]'
                                : 'bg-[#02364A]'
                            }`}
                          >
                            {officer.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-[#02364A]">
                              {officer.name}
                            </p>
                            <p className="truncate text-[11.5px] text-[#5C838C]">
                              {officer.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 font-medium text-[#35636E]">
                        {officer.role}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span className="inline-block rounded-lg border border-[#96D5CE] bg-[#E3F7F3] px-3 py-1 text-[11px] font-bold text-[#024D60]">
                          {officer.permission}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="mt-5 w-full cursor-pointer rounded-xl bg-[#2CACAD] px-4 py-3 text-[13px] font-bold text-white shadow-xs transition hover:bg-[#239495]"
          >
            + Invite New ESG Officer / External Auditor
          </button>
        </section>
      </div>

      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#02364A]/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl border border-[#DCECE9] bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-heading text-base font-bold text-[#02364A]">
                Invite ESG Officer / External Auditor
              </h3>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-lg p-1 text-[#5C838C] hover:bg-[#EAF8F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleInviteSubmit} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-[11px] font-bold tracking-wide text-[#024D60] uppercase">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Dr. Rina Kusuma"
                  className="w-full rounded-xl border border-[#CBE8E3] bg-[#F7FCFB] px-3.5 py-2.5 text-sm text-[#02364A] outline-none focus:border-[#2CACAD]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold tracking-wide text-[#024D60] uppercase">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="rina@auditor-firm.co.id"
                  className="w-full rounded-xl border border-[#CBE8E3] bg-[#F7FCFB] px-3.5 py-2.5 text-sm text-[#02364A] outline-none focus:border-[#2CACAD]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold tracking-wide text-[#024D60] uppercase">
                  Corporate Role
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) =>
                    setInviteRole(e.target.value as CorporateOfficer['role'])
                  }
                  className="w-full rounded-xl border border-[#CBE8E3] bg-[#F7FCFB] px-3.5 py-2.5 text-sm text-[#02364A] outline-none focus:border-[#2CACAD]"
                >
                  <option value="Corporate Admin">
                    Corporate Admin (Full Sign-Off)
                  </option>
                  <option value="CSR Analyst">CSR Analyst (Draft &amp; View)</option>
                  <option value="External Auditor">
                    External Auditor (Read-Only)
                  </option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="rounded-xl border border-[#DCECE9] px-4 py-2 text-xs font-semibold text-[#024D60] hover:bg-[#F4FAF9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#02364A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#024D60]"
                >
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import type { AdminApiClient } from '../api/client';
import { ApiProblem, friendlyMessage } from '../api/problem';
import {
  CATEGORIES,
  labelOf,
  type AdoptedUnit,
  type MediaEvidenceInput,
  type Project,
  type ProjectCategory,
  type UnitKind,
} from '../api/types';
import { EmptyState, ErrorState, Field, ImageUploadField, LoadingState, Spinner, SubmitButton, formatDate, useToast } from '../components';
import { validateEvidenceForm, type EvidenceFormValues, type FieldErrors } from '../validation';
import { statusLabel } from './ProjectsPage';

// Same default titles the backend uses for scheduled milestones, so reports read consistently in the app.
export const MILESTONE_TITLES: Record<ProjectCategory, Record<1 | 3 | 6, string>> = {
  coral: {
    1: 'Bulan 1: Penempelan & Adaptasi Substrat',
    3: 'Bulan 3: Pertumbuhan Cabang & Kalsifikasi',
    6: 'Bulan 6: Koloni Mandiri & Ekosistem Mikro',
  },
  mangrove: {
    1: 'Bulan 1: Penanaman Bibit Mangrove',
    3: 'Bulan 3: Perkembangan Akar Tunjang',
    6: 'Bulan 6: Pemantapan Sabuk Hijau Pesisir',
  },
  tree: {
    1: 'Bulan 1: Penanaman Pohon di Lereng',
    3: 'Bulan 3: Penguatan Batang & Perakaran',
    6: 'Bulan 6: Pembentukan Kanopi & Konservasi Air',
  },
};

function nowLocal(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

type UnitsState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; units: AdoptedUnit[] }
  | { kind: 'unavailable' }
  | { kind: 'error'; error: unknown };

export function FieldEvidencePage({ client }: { client: AdminApiClient }) {
  const toast = useToast();
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [projectsError, setProjectsError] = useState<unknown>(null);
  const [units, setUnits] = useState<UnitsState>({ kind: 'idle' });
  const [manual, setManual] = useState(false);
  const [manualKind, setManualKind] = useState<UnitKind>('coral_fragment');
  const [values, setValues] = useState<EvidenceFormValues>({
    project_id: '',
    unit_id: '',
    milestone_month: '1',
    milestone_title: MILESTONE_TITLES.coral[1],
    notes: '',
    media_url: '',
    captured_at: nowLocal(),
    latitude: '',
    longitude: '',
    depth_meters: '',
  });
  const [titleTouched, setTitleTouched] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const savingRef = useRef(false);

  const loadProjects = useCallback(async () => {
    setProjectsError(null);
    try {
      setProjects(await client.listAdminProjects());
    } catch (err) {
      setProjectsError(err);
    }
  }, [client]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const project = projects?.find((p) => p.id === values.project_id);
  const category = (project?.category || 'coral') as ProjectCategory;

  const loadUnits = useCallback(
    async (projectId: string) => {
      if (!projectId) {
        setUnits({ kind: 'idle' });
        return;
      }
      setUnits({ kind: 'loading' });
      try {
        const list = await client.listProjectUnits(projectId);
        setUnits({ kind: 'ready', units: list });
      } catch (err) {
        // A missing route answers 404/405 with a plain-text body; "unknown project" is a problem+json 404.
        if (err instanceof ApiProblem && (err.status === 405 || (err.status === 404 && !err.body))) {
          setUnits({ kind: 'unavailable' });
          setManual(true);
        } else {
          setUnits({ kind: 'error', error: err });
        }
      }
    },
    [client],
  );

  const set = (k: keyof EvidenceFormValues, v: string) => {
    setValues((p) => ({ ...p, [k]: v }));
    setErrors((p) => {
      if (!p[k]) return p;
      const rest = { ...p };
      delete rest[k];
      return rest;
    });
  };

  const chooseProject = (id: string) => {
    const p = projects?.find((x) => x.id === id);
    const cat = (p?.category || 'coral') as ProjectCategory;
    setValues((prev) => ({
      ...prev,
      project_id: id,
      unit_id: '',
      milestone_title: titleTouched ? prev.milestone_title : MILESTONE_TITLES[cat][Number(prev.milestone_month) as 1 | 3 | 6],
    }));
    setManual(false);
    setManualKind(cat === 'coral' ? 'coral_fragment' : 'donation');
    void loadUnits(id);
  };

  const chooseMonth = (m: '1' | '3' | '6') => {
    setValues((prev) => ({
      ...prev,
      milestone_month: m,
      milestone_title: titleTouched ? prev.milestone_title : MILESTONE_TITLES[category][Number(m) as 1 | 3 | 6],
    }));
  };

  const selectedUnit = units.kind === 'ready' ? units.units.find((u) => u.id === values.unit_id) : undefined;
  const monthAlreadyDone = selectedUnit?.completedMonths.includes(Number(values.milestone_month));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRef.current) return;
    setFormError('');
    const found = validateEvidenceForm(values);
    setErrors(found);
    if (Object.keys(found).length) {
      setFormError('Fix the highlighted fields before saving.');
      return;
    }
    const unitKind: UnitKind = selectedUnit && !manual ? selectedUnit.kind : manualKind;
    const input: MediaEvidenceInput = {
      project_id: values.project_id,
      ...(unitKind === 'donation' ? { donation_id: values.unit_id.trim() } : { coral_fragment_id: values.unit_id.trim() }),
      milestone_month: Number(values.milestone_month) as 1 | 3 | 6,
      milestone_title: values.milestone_title.trim(),
      media_url: values.media_url,
      captured_at: new Date(values.captured_at).toISOString(),
    };
    if (values.notes.trim()) input.notes = values.notes.trim();
    if (values.latitude.trim() && values.longitude.trim()) {
      input.latitude = Number(values.latitude);
      input.longitude = Number(values.longitude);
    }
    if (values.depth_meters.trim()) input.depth_meters = Number(values.depth_meters);

    savingRef.current = true;
    setSaving(true);
    try {
      await client.recordMedia(input);
      toast.success(`Month ${input.milestone_month} growth report saved. Donors see it on the unit's timeline.`);
      setValues((p) => ({ ...p, notes: '', media_url: '', captured_at: nowLocal() }));
      setErrors({});
      if (units.kind === 'ready') void loadUnits(values.project_id);
    } catch (err) {
      if (err instanceof ApiProblem) setErrors(err.fieldErrors);
      let msg = friendlyMessage(err);
      if (err instanceof ApiProblem && err.status === 422) {
        msg = `${err.detail} Check that the unit belongs to this project and has been paid for.`;
      }
      setFormError(msg);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  if (projectsError != null) return <ErrorState error={projectsError} onRetry={() => void loadProjects()} />;
  if (!projects) return <LoadingState label="Loading projects…" />;
  if (projects.length === 0) return <EmptyState title="No projects yet">Create a project before adding field evidence.</EmptyState>;

  return (
    <form className="adm-form-layout" onSubmit={submit} noValidate>
      <div className="adm-stack">
        {formError && (
          <div className="banner-error" role="alert">
            {formError}
          </div>
        )}
        <div className="card">
          <h3 className="adm-h3">1. Project and unit</h3>
          <Field label="Project" htmlFor="ev-project_id" error={errors.project_id}>
            <select id="ev-project_id" value={values.project_id} onChange={(e) => chooseProject(e.target.value)} disabled={saving}>
              <option value="">Choose a project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} — {labelOf(CATEGORIES, p.category)}, {statusLabel(p.status).toLowerCase()}
                </option>
              ))}
            </select>
          </Field>

          {values.project_id && (
            <div className="adm-stack">
              {units.kind === 'loading' && (
                <div className="adm-hint">
                  <Spinner /> Loading adopted units…
                </div>
              )}
              {units.kind === 'error' && <ErrorState error={units.error} onRetry={() => void loadUnits(values.project_id)} />}
              {units.kind === 'unavailable' && (
                <div className="adm-note">Unit list not available yet. Paste the unit ID instead (ask the tech team or check the database).</div>
              )}
              {units.kind === 'ready' && units.units.length === 0 && (
                <div className="adm-note">No paid adoptions in this project yet. Growth reports are added after donors adopt units.</div>
              )}
              {units.kind === 'ready' && units.units.length > 0 && !manual && (
                <div className="adm-unit-list" role="radiogroup" aria-label="Adopted units">
                  {units.units.map((u) => (
                    <label key={u.id} className={`adm-unit ${values.unit_id === u.id ? 'selected' : ''}`}>
                      <input type="radio" name="unit" checked={values.unit_id === u.id} onChange={() => set('unit_id', u.id)} disabled={saving} />
                      <div className="adm-grow">
                        <div className="adm-strong">{u.label}</div>
                        <div className="adm-small adm-muted">
                          {[
                            u.owner,
                            u.quantity > 1 ? `${u.quantity} units` : '',
                            u.ecosystem,
                            u.status,
                            u.plantedAt ? `planted ${formatDate(u.plantedAt)}` : 'not planted yet',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      </div>
                      <div className="adm-months">
                        {[1, 3, 6].map((m) => (
                          <span key={m} className={u.completedMonths.includes(m) ? 'done' : ''} title={u.completedMonths.includes(m) ? `Month ${m} report added` : `Month ${m} missing`}>
                            M{m}
                          </span>
                        ))}
                      </div>
                    </label>
                  ))}
                </div>
              )}
              {(manual || units.kind === 'unavailable') && (
                <div className="adm-grid-2">
                  <Field label="Unit type" htmlFor="ev-unit_kind">
                    <select id="ev-unit_kind" value={manualKind} onChange={(e) => setManualKind(e.target.value as UnitKind)} disabled={saving}>
                      <option value="coral_fragment">Coral fragment</option>
                      <option value="donation">Mangrove or tree donation</option>
                    </select>
                  </Field>
                  <Field
                    label="Unit ID"
                    htmlFor="ev-unit_id"
                    error={errors.unit_id}
                    hint={manualKind === 'coral_fragment' ? 'The coral fragment ID.' : 'The donation ID of the adoption.'}
                  >
                    <input id="ev-unit_id" value={values.unit_id} onChange={(e) => set('unit_id', e.target.value.trim())} disabled={saving} placeholder="0193297a-…" />
                  </Field>
                </div>
              )}
              {!manual && errors.unit_id && <div className="adm-error">{errors.unit_id}</div>}
              {units.kind === 'ready' && (
                <button type="button" className="adm-link-btn" onClick={() => setManual((m) => !m)}>
                  {manual ? 'Pick from the list instead' : 'Enter a unit ID instead'}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="adm-h3">2. Growth report</h3>
          <Field label="Milestone" htmlFor="ev-month-1" error={errors.milestone_month}>
            <div className="segment-tabs" role="radiogroup" aria-label="Milestone month">
              {(['1', '3', '6'] as const).map((m) => (
                <button
                  key={m}
                  id={`ev-month-${m}`}
                  type="button"
                  role="radio"
                  aria-checked={values.milestone_month === m}
                  className={`segment-btn ${values.milestone_month === m ? 'active' : ''}`}
                  onClick={() => chooseMonth(m)}
                  disabled={saving}
                >
                  Month {m}
                </button>
              ))}
            </div>
          </Field>
          {monthAlreadyDone && (
            <div className="adm-note adm-note-warn">This unit already has a month {values.milestone_month} report. Saving adds a second one.</div>
          )}
          <Field label="Title" htmlFor="ev-milestone_title" error={errors.milestone_title} hint="Shown above the photo in the app. Up to 100 characters.">
            <input
              id="ev-milestone_title"
              value={values.milestone_title}
              maxLength={110}
              onChange={(e) => {
                setTitleTouched(true);
                set('milestone_title', e.target.value);
              }}
              disabled={saving}
            />
          </Field>
          <Field
            label="Notes"
            htmlFor="ev-notes"
            error={errors.notes}
            optional
            hint={`Shown under the photo. Start with the growth in cm (e.g. "4.2 cm, new branches") — the app reads the first number as growth. ${values.notes.trim().length}/150`}
          >
            <textarea id="ev-notes" rows={2} value={values.notes} onChange={(e) => set('notes', e.target.value)} disabled={saving} />
          </Field>
          <ImageUploadField
            id="ev-media_url"
            label="Field photo"
            client={client}
            purpose="field_evidence"
            value={values.media_url}
            onChange={(url) => set('media_url', url)}
            onBusyChange={setUploading}
            error={errors.media_url}
          />
          <Field label="Photo taken" htmlFor="ev-captured_at" error={errors.captured_at}>
            <input id="ev-captured_at" type="datetime-local" value={values.captured_at} onChange={(e) => set('captured_at', e.target.value)} disabled={saving} />
          </Field>
          <div className="adm-grid-3">
            <Field label="Latitude" htmlFor="ev-latitude" error={errors.latitude} optional>
              <input id="ev-latitude" inputMode="decimal" value={values.latitude} onChange={(e) => set('latitude', e.target.value)} disabled={saving} />
            </Field>
            <Field label="Longitude" htmlFor="ev-longitude" error={errors.longitude} optional>
              <input id="ev-longitude" inputMode="decimal" value={values.longitude} onChange={(e) => set('longitude', e.target.value)} disabled={saving} />
            </Field>
            <Field label="Depth (m)" htmlFor="ev-depth_meters" error={errors.depth_meters} optional>
              <input id="ev-depth_meters" inputMode="decimal" value={values.depth_meters} onChange={(e) => set('depth_meters', e.target.value)} disabled={saving} />
            </Field>
          </div>
          <div className="adm-actions">
            <SubmitButton busy={saving} busyText="Saving…" disabled={uploading}>
              Save growth report
            </SubmitButton>
          </div>
        </div>
      </div>
      <aside className="adm-aside">
        <div className="card-mint">
          <h3 className="adm-h3">What donors see</h3>
          <ul className="adm-explain">
            <li>Donors who adopted a unit get a growth report at month 1, 3 and 6 after planting.</li>
            <li>Each report shows your photo, the title, the notes and the date the photo was taken.</li>
            <li>Until a report is added, the app shows that month as scheduled.</li>
            <li>GPS and depth are kept as proof and shown to company sponsors in the B2B portal.</li>
          </ul>
          {project && (
            <div className="adm-small adm-mt">
              Selected: <strong>{project.title}</strong> ({project.location_name})
            </div>
          )}
        </div>
      </aside>
    </form>
  );
}

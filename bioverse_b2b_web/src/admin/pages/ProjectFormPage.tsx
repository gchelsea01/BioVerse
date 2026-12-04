import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { AdminApiClient } from '../api/client';
import { ApiProblem, friendlyMessage } from '../api/problem';
import {
  CATEGORIES,
  CURRENCIES,
  HEALTH_STATUSES,
  PROJECT_STATUSES,
  labelOf,
  type CreateProjectInput,
  type HealthStatus,
  type Project,
  type ProjectCategory,
  type ProjectStatus,
  type SpiderFrame,
  type UpdateProjectInput,
  type Zone,
} from '../api/types';
import {
  EmptyState,
  ErrorState,
  Field,
  ImageUploadField,
  LoadingState,
  StatusBadge,
  SubmitButton,
  formatDate,
  formatMoney,
  useToast,
} from '../components';
import { canAccess, canEditProjects, type AdminRole } from '../roles';
import type { Navigate } from '../router';
import { isUrgentByRule, validateProjectForm, type FieldErrors, type ProjectFormValues } from '../validation';
import { statusLabel, statusTone } from './ProjectsPage';

const UNIT_DEFAULTS: Record<ProjectCategory, string> = { coral: 'fragment', mangrove: 'seedling', tree: 'tree' };
const ZONE_FOR_CATEGORY: Record<ProjectCategory, string> = {
  coral: 'marine_coral',
  mangrove: 'mangrove',
  tree: 'terrestrial',
};

function emptyValues(): ProjectFormValues {
  return {
    zone_id: '',
    title: '',
    description: '',
    objectives: '',
    category: 'coral',
    species_or_type_name: '',
    image_url: '',
    unit_name: 'fragment',
    currency_code: 'IDR',
    price_per_unit_money: '',
    price_per_unit_points: '0',
    target_units: '',
    target_amount: '',
    replant_reserve_pct: '30',
    donation_start_date: new Date().toISOString().slice(0, 10),
    donation_end_date: '',
    estimated_planting_date: '',
    status: 'open_for_donation',
    physical_health_status: 'healthy',
  };
}

function fromProject(p: Project): ProjectFormValues {
  return {
    ...emptyValues(),
    title: p.title,
    description: p.description,
    objectives: p.objectives,
    category: p.category,
    species_or_type_name: p.species_or_type_name,
    image_url: p.image_url,
    currency_code: p.currency_code,
    price_per_unit_money: p.currency_code === 'IDR' ? String(Math.round(Number(p.price_per_unit_money))) : p.price_per_unit_money,
    price_per_unit_points: String(p.price_per_unit_points ?? 0),
    target_units: String(p.target_units),
    target_amount: p.target_amount,
    donation_start_date: p.donation_start_date,
    donation_end_date: p.donation_end_date,
    estimated_planting_date: p.estimated_planting_date,
    status: p.status,
    physical_health_status: p.physical_health_status || 'healthy',
  };
}

function autoTarget(price: string, units: string, currency: string): string {
  const p = Number(price);
  const u = Number(units);
  if (!price.trim() || !units.trim() || Number.isNaN(p) || Number.isNaN(u)) return '';
  const total = p * u;
  return currency === 'IDR' ? String(Math.round(total)) : total.toFixed(2);
}

export function ProjectFormPage({
  client,
  role,
  navigate,
  projectId,
}: {
  client: AdminApiClient;
  role: AdminRole;
  navigate: Navigate;
  projectId?: string;
}) {
  const toast = useToast();
  const mode: 'create' | 'edit' = projectId ? 'edit' : 'create';
  const readOnly = !canEditProjects(role);
  const [values, setValues] = useState<ProjectFormValues>(emptyValues);
  const [project, setProject] = useState<Project | null>(null);
  const [zones, setZones] = useState<Zone[] | null>(null);
  const [frames, setFrames] = useState<SpiderFrame[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [autoAmount, setAutoAmount] = useState(true);
  const savingRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      if (mode === 'edit' && projectId) {
        const p = await client.getProject(projectId);
        setProject(p);
        setValues(fromProject(p));
      } else {
        setZones(await client.listZones());
      }
    } catch (err) {
      setLoadError(err);
    } finally {
      setLoading(false);
    }
  }, [client, mode, projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  // Coral adoptions are placed on spider frames in the zone: warn when there's no space.
  useEffect(() => {
    setFrames(null);
    if (mode !== 'create' || values.category !== 'coral' || !values.zone_id) return;
    let cancelled = false;
    client
      .listFrames(values.zone_id)
      .then((f) => !cancelled && setFrames(f))
      .catch(() => !cancelled && setFrames(null));
    return () => {
      cancelled = true;
    };
  }, [client, mode, values.category, values.zone_id]);

  const set = <K extends keyof ProjectFormValues>(key: K, value: ProjectFormValues[K]) => {
    setValues((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'category' && prev.unit_name === UNIT_DEFAULTS[prev.category as ProjectCategory]) {
        next.unit_name = UNIT_DEFAULTS[value as ProjectCategory] || prev.unit_name;
      }
      if (mode === 'create' && autoAmount && (key === 'price_per_unit_money' || key === 'target_units' || key === 'currency_code')) {
        next.target_amount = autoTarget(next.price_per_unit_money, next.target_units, next.currency_code);
      }
      return next;
    });
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const rest = { ...prev };
      delete rest[key];
      return rest;
    });
  };

  const selectedZone = zones?.find((z) => z.id === values.zone_id);
  const zoneMismatch =
    selectedZone && selectedZone.ecosystem_type !== ZONE_FOR_CATEGORY[values.category as ProjectCategory];
  const freeSlots = frames?.filter((f) => f.is_active).reduce((sum, f) => sum + Math.max(0, f.max_capacity_fragments - f.fragments_planted), 0);

  const urgentNow = useMemo(
    () =>
      isUrgentByRule(
        values.donation_end_date,
        project?.funded_units_count ?? 0,
        Number(values.target_units) || 0,
      ),
    [values.donation_end_date, values.target_units, project],
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRef.current || readOnly) return;
    setFormError('');
    const found = validateProjectForm(values, mode);
    setErrors(found);
    if (Object.keys(found).length) {
      setFormError(`Fix the ${Object.keys(found).length === 1 ? 'highlighted field' : `${Object.keys(found).length} highlighted fields`} before saving.`);
      const first = document.getElementById(`pf-${Object.keys(found)[0]}`);
      first?.focus?.();
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      if (mode === 'create') {
        const input: CreateProjectInput = {
          zone_id: values.zone_id,
          title: values.title.trim(),
          description: values.description.trim(),
          objectives: values.objectives.trim(),
          category: values.category as ProjectCategory,
          species_or_type_name: values.species_or_type_name.trim(),
          image_url: values.image_url,
          unit_name: values.unit_name.trim(),
          currency_code: values.currency_code,
          price_per_unit_money: values.price_per_unit_money.trim(),
          price_per_unit_points: Number(values.price_per_unit_points),
          target_units: Number(values.target_units),
          target_amount: values.target_amount.trim() || '0',
          replant_reserve_pct: values.replant_reserve_pct.trim() || '30',
          donation_start_date: values.donation_start_date || undefined,
          donation_end_date: values.donation_end_date || undefined,
          estimated_planting_date: values.estimated_planting_date || undefined,
        };
        const created = await client.createProject(input);
        // The backend always creates projects as open for donation; apply another status right after.
        if (values.status !== 'open_for_donation' && created?.id) {
          try {
            await client.updateProject(created.id, {
              title: input.title,
              description: input.description,
              objectives: input.objectives,
              status: values.status as ProjectStatus,
              physical_health_status: 'healthy',
              price_per_unit_money: input.price_per_unit_money,
              price_per_unit_points: input.price_per_unit_points,
            });
          } catch (err) {
            toast.error(
              `The project was created but its status couldn't be set to "${statusLabel(values.status)}": ${friendlyMessage(err)} It is open for donation now. Edit it to change the status.`,
            );
            navigate(`/admin/projects/${created.id}`);
            return;
          }
        }
        toast.success(`Project "${input.title}" created.`);
        navigate('/admin/projects');
      } else if (projectId) {
        const input: UpdateProjectInput = {
          title: values.title.trim(),
          description: values.description.trim(),
          objectives: values.objectives.trim(),
          status: values.status as ProjectStatus,
          physical_health_status: values.physical_health_status as HealthStatus,
          price_per_unit_money: values.price_per_unit_money.trim(),
          price_per_unit_points: Number(values.price_per_unit_points),
          image_url: values.image_url,
        };
        const saved = await client.updateProject(projectId, input);
        if (project && values.image_url !== project.image_url && saved && saved.image_url !== values.image_url) {
          // Only an older API (before image updates were supported) ignores image_url.
          toast.error("Saved, but the image didn't change. Update the API to the latest version and try again.");
        } else {
          toast.success('Changes saved.');
        }
        navigate('/admin/projects');
      }
    } catch (err) {
      if (err instanceof ApiProblem && Object.keys(err.fieldErrors).length) {
        setErrors(err.fieldErrors);
      }
      setFormError(friendlyMessage(err));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const back = (
    <button type="button" className="adm-link-btn" onClick={() => navigate('/admin/projects')}>
      <ArrowLeft size={14} /> Back to projects
    </button>
  );

  if (loading) return <LoadingState label="Loading…" />;
  if (loadError != null) {
    return (
      <div className="adm-stack">
        {back}
        <ErrorState error={loadError} onRetry={() => void load()} />
      </div>
    );
  }
  if (mode === 'create' && zones && zones.length === 0) {
    return (
      <div className="adm-stack">
        {back}
        <EmptyState title="Add a zone first">
          Every project belongs to a zone (the restoration site). Its name is the location donors see.{' '}
          {canAccess(role, 'zones') && (
            <button type="button" className="adm-link-btn" onClick={() => navigate('/admin/zones')}>
              Go to zones
            </button>
          )}
        </EmptyState>
      </div>
    );
  }

  const disabled = readOnly || saving;
  const err = (k: keyof ProjectFormValues) => errors[k];
  const priceLabel = values.price_per_unit_money ? formatMoney(values.price_per_unit_money, values.currency_code) : '—';

  return (
    <form className="adm-stack" onSubmit={submit} noValidate>
      {back}
      <div className="adm-form-layout">
        <div className="adm-stack">
          <div className="card">
            <h2 className="section-title">
              {readOnly ? project?.title : mode === 'create' ? 'New donation project' : 'Edit project'}
            </h2>
            {readOnly && <p className="adm-muted">Your role can view projects but not change them.</p>}
            {mode === 'edit' && !readOnly && (
              <p className="adm-muted">
                You can change the text, status, health and price. Location, ecosystem, units, targets and dates are fixed
                once the project exists.
              </p>
            )}
            {formError && (
              <div className="banner-error adm-mb" role="alert">
                {formError}
              </div>
            )}

            <h3 className="adm-h3">Basics</h3>
            <Field label="Title" htmlFor="pf-title" error={err('title')} hint="Shown as the project name in the app. Up to 150 characters.">
              <input id="pf-title" value={values.title} disabled={disabled} maxLength={160} onChange={(e) => set('title', e.target.value)} />
            </Field>
            <div className="adm-grid-2">
              <Field label="Ecosystem" htmlFor="pf-category" error={err('category')}>
                <select id="pf-category" value={values.category} disabled={disabled || mode === 'edit'} onChange={(e) => set('category', e.target.value)}>
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Species or planting type" htmlFor="pf-species_or_type_name" error={err('species_or_type_name')} hint="For example Acropora or Rhizophora.">
                <input
                  id="pf-species_or_type_name"
                  value={values.species_or_type_name}
                  disabled={disabled || mode === 'edit'}
                  onChange={(e) => set('species_or_type_name', e.target.value)}
                />
              </Field>
            </div>
            <Field label="Description" htmlFor="pf-description" error={err('description')} hint="The story donors read on the project page.">
              <textarea id="pf-description" rows={5} value={values.description} disabled={disabled} onChange={(e) => set('description', e.target.value)} />
            </Field>
            <Field label="Goals" htmlFor="pf-objectives" error={err('objectives')} optional hint="What the project will achieve, shown under the description.">
              <textarea id="pf-objectives" rows={3} value={values.objectives} disabled={disabled} onChange={(e) => set('objectives', e.target.value)} />
            </Field>
          </div>

          <div className="card">
            <h3 className="adm-h3">Location and image</h3>
            {mode === 'create' ? (
              <Field
                label="Zone"
                htmlFor="pf-zone_id"
                error={err('zone_id')}
                hint={selectedZone ? `Donors see the location as "${selectedZone.name}".` : 'The zone name is the location donors see.'}
              >
                <select id="pf-zone_id" value={values.zone_id} disabled={disabled} onChange={(e) => set('zone_id', e.target.value)}>
                  <option value="">Choose a zone</option>
                  {(zones || []).map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name} — {z.region}, {z.province}
                    </option>
                  ))}
                </select>
              </Field>
            ) : (
              <div className="adm-readonly-row">
                <span>Location</span>
                <strong>{project?.location_name || '—'}</strong>
              </div>
            )}
            {zoneMismatch && (
              <div className="adm-note adm-mb">
                This zone is set up for a different ecosystem. Check that a {values.category} project belongs here.
              </div>
            )}
            {mode === 'create' && values.category === 'coral' && values.zone_id && frames && (
              <div className={`adm-note adm-mb${freeSlots === 0 ? ' adm-note-warn' : ''}`}>
                {freeSlots === 0
                  ? 'This zone has no spider frames with free space. Coral adoptions will fail until the operations team adds a frame.'
                  : `Coral adoptions go onto spider frames in this zone: ${frames.length} frame(s), ${freeSlots} free slot(s).`}
              </div>
            )}
            {readOnly ? (
              values.image_url && <img src={values.image_url} alt="" className="adm-cover-preview" />
            ) : (
              <ImageUploadField
                id="pf-image_url"
                label="Cover image"
                client={client}
                purpose="content_asset"
                value={values.image_url}
                onChange={(url) => set('image_url', url)}
                onBusyChange={setUploading}
                error={err('image_url')}
                hint={
                  mode === 'edit'
                    ? 'Shown on the project card. Note: the current API may not save a new image on existing projects.'
                    : 'Shown on the project card and the top of the project page. Landscape photos work best.'
                }
              />
            )}
          </div>

          <div className="card">
            <h3 className="adm-h3">Units and price</h3>
            <div className="adm-grid-3">
              <Field label="Unit name" htmlFor="pf-unit_name" error={err('unit_name')} hint="What one donation buys.">
                <input id="pf-unit_name" value={values.unit_name} disabled={disabled || mode === 'edit'} onChange={(e) => set('unit_name', e.target.value)} />
              </Field>
              <Field label="Currency" htmlFor="pf-currency_code" error={err('currency_code')}>
                <select id="pf-currency_code" value={values.currency_code} disabled={disabled || mode === 'edit'} onChange={(e) => set('currency_code', e.target.value)}>
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Price per unit" htmlFor="pf-price_per_unit_money" error={err('price_per_unit_money')}>
                <input
                  id="pf-price_per_unit_money"
                  inputMode="decimal"
                  value={values.price_per_unit_money}
                  disabled={disabled}
                  onChange={(e) => set('price_per_unit_money', e.target.value)}
                />
              </Field>
            </div>
            <div className="adm-grid-3">
              <Field label="Price in points" htmlFor="pf-price_per_unit_points" error={err('price_per_unit_points')} hint="0 means points can't pay for it.">
                <input
                  id="pf-price_per_unit_points"
                  inputMode="numeric"
                  value={values.price_per_unit_points}
                  disabled={disabled}
                  onChange={(e) => set('price_per_unit_points', e.target.value)}
                />
              </Field>
              <Field label="Target units" htmlFor="pf-target_units" error={err('target_units')} hint="Drives the progress bar.">
                <input
                  id="pf-target_units"
                  inputMode="numeric"
                  value={values.target_units}
                  disabled={disabled || mode === 'edit'}
                  onChange={(e) => set('target_units', e.target.value)}
                />
              </Field>
              <Field label="Target amount" htmlFor="pf-target_amount" error={err('target_amount')}>
                <input
                  id="pf-target_amount"
                  inputMode="decimal"
                  value={values.target_amount}
                  disabled={disabled || mode === 'edit' || autoAmount}
                  onChange={(e) => set('target_amount', e.target.value)}
                />
              </Field>
            </div>
            {mode === 'create' && (
              <label className="adm-check">
                <input
                  type="checkbox"
                  checked={autoAmount}
                  disabled={disabled}
                  onChange={(e) => {
                    setAutoAmount(e.target.checked);
                    if (e.target.checked) {
                      setValues((p) => ({ ...p, target_amount: autoTarget(p.price_per_unit_money, p.target_units, p.currency_code) }));
                    }
                  }}
                />
                Target amount = price per unit × target units
              </label>
            )}
            {mode === 'create' && (
              <Field
                label="Replanting reserve (%)"
                htmlFor="pf-replant_reserve_pct"
                error={err('replant_reserve_pct')}
                hint="Share of funds kept to replace units that don't survive. Default 30."
              >
                <input
                  id="pf-replant_reserve_pct"
                  inputMode="decimal"
                  value={values.replant_reserve_pct}
                  disabled={disabled}
                  onChange={(e) => set('replant_reserve_pct', e.target.value)}
                />
              </Field>
            )}
          </div>

          <div className="card">
            <h3 className="adm-h3">Schedule and status</h3>
            <div className="adm-grid-3">
              <Field label="Donations open" htmlFor="pf-donation_start_date" error={err('donation_start_date')} optional={mode === 'create'} hint={mode === 'create' ? 'Empty means today.' : undefined}>
                <input id="pf-donation_start_date" type="date" value={values.donation_start_date} disabled={disabled || mode === 'edit'} onChange={(e) => set('donation_start_date', e.target.value)} />
              </Field>
              <Field label="Donations close" htmlFor="pf-donation_end_date" error={err('donation_end_date')} optional={mode === 'create'} hint={mode === 'create' ? 'Empty means 6 months after opening.' : undefined}>
                <input id="pf-donation_end_date" type="date" value={values.donation_end_date} disabled={disabled || mode === 'edit'} onChange={(e) => set('donation_end_date', e.target.value)} />
              </Field>
              <Field label="Planned planting" htmlFor="pf-estimated_planting_date" error={err('estimated_planting_date')} optional={mode === 'create'} hint={mode === 'create' ? 'Empty means 1 month after closing.' : undefined}>
                <input id="pf-estimated_planting_date" type="date" value={values.estimated_planting_date} disabled={disabled || mode === 'edit'} onChange={(e) => set('estimated_planting_date', e.target.value)} />
              </Field>
            </div>
            <div className="adm-grid-2">
              <Field
                label="Status"
                htmlFor="pf-status"
                error={err('status')}
                hint={values.status === 'open_for_donation' ? 'Visible in the app and accepting donations.' : 'Not listed in the app.'}
              >
                <select id="pf-status" value={values.status} disabled={disabled} onChange={(e) => set('status', e.target.value)}>
                  {PROJECT_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </Field>
              {mode === 'edit' && (
                <Field label="Site health" htmlFor="pf-physical_health_status" error={err('physical_health_status')}>
                  <select
                    id="pf-physical_health_status"
                    value={values.physical_health_status}
                    disabled={disabled}
                    onChange={(e) => set('physical_health_status', e.target.value)}
                  >
                    {HEALTH_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
            </div>
            <div className="adm-note">
              <strong>Urgent badge:</strong> there's no manual switch. The app marks a project urgent when donations close
              within 30 days or it is at least 80% funded. With these dates it {urgentNow ? 'shows' : "doesn't show"} as
              urgent today.
            </div>
          </div>

          {!readOnly && (
            <div className="adm-actions adm-sticky-actions">
              <button type="button" className="btn-outline" onClick={() => navigate('/admin/projects')} disabled={saving}>
                Cancel
              </button>
              <SubmitButton busy={saving} busyText="Saving…" disabled={uploading}>
                {mode === 'create' ? 'Create project' : 'Save changes'}
              </SubmitButton>
            </div>
          )}
        </div>

        <aside className="adm-stack adm-aside">
          <div className="card-mint">
            <h3 className="adm-h3">What donors see</h3>
            <ul className="adm-explain">
              <li>Only projects with status <em>Open for donation</em> appear in the app's project list.</li>
              <li>The card shows the cover image, title, location (zone name), ecosystem and price per {values.unit_name || 'unit'}.</li>
              <li>The progress bar is units funded out of target units.</li>
              <li>The project page shows the description, goals and donation dates.</li>
              <li>After planting, donors get growth photos at month 1, 3 and 6 (Field evidence).</li>
            </ul>
          </div>
          <div className="card adm-preview">
            <div className="adm-muted adm-small adm-mb">Card preview</div>
            <div className="adm-preview-img">
              {values.image_url ? <img src={values.image_url} alt="" /> : <span>No image yet</span>}
              {urgentNow && <span className="adm-preview-urgent">Urgent</span>}
            </div>
            <div className="adm-strong adm-mt">{values.title || 'Project title'}</div>
            <div className="adm-muted adm-small">
              {(mode === 'edit' ? project?.location_name : selectedZone?.name) || 'Location'} ·{' '}
              {labelOf(CATEGORIES, values.category)}
            </div>
            <div className="adm-small adm-mt">
              {priceLabel} per {values.unit_name || 'unit'}
            </div>
            {project && (
              <div className="adm-small adm-muted adm-mt">
                <StatusBadge tone={statusTone(project.status)}>{statusLabel(project.status)}</StatusBadge>{' '}
                {project.funded_units_count}/{project.target_units} funded · closes {formatDate(project.donation_end_date)}
              </div>
            )}
          </div>
        </aside>
      </div>
    </form>
  );
}

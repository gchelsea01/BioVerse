import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import type { AdminApiClient } from '../api/client';
import { ApiProblem, friendlyMessage } from '../api/problem';
import { ALLOCATIONS, ECOSYSTEMS, labelOf, type AllocationType, type EcosystemKind, type Zone } from '../api/types';
import { EmptyState, ErrorState, Field, LoadingState, Modal, SubmitButton, useToast } from '../components';
import { validateZoneForm, type FieldErrors, type ZoneFormValues } from '../validation';

function num(v: number | string | null | undefined): string {
  if (v === null || v === undefined || v === '') return '';
  return String(v);
}

function toValues(z?: Zone): ZoneFormValues {
  return {
    name: z?.name || '',
    region: z?.region || '',
    province: z?.province || '',
    ecosystem_type: z?.ecosystem_type || 'marine_coral',
    allocation_type: z?.allocation_type || 'b2c_pool',
    latitude: num(z?.latitude),
    longitude: num(z?.longitude),
    min_depth_meters: num(z?.min_depth_meters),
    max_depth_meters: num(z?.max_depth_meters),
  };
}

export function ZonesPage({ client }: { client: AdminApiClient }) {
  const [zones, setZones] = useState<Zone[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [editing, setEditing] = useState<Zone | 'new' | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setZones(await client.listZones());
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="card">
      <div className="section-head">
        <div>
          <h2 className="section-title">Zones</h2>
          <div className="section-sub">
            A zone is a restoration site. Every project belongs to one, and the zone name is the location donors see.
          </div>
        </div>
        <div className="adm-row">
          <button type="button" className="btn-outline" onClick={() => void load()} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" className="btn-navy" onClick={() => setEditing('new')}>
            <Plus size={15} /> New zone
          </button>
        </div>
      </div>

      {loading && !zones && <LoadingState label="Loading zones…" />}
      {error != null && <ErrorState error={error} onRetry={() => void load()} />}
      {zones && zones.length === 0 && !error && (
        <EmptyState title="No zones yet">Add the first restoration site with "New zone".</EmptyState>
      )}
      {zones && zones.length > 0 && (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Region</th>
                <th>Ecosystem</th>
                <th>For</th>
                <th>Coordinates</th>
                <th>Depth</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {zones.map((z) => (
                <tr key={z.id}>
                  <td className="adm-strong">{z.name}</td>
                  <td>
                    {z.region}, {z.province}
                  </td>
                  <td>{labelOf(ECOSYSTEMS, z.ecosystem_type)}</td>
                  <td>{labelOf(ALLOCATIONS, z.allocation_type)}</td>
                  <td className="adm-small">
                    {num(z.latitude)}, {num(z.longitude)}
                  </td>
                  <td className="adm-small">
                    {z.min_depth_meters != null || z.max_depth_meters != null
                      ? `${num(z.min_depth_meters) || '?'}–${num(z.max_depth_meters) || '?'} m`
                      : '—'}
                  </td>
                  <td>
                    <button type="button" className="btn-outline" onClick={() => setEditing(z)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <ZoneFormModal
          client={client}
          zone={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
        />
      )}
    </div>
  );
}

function ZoneFormModal({
  client,
  zone,
  onClose,
  onSaved,
}: {
  client: AdminApiClient;
  zone?: Zone;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [values, setValues] = useState<ZoneFormValues>(() => toValues(zone));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const set = (k: keyof ZoneFormValues, v: string) => {
    setValues((p) => ({ ...p, [k]: v }));
    setErrors((p) => {
      if (!p[k]) return p;
      const rest = { ...p };
      delete rest[k];
      return rest;
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRef.current) return;
    setFormError('');
    const found = validateZoneForm(values);
    setErrors(found);
    if (Object.keys(found).length) {
      setFormError('Fix the highlighted fields before saving.');
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      const input = {
        ...values,
        ecosystem_type: values.ecosystem_type as EcosystemKind,
        allocation_type: values.allocation_type as AllocationType,
      };
      if (zone) await client.updateZone(zone.id, input);
      else await client.createZone(input);
      toast.success(zone ? 'Zone updated.' : `Zone "${values.name.trim()}" created.`);
      onSaved();
    } catch (err) {
      if (err instanceof ApiProblem) setErrors(err.fieldErrors);
      setFormError(friendlyMessage(err));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Modal title={zone ? `Edit ${zone.name}` : 'New zone'} onClose={saving ? () => {} : onClose} wide>
      <form className="adm-stack" onSubmit={submit} noValidate>
        {formError && (
          <div className="banner-error" role="alert">
            {formError}
          </div>
        )}
        <Field label="Name" htmlFor="zf-name" error={errors.name} hint="Shown to donors as the project location, e.g. Pemuteran Bay.">
          <input id="zf-name" value={values.name} onChange={(e) => set('name', e.target.value)} disabled={saving} />
        </Field>
        <div className="adm-grid-2">
          <Field label="Region" htmlFor="zf-region" error={errors.region}>
            <input id="zf-region" value={values.region} onChange={(e) => set('region', e.target.value)} disabled={saving} />
          </Field>
          <Field label="Province" htmlFor="zf-province" error={errors.province}>
            <input id="zf-province" value={values.province} onChange={(e) => set('province', e.target.value)} disabled={saving} />
          </Field>
        </div>
        <div className="adm-grid-2">
          <Field label="Ecosystem" htmlFor="zf-ecosystem_type" error={errors.ecosystem_type}>
            <select id="zf-ecosystem_type" value={values.ecosystem_type} onChange={(e) => set('ecosystem_type', e.target.value)} disabled={saving}>
              {ECOSYSTEMS.map((x) => (
                <option key={x.value} value={x.value}>
                  {x.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Who it's for" htmlFor="zf-allocation_type" error={errors.allocation_type}>
            <select id="zf-allocation_type" value={values.allocation_type} onChange={(e) => set('allocation_type', e.target.value)} disabled={saving}>
              {ALLOCATIONS.map((x) => (
                <option key={x.value} value={x.value}>
                  {x.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="adm-grid-2">
          <Field label="Latitude" htmlFor="zf-latitude" error={errors.latitude} hint="Decimal degrees, e.g. -8.1395">
            <input id="zf-latitude" inputMode="decimal" value={values.latitude} onChange={(e) => set('latitude', e.target.value)} disabled={saving} />
          </Field>
          <Field label="Longitude" htmlFor="zf-longitude" error={errors.longitude} hint="Decimal degrees, e.g. 114.6683">
            <input id="zf-longitude" inputMode="decimal" value={values.longitude} onChange={(e) => set('longitude', e.target.value)} disabled={saving} />
          </Field>
        </div>
        <div className="adm-grid-2">
          <Field label="Min depth (m)" htmlFor="zf-min_depth_meters" error={errors.min_depth_meters} optional>
            <input id="zf-min_depth_meters" inputMode="decimal" value={values.min_depth_meters} onChange={(e) => set('min_depth_meters', e.target.value)} disabled={saving} />
          </Field>
          <Field label="Max depth (m)" htmlFor="zf-max_depth_meters" error={errors.max_depth_meters} optional>
            <input id="zf-max_depth_meters" inputMode="decimal" value={values.max_depth_meters} onChange={(e) => set('max_depth_meters', e.target.value)} disabled={saving} />
          </Field>
        </div>
        <div className="adm-actions">
          <button type="button" className="btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <SubmitButton busy={saving}>{zone ? 'Save changes' : 'Create zone'}</SubmitButton>
        </div>
      </form>
    </Modal>
  );
}

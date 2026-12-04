import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import type { AdminApiClient } from '../api/client';
import { ApiProblem } from '../api/problem';
import { CATEGORIES, PROJECT_STATUSES, labelOf, type Project, type ProjectStatus } from '../api/types';
import { EmptyState, ErrorState, LoadingState, StatusBadge, formatDate, formatMoney } from '../components';
import { canEditProjects, type AdminRole } from '../roles';
import type { Navigate } from '../router';

export function statusTone(status: ProjectStatus): 'green' | 'grey' | 'amber' | 'red' | 'blue' {
  switch (status) {
    case 'open_for_donation':
      return 'green';
    case 'draft':
      return 'grey';
    case 'cancelled':
      return 'red';
    case 'fully_funded':
    case 'planting':
      return 'amber';
    default:
      return 'blue';
  }
}

export function statusLabel(status: string): string {
  if (status === 'draft') return 'Draft';
  return labelOf(PROJECT_STATUSES, status);
}

export function ProjectsPage({ client, role, navigate }: { client: AdminApiClient; role: AdminRole; navigate: Navigate }) {
  const canEdit = canEditProjects(role);
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [publicOnly, setPublicOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      try {
        setProjects(await client.listAdminProjects());
        setPublicOnly(false);
      } catch (err) {
        // Older APIs only let super_admin/operations read the admin list; fall back to what donors see.
        if (err instanceof ApiProblem && err.status === 403 && !canEdit) {
          setProjects(await client.listPublicProjects());
          setPublicOnly(true);
        } else {
          throw err;
        }
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [client, canEdit]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (projects || []).filter(
      (p) =>
        (!status || p.status === status) &&
        (!category || p.category === category) &&
        (!q ||
          p.title.toLowerCase().includes(q) ||
          (p.location_name || '').toLowerCase().includes(q) ||
          (p.species_or_type_name || '').toLowerCase().includes(q)),
    );
  }, [projects, status, category, query]);

  return (
    <div className="card">
      <div className="section-head">
        <div>
          <h2 className="section-title">Donation projects</h2>
          <div className="section-sub">
            {canEdit
              ? 'Every project in every status. Only projects that are open for donation show up in the app.'
              : 'Read-only view for your role.'}
          </div>
        </div>
        <div className="adm-row">
          <button type="button" className="btn-outline" onClick={() => void load()} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
          {canEdit && (
            <button type="button" className="btn-navy" onClick={() => navigate('/admin/projects/new')}>
              <Plus size={15} /> New project
            </button>
          )}
        </div>
      </div>

      {publicOnly && (
        <div className="adm-note adm-mb">
          Showing only projects open for donation (what donors see). Drafts and closed projects need the operations or
          super admin role.
        </div>
      )}

      <div className="adm-filters">
        <label className="adm-inline-field">
          <span>Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            {PROJECT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {statusLabel(s.value)}
              </option>
            ))}
          </select>
        </label>
        <label className="adm-inline-field">
          <span>Ecosystem</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by ecosystem">
            <option value="">All ecosystems</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="adm-inline-field adm-grow">
          <span>Search</span>
          <input
            type="search"
            placeholder="Title, location or species"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>

      {loading && !projects && <LoadingState label="Loading projects…" />}
      {error != null && <ErrorState error={error} onRetry={() => void load()} />}
      {projects && !error && projects.length === 0 && (
        <EmptyState title="No projects yet">
          {canEdit ? 'Create the first project with "New project". You need a zone first.' : 'Nothing to show yet.'}
        </EmptyState>
      )}
      {projects && projects.length > 0 && filtered.length === 0 && (
        <EmptyState title="No projects match these filters" />
      )}

      {filtered.length > 0 && (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Ecosystem</th>
                <th>Location</th>
                <th>Status</th>
                <th>Price per unit</th>
                <th>Funded</th>
                <th>Donations close</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const pct = p.target_units > 0 ? Math.min(100, Math.round((p.funded_units_count / p.target_units) * 100)) : 0;
                return (
                  <tr key={p.id}>
                    <td>
                      <div className="adm-project-cell">
                        {p.image_url ? (
                          <img src={p.image_url} alt="" className="adm-thumb" />
                        ) : (
                          <div className="adm-thumb adm-thumb-empty" />
                        )}
                        <div>
                          <div className="adm-strong">{p.title}</div>
                          <div className="adm-muted adm-small">{p.species_or_type_name}</div>
                        </div>
                      </div>
                    </td>
                    <td>{labelOf(CATEGORIES, p.category)}</td>
                    <td>{p.location_name || '—'}</td>
                    <td>
                      <div className="adm-badges">
                        <StatusBadge tone={statusTone(p.status)}>{statusLabel(p.status)}</StatusBadge>
                        {p.is_urgent && <StatusBadge tone="red">Urgent</StatusBadge>}
                      </div>
                    </td>
                    <td>
                      {formatMoney(p.price_per_unit_money, p.currency_code)}
                      {p.price_per_unit_points > 0 && (
                        <div className="adm-muted adm-small">or {p.price_per_unit_points.toLocaleString()} points</div>
                      )}
                    </td>
                    <td>
                      <div className="adm-small">
                        {p.funded_units_count} / {p.target_units} ({pct}%)
                      </div>
                      <div className="adm-progress">
                        <div style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                    <td>{formatDate(p.donation_end_date)}</td>
                    <td>
                      <button type="button" className="btn-outline" onClick={() => navigate(`/admin/projects/${p.id}`)}>
                        {canEdit ? 'Edit' : 'View'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {projects && projects.length > 0 && (
        <div className="adm-muted adm-small adm-mt">
          Showing {filtered.length} of {projects.length} projects.
        </div>
      )}
    </div>
  );
}

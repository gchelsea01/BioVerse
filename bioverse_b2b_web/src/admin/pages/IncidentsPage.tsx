import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, RefreshCw } from 'lucide-react';
import type { AdminApiClient } from '../api/client';
import { friendlyMessage } from '../api/problem';
import type { IncidentHealthStatus, Project, ProjectIncident } from '../api/types';
import { EmptyState, ErrorState, Field, LoadingState, Modal, StatusBadge, SubmitButton, formatDate, useToast } from '../components';

const INCIDENT_STATUSES: { value: IncidentHealthStatus; label: string }[] = [
  { value: 'bleaching', label: 'Coral bleaching' },
  { value: 'stressed', label: 'Thermal / turbidity stress' },
  { value: 'diseased', label: 'Disease outbreak' },
  { value: 'critical', label: 'Critical structure damage' },
  { value: 'dead', label: 'Mortality recorded' },
  { value: 'recovering', label: 'Recovering' },
  { value: 'healthy', label: 'Healthy baseline' },
];

function toneForStatus(status: IncidentHealthStatus): 'green' | 'grey' | 'amber' | 'red' | 'blue' {
  switch (status) {
    case 'healthy':
      return 'green';
    case 'recovering':
      return 'blue';
    case 'stressed':
      return 'amber';
    default:
      return 'red';
  }
}

export function IncidentsPage({ client }: { client: AdminApiClient }) {
  const toast = useToast();
  const [items, setItems] = useState<ProjectIncident[] | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [incList, projList] = await Promise.all([
        client.listIncidents(),
        client.listAdminProjects().catch(() => [] as Project[]),
      ]);
      setItems(incList);
      setProjects(projList);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleResolve = async (inc: ProjectIncident) => {
    if (resolvingId) return;
    setResolvingId(inc.id);
    try {
      const updated = await client.resolveIncident(inc.id);
      setItems((prev) => (prev || []).map((x) => (x.id === inc.id ? updated : x)));
      toast.success(`Resolved "${inc.title}".`);
    } catch (err) {
      toast.error(friendlyMessage(err));
    } finally {
      setResolvingId(null);
    }
  };

  const projectName = (projectId: string) =>
    projects.find((p) => p.id === projectId)?.title || projectId.slice(0, 8);

  return (
    <div className="card">
      <div className="section-head">
        <div>
          <h2 className="section-title">Incidents</h2>
          <div className="section-sub">
            Field alerts reported by Pokmaswas divers or monitoring sensors affecting reef frames and nursery zones.
          </div>
        </div>
        <div className="adm-row">
          <button type="button" className="btn-outline" onClick={() => void load()} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" className="btn-navy" onClick={() => setModalOpen(true)}>
            <Plus size={15} /> Report incident
          </button>
        </div>
      </div>

      {loading && !items && <LoadingState label="Loading incidents…" />}
      {error != null && <ErrorState error={error} onRetry={() => void load()} />}
      {items && items.length === 0 && !error && (
        <EmptyState title="No active incidents">All monitored conservation projects are operating within healthy bounds.</EmptyState>
      )}
      {items && items.length > 0 && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Incident</th>
              <th>Project</th>
              <th>Severity</th>
              <th>Affected</th>
              <th>Occurred</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((inc) => (
              <tr key={inc.id}>
                <td>
                  <strong>{inc.title}</strong>
                  <div className="adm-muted adm-small">{inc.description}</div>
                </td>
                <td>{projectName(inc.project_id)}</td>
                <td>
                  <StatusBadge tone={toneForStatus(inc.incident_status)}>
                    {inc.incident_status.toUpperCase()}
                  </StatusBadge>
                </td>
                <td>{inc.affected_units_count} units</td>
                <td className="adm-muted adm-small">{formatDate(inc.occurred_at)}</td>
                <td>
                  {inc.resolved_at ? (
                    <StatusBadge tone="green">Resolved</StatusBadge>
                  ) : (
                    <StatusBadge tone="amber">Open</StatusBadge>
                  )}
                </td>
                <td>
                  {inc.resolved_at ? (
                    <span className="adm-muted adm-small">{formatDate(inc.resolved_at)}</span>
                  ) : (
                    <button
                      type="button"
                      className="btn-outline"
                      disabled={resolvingId === inc.id}
                      onClick={() => void handleResolve(inc)}
                    >
                      <CheckCircle2 size={14} /> {resolvingId === inc.id ? 'Resolving…' : 'Mark resolved'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {modalOpen && (
        <ReportIncidentModal
          client={client}
          projects={projects}
          onClose={() => setModalOpen(false)}
          onSaved={(created) => {
            setItems((prev) => [created, ...(prev || [])]);
            setModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

function ReportIncidentModal({
  client,
  projects,
  onClose,
  onSaved,
}: {
  client: AdminApiClient;
  projects: Project[];
  onClose: () => void;
  onSaved: (inc: ProjectIncident) => void;
}) {
  const toast = useToast();
  const [projectId, setProjectId] = useState(projects[0]?.id || '');
  const [status, setStatus] = useState<IncidentHealthStatus>('bleaching');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [affected, setAffected] = useState('0');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!projectId.trim()) {
      setFormError('Select or enter a project ID.');
      return;
    }
    if (!title.trim() || !description.trim()) {
      setFormError('Title and description are required.');
      return;
    }
    setSaving(true);
    try {
      const created = await client.reportIncident({
        project_id: projectId.trim(),
        incident_status: status,
        title: title.trim(),
        description: description.trim(),
        affected_units_count: Math.max(0, Number.parseInt(affected || '0', 10) || 0),
      });
      toast.success('Incident recorded.');
      onSaved(created);
    } catch (err) {
      setFormError(friendlyMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Report environmental incident" onClose={saving ? () => {} : onClose} wide>
      <form className="adm-stack" onSubmit={submit} noValidate>
        {formError && (
          <div className="banner-error" role="alert">
            <AlertTriangle size={14} /> {formError}
          </div>
        )}
        <div className="adm-grid-2">
          <Field label="Project" htmlFor="inc-project">
            {projects.length > 0 ? (
              <select id="inc-project" value={projectId} onChange={(e) => setProjectId(e.target.value)} disabled={saving}>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="inc-project"
                placeholder="Project UUID"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                disabled={saving}
              />
            )}
          </Field>
          <Field label="Condition" htmlFor="inc-status">
            <select
              id="inc-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as IncidentHealthStatus)}
              disabled={saving}
            >
              {INCIDENT_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="adm-grid-2">
          <Field label="Incident title" htmlFor="inc-title">
            <input
              id="inc-title"
              placeholder="e.g. Thermal anomaly at North Reef Block B"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={saving}
            />
          </Field>
          <Field label="Affected units count" htmlFor="inc-affected">
            <input
              id="inc-affected"
              type="number"
              min={0}
              value={affected}
              onChange={(e) => setAffected(e.target.value)}
              disabled={saving}
            />
          </Field>
        </div>
        <Field label="Observation notes" htmlFor="inc-desc">
          <textarea
            id="inc-desc"
            rows={3}
            placeholder="Water temperature, bleaching percentage, mitigation action..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={saving}
          />
        </Field>
        <div className="adm-row adm-end">
          <button type="button" className="btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <SubmitButton busy={saving} busyText="Submitting…">
            Submit incident
          </SubmitButton>
        </div>
      </form>
    </Modal>
  );
}

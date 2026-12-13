import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { AdminApiClient } from '../api/client';
import type { AuditLogEntry } from '../api/types';
import { EmptyState, ErrorState, Field, LoadingState, StatusBadge, formatDate } from '../components';

const PAGE_LIMIT = 50;

export function AuditLogsPage({ client }: { client: AdminApiClient }) {
  const [items, setItems] = useState<AuditLogEntry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [entityType, setEntityType] = useState('');
  const [action, setAction] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(
        await client.listAuditLogs({
          entity_type: entityType,
          action,
          limit: PAGE_LIMIT,
          offset: 0,
        }),
      );
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [client, entityType, action]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="card">
      <div className="section-head">
        <div>
          <h2 className="section-title">Audit logs</h2>
          <div className="section-sub">
            Immutable security and admin mutation trail across projects, incidents, content, and B2B compliance actions.
          </div>
        </div>
        <button type="button" className="btn-outline" onClick={() => void load()} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="adm-grid-2 adm-mb">
        <Field label="Filter by entity type" htmlFor="al-entity">
          <input
            id="al-entity"
            placeholder="e.g. project_incident, project, user"
            value={entityType}
            onChange={(e) => setEntityType(e.target.value)}
          />
        </Field>
        <Field label="Filter by action" htmlFor="al-action">
          <input
            id="al-action"
            placeholder="e.g. resolve_incident, login, update"
            value={action}
            onChange={(e) => setAction(e.target.value)}
          />
        </Field>
      </div>

      {loading && !items && <LoadingState label="Loading audit logs…" />}
      {error != null && <ErrorState error={error} onRetry={() => void load()} />}
      {items && items.length === 0 && !error && (
        <EmptyState title="No audit logs matched">Try clearing the entity or action filter.</EmptyState>
      )}
      {items && items.length > 0 && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Actor</th>
              <th>IP</th>
            </tr>
          </thead>
          <tbody>
            {items.map((log) => (
              <tr key={log.id}>
                <td className="adm-muted adm-small">{formatDate(log.created_at)}</td>
                <td>
                  <StatusBadge tone="blue">{log.action}</StatusBadge>
                </td>
                <td>
                  <strong>{log.entity_type}</strong>
                  {log.entity_id && <div className="adm-muted adm-small">{log.entity_id.slice(0, 8)}…</div>}
                </td>
                <td className="adm-muted adm-small">
                  {log.admin_id ? `Admin ${log.admin_id.slice(0, 8)}` : log.user_id ? `User ${log.user_id.slice(0, 8)}` : 'System'}
                </td>
                <td className="adm-muted adm-small">{log.ip_address || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

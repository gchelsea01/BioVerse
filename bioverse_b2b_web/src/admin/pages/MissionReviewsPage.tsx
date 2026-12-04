import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { AdminApiClient } from '../api/client';
import { ApiProblem, friendlyMessage } from '../api/problem';
import type { MissionSubmission, SubmissionStatus } from '../api/types';
import { EmptyState, ErrorState, LoadingState, StatusBadge, SubmitButton, formatDate, useToast } from '../components';

const PAGE = 30;

const TABS: { value: SubmissionStatus; label: string; reviewable: boolean }[] = [
  { value: 'needs_review', label: 'Needs review', reviewable: true },
  { value: 'pending', label: 'Pending', reviewable: true },
  { value: 'processing', label: 'Being checked', reviewable: true },
  { value: 'verified', label: 'Approved', reviewable: false },
  { value: 'rejected', label: 'Rejected', reviewable: false },
];

export function MissionReviewsPage({ client }: { client: AdminApiClient }) {
  const [tab, setTab] = useState<SubmissionStatus>('needs_review');
  const [items, setItems] = useState<MissionSubmission[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [hasMore, setHasMore] = useState(false);
  const [preview, setPreview] = useState<MissionSubmission | null>(null);

  const load = useCallback(
    async (append = false, offset = 0) => {
      setLoading(true);
      setError(null);
      try {
        const page = await client.listSubmissions(tab, PAGE, offset);
        setItems((prev) => (append ? [...(prev || []), ...page] : page));
        setHasMore(page.length === PAGE);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    },
    [client, tab],
  );

  useEffect(() => {
    setItems(null);
    void load();
  }, [load]);

  const reviewable = TABS.find((t) => t.value === tab)?.reviewable ?? false;
  const remove = (id: string) => setItems((prev) => (prev || []).filter((x) => x.id !== id));

  return (
    <div className="card">
      <div className="section-head">
        <div>
          <h2 className="section-title">Mission reviews</h2>
          <div className="section-sub">
            Photos users sent as proof for missions. Approving gives them the mission's points and XP; rejecting sends
            them your reason.
          </div>
        </div>
        <button type="button" className="btn-outline" onClick={() => void load()} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="segment-tabs adm-mb" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            className={`segment-btn ${tab === t.value ? 'active' : ''}`}
            onClick={() => setTab(t.value)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && !items && <LoadingState label="Loading submissions…" />}
      {error != null && <ErrorState error={error} onRetry={() => void load()} />}
      {items && items.length === 0 && !error && (
        <EmptyState title={reviewable ? 'Nothing waiting for review' : 'No submissions here yet'}>
          {reviewable ? 'New mission photos show up here when the automatic check is unsure.' : undefined}
        </EmptyState>
      )}
      {items && items.length > 0 && (
        <div className="adm-review-grid">
          {items.map((s) => (
            <ReviewCard
              key={s.id}
              client={client}
              item={s}
              reviewable={reviewable}
              onOpen={() => setPreview(s)}
              onDone={() => remove(s.id)}
            />
          ))}
        </div>
      )}
      {hasMore && items && (
        <div className="adm-actions adm-mt">
          <SubmitButton type="button" className="btn-outline" busy={loading} busyText="Loading…" onClick={() => void load(true, items.length)}>
            Load more
          </SubmitButton>
        </div>
      )}

      {preview && (
        <div className="modal-backdrop" onClick={() => setPreview(null)}>
          <div className="modal-card adm-modal-wide" onClick={(e) => e.stopPropagation()}>
            <img src={preview.proof_image_url} alt={`Proof for ${preview.mission_title}`} className="adm-full-photo" />
            <div className="adm-actions adm-mt">
              <button type="button" className="btn-navy" onClick={() => setPreview(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ReviewCard({
  client,
  item,
  reviewable,
  onOpen,
  onDone,
}: {
  client: AdminApiClient;
  item: MissionSubmission;
  reviewable: boolean;
  onOpen: () => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const decide = async (decision: 'approve' | 'reject') => {
    if (busy) return;
    if (decision === 'reject' && reason.trim().length < 3) {
      setError('Tell the user why, so they can try again.');
      return;
    }
    setBusy(decision);
    setError('');
    try {
      const res = await client.reviewSubmission(item.id, decision, decision === 'reject' ? reason.trim() : undefined);
      toast.success(
        decision === 'approve'
          ? `Approved. ${item.user_full_name || item.user_email} got ${res?.awarded_points ?? item.points_reward} points.`
          : `Rejected. ${item.user_full_name || item.user_email} will see your reason.`,
      );
      onDone();
    } catch (err) {
      if (err instanceof ApiProblem && err.status === 409) {
        toast.info('Someone already reviewed this submission.');
        onDone();
        return;
      }
      setError(friendlyMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="adm-review-card">
      <button type="button" className="adm-review-photo" onClick={onOpen} aria-label="Open photo">
        {item.proof_image_url ? <img src={item.proof_image_url} alt={`Proof for ${item.mission_title}`} /> : <span>No photo</span>}
      </button>
      <div className="adm-review-body">
        <div className="adm-strong">{item.mission_title}</div>
        <div className="adm-small">
          {item.user_full_name} <span className="adm-muted">· {item.user_email}</span>
        </div>
        <div className="adm-small adm-muted">
          Sent {formatDate(item.submitted_at)} · reward {item.points_reward} points, {item.xp_reward} XP
        </div>
        {item.cv_confidence_score != null && (
          <div className="adm-small adm-muted">Automatic check confidence: {Math.round(item.cv_confidence_score)}%</div>
        )}
        {!reviewable && (
          <div className="adm-mt">
            <StatusBadge tone={item.status === 'verified' ? 'green' : 'red'}>
              {item.status === 'verified' ? 'Approved' : 'Rejected'}
            </StatusBadge>
            {item.rejection_reason && <div className="adm-small adm-muted adm-mt">Reason: {item.rejection_reason}</div>}
          </div>
        )}
        {error && (
          <div className="adm-error" role="alert">
            {error}
          </div>
        )}
        {reviewable && !rejecting && (
          <div className="adm-row adm-mt">
            <SubmitButton type="button" className="btn-teal" busy={busy === 'approve'} busyText="Approving…" disabled={!!busy} onClick={() => void decide('approve')}>
              Approve
            </SubmitButton>
            <button type="button" className="btn-outline" disabled={!!busy} onClick={() => setRejecting(true)}>
              Reject
            </button>
          </div>
        )}
        {reviewable && rejecting && (
          <div className="adm-stack adm-mt">
            <label className="adm-small" htmlFor={`reason-${item.id}`}>
              Reason the user will see
            </label>
            <textarea
              id={`reason-${item.id}`}
              rows={2}
              value={reason}
              maxLength={300}
              onChange={(e) => setReason(e.target.value)}
              placeholder="For example: the photo doesn't show the cleaned beach."
              disabled={!!busy}
            />
            <div className="adm-row">
              <SubmitButton type="button" className="btn-navy adm-danger" busy={busy === 'reject'} busyText="Rejecting…" onClick={() => void decide('reject')}>
                Reject submission
              </SubmitButton>
              <button type="button" className="btn-outline" disabled={!!busy} onClick={() => setRejecting(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

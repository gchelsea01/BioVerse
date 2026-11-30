import { useState } from 'react';
import { Check, Clock, ShieldAlert, X } from 'lucide-react';
import type { AdminMissionSubmissionItem } from '../types/b2b';
import { getStoredToken, reviewAdminSubmission } from '../services/b2bApi';

interface MissionReviewPageProps {
  isLiveApi: boolean;
  onNotify: (msg: string) => void;
}

const DEMO_SUBMISSIONS: AdminMissionSubmissionItem[] = [
  {
    id: 'sub-901',
    missionId: 'mis-01',
    missionTitle: 'Bring a Reusable Tumbler Today',
    userName: 'Anastasia Eugene',
    userEmail: 'anastasia@bioverse.id',
    photoUrl:
      'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80',
    status: 'needs_review',
    submittedAt: '30 Nov 2026, 08:14 WIB',
    pointsReward: 50,
    xpReward: 25,
    cvNote: 'CV fallback guard active — awaiting manual verification',
  },
  {
    id: 'sub-902',
    missionId: 'mis-02',
    missionTitle: 'Zero Single-Use Plastic Lunch',
    userName: 'Graciella Chelsea',
    userEmail: 'chelsea@bioverse.id',
    photoUrl:
      'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80',
    status: 'needs_review',
    submittedAt: '30 Nov 2026, 07:45 WIB',
    pointsReward: 75,
    xpReward: 35,
    cvNote: 'Low lighting confidence (0.61) — flagged for admin check',
  },
  {
    id: 'sub-903',
    missionId: 'mis-03',
    missionTitle: 'Sort Recyclable Waste at Home',
    userName: 'Michelle Mercy',
    userEmail: 'michelle@bioverse.id',
    photoUrl:
      'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=900&q=80',
    status: 'verified',
    submittedAt: '29 Nov 2026, 16:20 WIB',
    pointsReward: 60,
    xpReward: 30,
    cvNote: 'Verified by Admin — +60 pts & +30 XP credited',
  },
];

type StatusFilter = 'all' | 'needs_review' | 'verified' | 'rejected';

export function MissionReviewPage({
  isLiveApi,
  onNotify,
}: MissionReviewPageProps) {
  const [submissions, setSubmissions] =
    useState<AdminMissionSubmissionItem[]>(DEMO_SUBMISSIONS);
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [rejectingItem, setRejectingItem] =
    useState<AdminMissionSubmissionItem | null>(null);
  const [rejectReason, setRejectReason] = useState(
    'Photo does not clearly show the completed eco-mission.'
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  const counts = {
    needs_review: submissions.filter((s) => s.status === 'needs_review').length,
    verified: submissions.filter((s) => s.status === 'verified').length,
    rejected: submissions.filter((s) => s.status === 'rejected').length,
  };

  const visible =
    filter === 'all'
      ? submissions
      : submissions.filter((s) => s.status === filter);

  async function handleDecision(
    item: AdminMissionSubmissionItem,
    decision: 'approve' | 'reject',
    reason?: string
  ) {
    setBusyId(item.id);
    try {
      const token = getStoredToken();
      if (isLiveApi && token) {
        await reviewAdminSubmission(token, item.id, decision, reason);
      }
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === item.id
            ? {
                ...s,
                status: decision === 'approve' ? 'verified' : 'rejected',
                rejectionReason: decision === 'reject' ? reason : null,
                cvNote:
                  decision === 'approve'
                    ? `Approved — +${s.pointsReward} pts & +${s.xpReward} XP credited`
                    : `Rejected — ${reason || 'Did not meet mission criteria'}`,
              }
            : s
        )
      );
      onNotify(
        decision === 'approve'
          ? `Approved "${item.missionTitle}" (+${item.pointsReward} pts, +${item.xpReward} XP)`
          : `Rejected "${item.missionTitle}"`
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to submit review decision'
      );
    } finally {
      setBusyId(null);
      setRejectingItem(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-[#CBE8E3] bg-[#E3F7F3] p-5 shadow-xs">
          <p className="text-[11px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
            Needs Manual Review
          </p>
          <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#02364A]">
            {counts.needs_review}
          </p>
          <p className="mt-2 text-[12px] text-[#35636E]">
            Submissions queued when CV_FALLBACK_AUTO_APPROVE=false
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs">
          <p className="text-[11px] font-bold tracking-[0.06em] text-[#35636E] uppercase">
            Approved &amp; Credited
          </p>
          <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#2CACAD]">
            {counts.verified}
          </p>
          <p className="mt-2 text-[12px] text-[#5C838C]">
            User points, pet XP, and daily streak updated automatically
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs">
          <p className="text-[11px] font-bold tracking-[0.06em] text-[#35636E] uppercase">
            Rejected Submissions
          </p>
          <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#02364A]">
            {counts.rejected}
          </p>
          <p className="mt-2 text-[12px] text-[#5C838C]">
            Flagged with clear reason sent back to B2C mobile app
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
              Eco-Mission Proof Review Queue
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#5C838C]">
              Connected to <code className="font-semibold">/v1/admin/gamification/submissions</code>{' '}
              ({isLiveApi ? 'Live API Mode' : 'Demo Preview Mode'})
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-[#DCECE9] bg-[#F4FAF9] p-1">
            {(
              [
                ['all', 'All'],
                ['needs_review', 'Needs Review'],
                ['verified', 'Verified'],
                ['rejected', 'Rejected'],
              ] as [StatusFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-[12px] font-semibold transition ${
                  filter === key
                    ? 'bg-[#02364A] text-white shadow-xs'
                    : 'text-[#35636E] hover:text-[#02364A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => {
            const isPending =
              item.status === 'needs_review' || item.status === 'pending';
            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-xl border border-[#DCECE9] bg-[#F7FCFB]"
              >
                <div className="relative aspect-[16/10] w-full bg-[#02364A]">
                  <img
                    src={item.photoUrl}
                    alt={item.missionTitle}
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${
                      item.status === 'verified'
                        ? 'bg-[#2CACAD] text-white'
                        : item.status === 'rejected'
                          ? 'bg-red-600 text-white'
                          : 'bg-[#02364A]/90 text-[#75E2E0]'
                    }`}
                  >
                    {item.status === 'verified' && <Check className="h-3 w-3" />}
                    {item.status === 'needs_review' && (
                      <Clock className="h-3 w-3" />
                    )}
                    {item.status === 'rejected' && (
                      <ShieldAlert className="h-3 w-3" />
                    )}
                    {item.status.replace('_', ' ').toUpperCase()}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="text-[14.5px] font-bold text-[#02364A]">
                      {item.missionTitle}
                    </h3>
                    <p className="mt-1 text-[12px] font-medium text-[#35636E]">
                      {item.userName} ({item.userEmail})
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5C838C]">
                      Submitted: {item.submittedAt} • +{item.pointsReward} pts / +
                      {item.xpReward} XP
                    </p>
                    <p className="mt-2.5 rounded-lg bg-white px-3 py-2 text-[11.5px] text-[#4C737C]">
                      {item.cvNote}
                    </p>
                  </div>

                  {isPending && (
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleDecision(item, 'approve')}
                        className="flex-1 cursor-pointer rounded-xl bg-[#2CACAD] px-3 py-2.5 text-[12.5px] font-bold text-white transition hover:bg-[#239495] disabled:opacity-60"
                      >
                        ✓ Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => setRejectingItem(item)}
                        className="flex-1 cursor-pointer rounded-xl border border-red-200 bg-white px-3 py-2.5 text-[12.5px] font-bold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                      >
                        ✕ Reject
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {rejectingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#02364A]/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl border border-[#DCECE9] bg-white p-6 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-heading text-base font-bold text-[#02364A]">
                Reject Submission
              </h3>
              <button
                type="button"
                onClick={() => setRejectingItem(null)}
                className="rounded-lg p-1 text-[#5C838C] hover:bg-[#EAF8F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-xs text-[#5C838C]">
              Provide a clear reason for <strong>{rejectingItem.userName}</strong>{' '}
              regarding <strong>{rejectingItem.missionTitle}</strong>:
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full rounded-xl border border-[#CBE8E3] bg-[#F7FCFB] p-3 text-sm text-[#02364A] outline-none focus:border-[#2CACAD]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectingItem(null)}
                className="rounded-xl border border-[#DCECE9] px-4 py-2 text-xs font-semibold text-[#024D60]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDecision(rejectingItem, 'reject', rejectReason.trim())
                }
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

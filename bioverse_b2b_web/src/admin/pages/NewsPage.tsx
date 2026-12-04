import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import type { AdminApiClient } from '../api/client';
import { ApiProblem, friendlyMessage } from '../api/problem';
import { CATEGORIES, labelOf, type NewsArticle, type NewsCategory } from '../api/types';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  ImageUploadField,
  LoadingState,
  Modal,
  StatusBadge,
  SubmitButton,
  formatDate,
  useToast,
} from '../components';
import { validateNewsForm, type FieldErrors, type NewsFormValues } from '../validation';

const LIST_LIMIT = 50;

export function NewsPage({ client }: { client: AdminApiClient }) {
  const toast = useToast();
  const [items, setItems] = useState<NewsArticle[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [editing, setEditing] = useState<NewsArticle | 'new' | null>(null);
  const [deleting, setDeleting] = useState<NewsArticle | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await client.listNews(LIST_LIMIT));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void load();
  }, [load]);

  const confirmDelete = async () => {
    if (!deleting || deleteBusy) return;
    setDeleteBusy(true);
    try {
      await client.deleteNews(deleting.id);
      toast.success(`Deleted "${deleting.title}".`);
      setItems((prev) => (prev || []).filter((n) => n.id !== deleting.id));
      setDeleting(null);
    } catch (err) {
      toast.error(friendlyMessage(err));
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="card">
      <div className="section-head">
        <div>
          <h2 className="section-title">News</h2>
          <div className="section-sub">Articles in the app's news feed, newest first. Featured articles are shown at the top.</div>
        </div>
        <div className="adm-row">
          <button type="button" className="btn-outline" onClick={() => void load()} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" className="btn-navy" onClick={() => setEditing('new')}>
            <Plus size={15} /> New article
          </button>
        </div>
      </div>

      {loading && !items && <LoadingState label="Loading news…" />}
      {error != null && <ErrorState error={error} onRetry={() => void load()} />}
      {items && items.length === 0 && !error && <EmptyState title="No articles yet">Write the first one with "New article".</EmptyState>}
      {items && items.length > 0 && (
        <div className="adm-news-list">
          {items.map((n) => (
            <div key={n.id} className="adm-news-item">
              {n.thumbnail_url ? <img src={n.thumbnail_url} alt="" className="adm-news-thumb" /> : <div className="adm-news-thumb adm-thumb-empty" />}
              <div className="adm-grow">
                <div className="adm-badges">
                  <StatusBadge tone="blue">{labelOf(CATEGORIES, n.category)}</StatusBadge>
                  {n.is_featured && <StatusBadge tone="green">Featured</StatusBadge>}
                  <span className="adm-muted adm-small">{formatDate(n.published_at)}</span>
                </div>
                <div className="adm-strong adm-mt">{n.title}</div>
                <div className="adm-muted adm-small adm-clamp">{n.summary}</div>
              </div>
              <div className="adm-row adm-nowrap">
                <button type="button" className="btn-outline" onClick={() => setEditing(n)}>
                  Edit
                </button>
                <button type="button" className="btn-outline adm-danger-outline" onClick={() => setDeleting(n)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {items && items.length >= LIST_LIMIT && (
        <div className="adm-muted adm-small adm-mt">Showing the latest {LIST_LIMIT} articles.</div>
      )}

      {editing && (
        <NewsFormModal
          client={client}
          article={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete this article?"
          body={
            <p>
              "{deleting.title}" will disappear from the app's news feed. This can't be undone.
            </p>
          }
          confirmLabel="Delete article"
          busy={deleteBusy}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

function NewsFormModal({
  client,
  article,
  onClose,
  onSaved,
}: {
  client: AdminApiClient;
  article?: NewsArticle;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [values, setValues] = useState<NewsFormValues>(() => ({
    title: article?.title || '',
    category: article?.category || 'coral',
    summary: article?.summary || '',
    content: article?.content || '',
    thumbnail_url: article?.thumbnail_url || '',
    is_featured: article?.is_featured || false,
  }));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const savingRef = useRef(false);

  const set = <K extends keyof NewsFormValues>(k: K, v: NewsFormValues[K]) => {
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
    const found = validateNewsForm(values);
    setErrors(found);
    if (Object.keys(found).length) {
      setFormError('Fix the highlighted fields before saving.');
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      const input = {
        title: values.title.trim(),
        category: values.category as NewsCategory,
        summary: values.summary.trim(),
        content: values.content.trim(),
        thumbnail_url: values.thumbnail_url,
        is_featured: values.is_featured,
      };
      if (article) await client.updateNews(article.id, input);
      else await client.createNews(input);
      toast.success(article ? 'Article updated.' : 'Article published. It shows in the app now.');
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
    <Modal title={article ? 'Edit article' : 'New article'} onClose={saving ? () => {} : onClose} wide>
      <form className="adm-stack" onSubmit={submit} noValidate>
        {formError && (
          <div className="banner-error" role="alert">
            {formError}
          </div>
        )}
        <div className="adm-note">Articles go live in the app as soon as you save. There is no draft step.</div>
        <Field label="Title" htmlFor="nf-title" error={errors.title}>
          <input id="nf-title" value={values.title} onChange={(e) => set('title', e.target.value)} disabled={saving} />
        </Field>
        <div className="adm-grid-2">
          <Field label="Category" htmlFor="nf-category" error={errors.category}>
            <select id="nf-category" value={values.category} onChange={(e) => set('category', e.target.value)} disabled={saving}>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
          <label className="adm-check adm-check-field">
            <input type="checkbox" checked={values.is_featured} onChange={(e) => set('is_featured', e.target.checked)} disabled={saving} />
            Feature at the top of the news feed
          </label>
        </div>
        <Field label="Summary" htmlFor="nf-summary" error={errors.summary} hint="One or two sentences shown in the news list.">
          <textarea id="nf-summary" rows={2} value={values.summary} onChange={(e) => set('summary', e.target.value)} disabled={saving} />
        </Field>
        <Field label="Article text" htmlFor="nf-content" error={errors.content} optional>
          <textarea id="nf-content" rows={8} value={values.content} onChange={(e) => set('content', e.target.value)} disabled={saving} />
        </Field>
        <ImageUploadField
          id="nf-thumbnail_url"
          label="Cover image"
          optional
          client={client}
          purpose="content_asset"
          value={values.thumbnail_url}
          onChange={(url) => set('thumbnail_url', url)}
          onBusyChange={setUploading}
          error={errors.thumbnail_url}
        />
        {values.thumbnail_url && (
          <button type="button" className="adm-link-btn" onClick={() => set('thumbnail_url', '')} disabled={saving}>
            Remove cover image
          </button>
        )}
        <div className="adm-actions">
          <button type="button" className="btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <SubmitButton busy={saving} disabled={uploading}>
            {article ? 'Save changes' : 'Publish article'}
          </SubmitButton>
        </div>
      </form>
    </Modal>
  );
}

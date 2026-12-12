import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, Lock, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import TagService, { NOTE_MAX, TAG_REASONS, reasonLabel } from '../../services/TagService';

/**
 * Private tag for a campaign: a reason + optional note.
 * Quiet on purpose: no counts, the founder is never told, and it renders
 * nothing for owners, admins, signed-out users, or campaigns that aren't live.
 *
 * Props:
 *  - campaign: needs id, status, isOwner, myTag ({ reason, note } | null)
 *  - onChange(tag | null): called after save/remove so the page can update
 */
const TagButton = ({ campaign, onChange }) => {
  const { user, isAuthenticated } = useAuth();
  const role = user?.userType?.toLowerCase();
  const reasons = TAG_REASONS[role];

  const tag = campaign?.myTag || null;
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(tag?.reason || null);
  const [note, setNote] = useState(tag?.note || '');
  const [saving, setSaving] = useState(false);
  const wrapRef = useRef(null);

  // Reset the form to the saved tag each time the popover opens
  useEffect(() => {
    if (open) {
      setReason(tag?.reason && reasons?.some((r) => r.id === tag.reason) ? tag.reason : null);
      setNote(tag?.note || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Close on outside click / Escape
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!campaign || !isAuthenticated() || !reasons || campaign.isOwner || campaign.status !== 'approved') {
    return null;
  }

  const save = async () => {
    if (!reason) return;
    setSaving(true);
    try {
      const saved = await TagService.setTag(campaign.id, { reason, note: note.trim() });
      onChange?.(saved);
      setOpen(false);
      toast.success('Tagged. Only you can see this.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save tag');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      await TagService.removeTag(campaign.id);
      onChange?.(null);
      setOpen(false);
      toast.success('Tag removed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not remove tag');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors ${
          tag
            ? 'border-gray-900 bg-gray-900 text-white hover:bg-gray-800'
            : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
        }`}
      >
        <Bookmark className={`h-4 w-4 ${tag ? 'fill-current' : ''}`} />
        {tag ? `Tagged · ${reasonLabel(tag.reason)}` : 'Tag privately'}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Tag this campaign"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 top-full z-30 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-gray-200 bg-white p-4 shadow-xl"
          >
            <div className="mb-3 flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-900">Why are you tagging this?</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                  <Lock className="h-3 w-3" /> Only you can see this. The founder isn't notified.
                </p>
              </div>
              <button onClick={() => setOpen(false)} className="rounded p-1 text-gray-400 hover:text-gray-700" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5" role="radiogroup">
              {reasons.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={reason === r.id}
                  onClick={() => setReason(r.id)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                    reason === r.id ? 'border-primary-600 bg-primary-50 text-primary-800' : 'border-gray-200 text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <span className="font-medium">{r.label}</span>
                  <span className="text-xs text-gray-500">{r.hint}</span>
                </button>
              ))}
            </div>

            <label className="mt-3 block">
              <span className="sr-only">Private note</span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value.slice(0, NOTE_MAX))}
                placeholder="Private note (optional)"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
              <span className="mt-1 block text-right text-[11px] text-gray-400">{note.length}/{NOTE_MAX}</span>
            </label>

            <div className="mt-2 flex items-center justify-between">
              {tag ? (
                <button onClick={remove} disabled={saving} className="text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-50">
                  Remove tag
                </button>
              ) : <span />}
              <button
                onClick={save}
                disabled={!reason || saving}
                className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? 'Saving…' : tag ? 'Update' : 'Save tag'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TagButton;
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Eye, EyeOff, Lock, Trash2, X } from 'lucide-react';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
} from 'firebase/auth';
import toast from 'react-hot-toast';
import { auth } from '../../config/firebaseConfig';
import ApiService from '../../services/apiService';
import { buildApiUrl } from '../../config/apiUrl';

const AUTH_ERRORS = {
  'auth/wrong-password': 'That password is incorrect.',
  'auth/invalid-credential': 'That password is incorrect.',
  'auth/invalid-login-credentials': 'That password is incorrect.',
  'auth/missing-password': 'Enter your password to continue.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/popup-closed-by-user': 'Google confirmation was cancelled.',
  'auth/cancelled-popup-request': 'Google confirmation was cancelled.',
  'auth/user-mismatch': "That Google account isn't the one you're signed in with.",
  'auth/network-request-failed': 'Network error. Check your connection and try again.',
};

/**
 * Confirms deletion of a draft/rejected campaign by re-authenticating the founder.
 * Password accounts re-enter their password; Google-only accounts confirm in a Google popup.
 * Re-auth gives the ID token a fresh auth_time, which the backend checks before deleting.
 */
const DeleteDraftModal = ({ open, campaign, onClose, onDeleted }) => {
  const reduce = useReducedMotion();
  const inputRef = useRef(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const user = auth.currentUser;
  const providers = user?.providerData?.map((p) => p.providerId) || [];
  const usesPassword = providers.includes('password');
  const usesGoogle = providers.includes('google.com');

  // Reset every time it opens
  useEffect(() => {
    if (!open) return;
    setPassword('');
    setShowPassword(false);
    setError('');
    setBusy(false);
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [open]);

  // Esc closes (unless a delete is in flight)
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  const reauthenticate = async () => {
    if (!user) throw new Error('Your session has expired. Please sign in again.');
    if (usesPassword) {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
    } else if (usesGoogle) {
      await reauthenticateWithPopup(user, new GoogleAuthProvider());
    } else {
      throw new Error('This sign-in method is not supported for confirmation.');
    }
    // Fresh token = fresh auth_time; ApiService will pick up this cached token
    await user.getIdToken(true);
  };

  const handleDelete = async (e) => {
    e?.preventDefault();
    if (usesPassword && !password) {
      setError('Enter your password to continue.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await reauthenticate();
      await ApiService.delete(buildApiUrl(`/campaigns/${campaign.id}`));
      toast.success(`“${campaign.title || 'Untitled draft'}” was deleted`);
      onDeleted?.(campaign.id);
      onClose();
    } catch (err) {
      setError(
        AUTH_ERRORS[err.code] ||
        err.response?.data?.message ||
        err.message ||
        'Could not delete this draft. Please try again.'
      );
      setBusy(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && campaign && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-gray-950/60 backdrop-blur-sm" onClick={() => !busy && onClose()} />

          <motion.form
            onSubmit={handleDelete}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-draft-title"
            aria-describedby="delete-draft-desc"
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl sm:p-7"
            initial={reduce ? false : { y: 16, scale: 0.98, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={reduce ? {} : { y: 16, scale: 0.98, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="absolute right-4 top-4 rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-40"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>

            <h2 id="delete-draft-title" className="mt-4 text-xl font-bold text-gray-900">
              Delete this draft?
            </h2>
            <p id="delete-draft-desc" className="mt-2 text-sm leading-relaxed text-gray-600">
              <span className="font-semibold text-gray-900">“{campaign.title || 'Untitled draft'}”</span>{' '}
              and its milestones and images will be permanently removed. This can’t be undone.
            </p>

            {usesPassword ? (
              <div className="mt-5">
                <label htmlFor="delete-draft-password" className="mb-1.5 block text-sm font-medium text-gray-700">
                  Enter your password to confirm
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    ref={inputRef}
                    id="delete-draft-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(''); }}
                    disabled={busy}
                    className={`block w-full rounded-lg border py-3 pl-10 pr-10 shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 ${
                      error ? 'border-red-400' : 'border-gray-300'
                    }`}
                    placeholder="Your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-5 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
                You signed in with Google, so you’ll confirm in a Google window instead of typing a password.
              </p>
            )}

            {error && (
              <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Keep draft
              </button>
              <button
                type="submit"
                disabled={busy || (usesPassword && !password)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? (
                  <>
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Deleting…
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    {usesPassword ? 'Delete permanently' : 'Confirm with Google'}
                  </>
                )}
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default DeleteDraftModal;
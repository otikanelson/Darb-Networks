import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, Send, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import ApiService from '../../services/apiService';
import { buildApiUrl, buildImageUrl } from '../../config/apiUrl';

const MAX_LEN = 280;

const timeAgo = (date) => {
  const s = Math.max(0, (Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return new Date(date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
};

const ROLE_BADGE = {
  owner: { label: 'Campaign founder', cls: 'bg-gray-900 text-white' }, // the founder of THIS campaign
  founder: { label: 'Founder', cls: 'bg-gray-100 text-gray-600' },    // a founder of another startup
  investor: { label: 'Investor', cls: 'bg-primary-50 text-primary-700' },
};

// Stable soft colour per name, so avatars without photos don't all look the same
const TONES = ['bg-amber-100 text-amber-800', 'bg-sky-100 text-sky-800', 'bg-rose-100 text-rose-800', 'bg-emerald-100 text-emerald-800', 'bg-violet-100 text-violet-800'];
const toneFor = (name = '') => TONES[[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % TONES.length];

const Avatar = ({ author }) => {
  const src = author.avatar ? (/^(https?:|data:)/i.test(author.avatar) ? author.avatar : buildImageUrl(author.avatar)) : null;
  return (
    <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold ${src ? '' : toneFor(author.name)}`}>
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : author.name.charAt(0).toUpperCase()}
    </div>
  );
};

/**
 * Public "Words of support" list + composer. Shows names and roles, never amounts,
 * so posting support doesn't reveal whether someone invested.
 *
 * Props: campaignId, isOwner, onCount(n)
 */
const WordsOfSupport = ({ campaignId, isOwner, onCount }) => {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [message, setMessage] = useState('');
  const [posting, setPosting] = useState(false);

  const canPost = isAuthenticated() && user?.userType !== 'admin';

  const fetchPage = async (before) => {
    const qs = before ? `?before=${before}` : '';
    return ApiService.get(buildApiUrl(`/campaigns/${campaignId}/support${qs}`));
  };

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchPage()
      .then((data) => {
        if (!alive || !data) return;
        setItems(data.items || []);
        setTotal(data.total || 0);
        setHasMore(!!data.hasMore);
      })
      .catch(() => alive && setItems([]))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaignId]);

  useEffect(() => { onCount?.(total); }, [total, onCount]);

  const loadMore = async () => {
    if (!items.length) return;
    setLoadingMore(true);
    try {
      const data = await fetchPage(items[items.length - 1].id);
      setItems((prev) => [...prev, ...(data?.items || [])]);
      setHasMore(!!data?.hasMore);
    } catch {
      toast.error('Could not load more');
    } finally {
      setLoadingMore(false);
    }
  };

  const post = async (e) => {
    e.preventDefault();
    const text = message.trim();
    if (!text) return;
    setPosting(true);
    try {
      const created = await ApiService.post(buildApiUrl(`/campaigns/${campaignId}/support`), { message: text });
      setItems((prev) => [created, ...prev]);
      setTotal((t) => t + 1);
      setMessage('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not post your message');
    } finally {
      setPosting(false);
    }
  };

  const remove = async (item) => {
    try {
      await ApiService.delete(buildApiUrl(`/campaigns/${campaignId}/support/${item.id}`));
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setTotal((t) => Math.max(0, t - 1));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not remove the message');
    }
  };

  return (
    <div>
      {/* Composer */}
      {canPost ? (
        <form onSubmit={post} className="mb-6 rounded-xl border border-gray-200 bg-gray-50 p-3 focus-within:border-primary-400 focus-within:bg-white">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, MAX_LEN))}
            rows={2}
            placeholder={isOwner ? 'Thank your supporters or share a quick note…' : 'Say something encouraging to the founder…'}
            className="w-full resize-none border-0 bg-transparent p-1 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-0"
          />
          <div className="flex items-center justify-between pt-1">
            <span className={`text-xs ${message.length > MAX_LEN - 20 ? 'text-amber-600' : 'text-gray-400'}`}>
              {message.length}/{MAX_LEN} · posts publicly as {user?.fullName?.split(' ')[0] || 'you'}
            </span>
            <button
              type="submit"
              disabled={!message.trim() || posting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" /> {posting ? 'Posting…' : 'Post'}
            </button>
          </div>
        </form>
      ) : !isAuthenticated() ? (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-gray-200 p-4">
          <p className="text-sm text-gray-600">Log in to leave a word of support.</p>
          <Link to="/login" state={{ from: location.pathname }} className="text-sm font-semibold text-primary-700 hover:underline">
            Log in
          </Link>
        </div>
      ) : null}

      {/* List */}
      {loading ? (
        <div className="space-y-5">
          {[1, 2].map((i) => (
            <div key={i} className="flex gap-3">
              <div className="h-10 w-10 animate-pulse rounded-full bg-gray-100" />
              <div className="flex-1 space-y-2 pt-1">
                <div className="h-3 w-1/3 animate-pulse rounded bg-gray-100" />
                <div className="h-3 w-4/5 animate-pulse rounded bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center py-6 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-50">
            <MessageCircle className="h-6 w-6 text-primary-600" />
          </span>
          <p className="font-semibold text-gray-900">No words of support yet</p>
          <p className="mt-1 text-sm text-gray-500">A short note goes a long way for a founder. Be the first.</p>
        </div>
      ) : (
        <ul className="space-y-5">
          <AnimatePresence initial={false}>
            {items.map((item) => {
              const badge = ROLE_BADGE[item.author.role];
              return (
                <motion.li
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  className="group flex gap-3"
                >
                  <Avatar author={item.author} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-semibold text-gray-900">{item.author.name}</span>
                      {badge && <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge.cls}`}>{badge.label}</span>}
                      <span className="text-xs text-gray-400">{timeAgo(item.createdAt)}</span>
                      {item.canDelete && (
                        <button
                          onClick={() => remove(item)}
                          className="ml-auto rounded p-1 text-gray-300 opacity-100 hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100"
                          aria-label="Remove message"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-gray-700">{item.message}</p>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      {hasMore && (
        <button
          onClick={loadMore}
          disabled={loadingMore}
          className="mt-6 w-full rounded-lg border border-gray-200 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          {loadingMore ? 'Loading…' : 'Show more'}
        </button>
      )}
    </div>
  );
};

export default WordsOfSupport;
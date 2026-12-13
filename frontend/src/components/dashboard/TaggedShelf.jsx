import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Lock, TrendingUp } from 'lucide-react';
import CampaignImage from '../ui/CampaignImage';
import TagService, { reasonLabel } from '../../services/TagService';

/**
 * The user's private tagged campaigns, with what changed since they tagged.
 *
 * Props:
 *  - title: heading text
 *  - emptyText: shown when there are no tags
 *  - onCount(n): reports how many tags loaded (for tab badges)
 *  - bare: drop the outer card (when the parent already provides one)
 */
const TaggedShelf = ({ title = 'Tagged startups', emptyText, onCount, bare = false }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    let alive = true;
    TagService.getMine()
      .then((data) => {
        if (!alive) return;
        setItems(data);
        onCount?.(data.length);
      })
      .catch(() => alive && setFailed(true))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Only show filter chips for reasons the user has actually used
  const reasons = useMemo(() => [...new Set(items.map((i) => i.tag?.reason || 'saved'))], [items]);
  const shown = filter === 'all' ? items : items.filter((i) => (i.tag?.reason || 'saved') === filter);

  const body = (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">{title}</h2>
          <p className="flex items-center gap-1 text-xs text-gray-500">
            <Lock className="h-3 w-3" /> Private to you
          </p>
        </div>
        {reasons.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {['all', ...reasons].map((r) => (
              <button
                key={r}
                onClick={() => setFilter(r)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  filter === r ? 'bg-gray-900 text-white' : 'border border-gray-200 bg-white text-gray-600 hover:border-gray-400'
                }`}
              >
                {r === 'all' ? 'All' : reasonLabel(r)}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-lg bg-gray-100" />)}
        </div>
      ) : failed ? (
        <p className="py-6 text-center text-sm text-gray-500">Couldn't load your tags. Try refreshing.</p>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center py-8 text-center">
          <Bookmark className="mb-2 h-6 w-6 text-gray-300" />
          <p className="max-w-xs text-sm text-gray-500">
            {emptyText || 'Use "Tag privately" on any live campaign to keep track of it here.'}
          </p>
          <Link to="/campaigns" className="mt-3 text-sm font-semibold text-primary-600 hover:text-primary-700">
            Discover Startups →
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-gray-100">
          {shown.map(({ campaign: c, tag, since }) => (
            <li key={c.id}>
              <Link to={`/campaign/${c.id}`} className="-mx-2 flex items-center gap-4 rounded-lg px-2 py-3 hover:bg-gray-50">
                <div className="h-14 w-20 flex-shrink-0 overflow-hidden rounded-md">
                  <CampaignImage campaign={c} variant="card" hideTitle showStamp={false} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-gray-900">{c.title}</p>
                    <span className="flex-shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                      {reasonLabel(tag?.reason)}
                    </span>
                  </div>
                  {tag?.note ? (
                    <p className="truncate text-xs italic text-gray-500">"{tag.note}"</p>
                  ) : (
                    <p className="truncate text-xs text-gray-500">{c.category}{c.founderName ? ` · ${c.founderName}` : ''}</p>
                  )}
                  <div className="mt-1 h-1 w-full max-w-[12rem] overflow-hidden rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-primary-500" style={{ width: `${since.percentNow}%` }} />
                  </div>
                </div>
                <SinceBadge since={since} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );

  if (bare) return <div id="tagged">{body}</div>;
  return (
    <section id="tagged" className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
      {body}
    </section>
  );
};

// "since you tagged": only show what actually moved
const SinceBadge = ({ since }) => {
  const parts = [];
  if (since.percentChange > 0) parts.push(`+${since.percentChange}% funded`);
  if (since.milestonesChange > 0) parts.push(`+${since.milestonesChange} milestone${since.milestonesChange > 1 ? 's' : ''}`);

  if (parts.length === 0) {
    return <span className="hidden flex-shrink-0 text-xs text-gray-400 sm:block">{since.percentNow}% funded</span>;
  }
  return (
    <span className="flex flex-shrink-0 flex-col items-end text-right">
      <span className="flex items-center gap-1 text-xs font-semibold text-green-700">
        <TrendingUp className="h-3 w-3" /> {parts.join(' · ')}
      </span>
      <span className="text-[11px] text-gray-400">since you tagged</span>
    </span>
  );
};

export default TaggedShelf;
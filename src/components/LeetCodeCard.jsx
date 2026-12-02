import React, { useState, useEffect, useCallback } from 'react';
import { SiLeetcode } from 'react-icons/si';

const DEFAULT_USERNAME = 'Gowsik_977';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const FETCH_TIMEOUT_MS = 8000;

// Verified fallback snapshot so UI stays informative even if third-party APIs rate-limit
const FALLBACK_SNAPSHOT = {
  username: DEFAULT_USERNAME,
  contestRating: null,
  attendedContests: 0,
  topPercentage: null,
  contestBadge: null,
  globalRanking: 930094,
  totalSolved: 192,
  easySolved: 120,
  totalEasy: 979,
  mediumSolved: 58,
  totalMedium: 2154,
  hardSolved: 14,
  totalHard: 996,
  totalQuestions: 4129,
  streak: 34,
  activeDays: 55,
  topLanguages: [
    { languageName: 'Java', problemsSolved: 164 },
    { languageName: 'C', problemsSolved: 36 },
    { languageName: 'C++', problemsSolved: 3 },
  ],
  badges: [{ name: 'Annual Badge' }],
  avatar: null,
};

async function fetchJsonWithTimeout(url, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function useLeetCodeStats(username = DEFAULT_USERNAME) {
  const cacheKey = `lc_live_stats_${username}`;

  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.data) {
          return {
            data: parsed.data,
            status: Date.now() - parsed.fetchedAt < CACHE_TTL_MS ? 'live' : 'stale',
            loading: Date.now() - parsed.fetchedAt >= CACHE_TTL_MS,
            fetchedAt: parsed.fetchedAt,
          };
        }
      }
    } catch {
      // ignore storage errors
    }
    return {
      data: FALLBACK_SNAPSHOT,
      status: 'syncing',
      loading: true,
      fetchedAt: null,
    };
  });

  const refresh = useCallback(
    async (force = false) => {
      if (!force) {
        try {
          const raw = localStorage.getItem(cacheKey);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.data && Date.now() - parsed.fetchedAt < CACHE_TTL_MS) {
              setState({
                data: parsed.data,
                status: 'live',
                loading: false,
                fetchedAt: parsed.fetchedAt,
              });
              return;
            }
          }
        } catch {
          // ignore storage errors
        }
      }

      setState((prev) => ({ ...prev, loading: true }));
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

      try {
        const [competeRes, faisalRes] = await Promise.allSettled([
          fetchJsonWithTimeout(
            `https://competeapi.vercel.app/user/leetcode/${encodeURIComponent(username)}`,
            controller.signal
          ),
          fetchJsonWithTimeout(
            `https://leetcode-api-faisalshohag.vercel.app/${encodeURIComponent(username)}`,
            controller.signal
          ),
        ]);

        const compete =
          competeRes.status === 'fulfilled' ? competeRes.value?.data : null;
        const faisal =
          faisalRes.status === 'fulfilled' && !faisalRes.value?.errors
            ? faisalRes.value
            : null;

        if (!compete?.matchedUser && !faisal?.totalSolved) {
          throw new Error('No live LeetCode payload returned');
        }

        const matchedUser = compete?.matchedUser;
        const acStats = matchedUser?.submitStats?.acSubmissionNum || [];
        const findCount = (diff) =>
          acStats.find((item) => item.difficulty === diff)?.count;

        const contest = compete?.userContestRanking;
        const totalSolved = findCount('All') ?? faisal?.totalSolved ?? 0;
        const easySolved = findCount('Easy') ?? faisal?.easySolved ?? 0;
        const mediumSolved = findCount('Medium') ?? faisal?.mediumSolved ?? 0;
        const hardSolved = findCount('Hard') ?? faisal?.hardSolved ?? 0;

        const topLanguages = [...(matchedUser?.languageProblemCount || [])]
          .sort((a, b) => b.problemsSolved - a.problemsSolved)
          .slice(0, 3);

        const merged = {
          username: matchedUser?.username || username,
          contestRating: contest?.rating ? Math.round(contest.rating) : null,
          attendedContests: contest?.attendedContestsCount ?? 0,
          topPercentage:
            contest?.topPercentage != null
              ? Number(contest.topPercentage.toFixed(1))
              : null,
          contestBadge: contest?.badge?.name || null,
          globalRanking: faisal?.ranking || null,
          totalSolved,
          easySolved,
          totalEasy: faisal?.totalEasy ?? FALLBACK_SNAPSHOT.totalEasy,
          mediumSolved,
          totalMedium: faisal?.totalMedium ?? FALLBACK_SNAPSHOT.totalMedium,
          hardSolved,
          totalHard: faisal?.totalHard ?? FALLBACK_SNAPSHOT.totalHard,
          totalQuestions:
            faisal?.totalQuestions ?? FALLBACK_SNAPSHOT.totalQuestions,
          streak: matchedUser?.userCalendar?.streak ?? null,
          activeDays: matchedUser?.userCalendar?.totalActiveDays ?? null,
          topLanguages:
            topLanguages.length > 0
              ? topLanguages
              : FALLBACK_SNAPSHOT.topLanguages,
          badges: matchedUser?.badges || [],
          avatar: matchedUser?.profile?.userAvatar || null,
        };

        const now = Date.now();
        try {
          localStorage.setItem(
            cacheKey,
            JSON.stringify({ data: merged, fetchedAt: now })
          );
        } catch {
          // ignore storage quota errors
        }

        setState({
          data: merged,
          status: 'live',
          loading: false,
          fetchedAt: now,
        });
      } catch {
        setState((prev) => ({
          ...prev,
          status: prev.fetchedAt ? 'cached' : 'snapshot',
          loading: false,
        }));
      } finally {
        clearTimeout(timeoutId);
      }
    },
    [cacheKey, username]
  );

  useEffect(() => {
    refresh(false);
  }, [refresh]);

  return { ...state, refresh };
}

export const LeetCodeMiniStats = ({ stats }) => {
  const { data, status, loading } = stats;
  const ratingText =
    data.contestRating != null
      ? `Rating ${data.contestRating.toLocaleString()}`
      : data.globalRanking
      ? `Rank #${data.globalRanking.toLocaleString()}`
      : 'Active Solver';

  return (
    <div className="lc-mini-stats">
      <span className={`lc-status-pill lc-status-${status}`}>
        <span className="lc-status-dot" />
        {loading ? 'Syncing' : status === 'live' ? 'Live' : 'Synced'}
      </span>
      <span className="lc-mini-chip">
        <strong>{data.totalSolved}</strong> Solved
      </span>
      <span className="lc-mini-chip">{ratingText}</span>
      {data.streak != null && (
        <span className="lc-mini-chip">
          <i className="fas fa-fire" style={{ color: '#FFA116' }} />{' '}
          {data.streak}d Streak
        </span>
      )}
    </div>
  );
};

const LeetCodeCard = ({ stats }) => {
  const { data, status, loading, fetchedAt, refresh } = stats;

  const totalSolved = data.totalSolved || 1;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const easyArc = (data.easySolved / totalSolved) * circumference;
  const mediumArc = (data.mediumSolved / totalSolved) * circumference;
  const hardArc = (data.hardSolved / totalSolved) * circumference;

  const updatedLabel = fetchedAt
    ? new Date(fetchedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Recent snapshot';

  return (
    <div className="lc-live-card animate-on-scroll">
      <div className="lc-live-header">
        <div className="lc-identity">
          <div className="lc-logo-box">
            <SiLeetcode />
          </div>
          <div>
            <div className="lc-title-row">
              <h3>LeetCode Live Ratings</h3>
              <span className={`lc-status-pill lc-status-${status}`}>
                <span className="lc-status-dot" />
                {loading
                  ? 'Updating...'
                  : status === 'live'
                  ? 'LIVE'
                  : status === 'cached'
                  ? 'CACHED'
                  : 'SNAPSHOT'}
              </span>
            </div>
            <p className="lc-handle">
              @{data.username}
              {data.badges?.[0]?.name && (
                <span className="lc-badge-tag">
                  <i className="fas fa-award" /> {data.badges[0].name}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="lc-header-actions">
          <button
            type="button"
            className={`lc-refresh-btn ${loading ? 'spinning' : ''}`}
            onClick={() => refresh(true)}
            title="Refresh live LeetCode stats"
            aria-label="Refresh live LeetCode stats"
          >
            <i className="fas fa-sync-alt" />
          </button>
          <a
            href={`https://leetcode.com/u/${data.username}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="lc-profile-btn"
          >
            <span>Profile</span>
            <i className="fas fa-arrow-up-right-from-square" />
          </a>
        </div>
      </div>

      <div className="lc-live-body">
        {/* Radial Progress Ring */}
        <div className="lc-ring-panel">
          <div className="lc-ring-wrap">
            <svg viewBox="0 0 110 110" className="lc-ring-svg">
              <circle
                cx="55"
                cy="55"
                r={radius}
                className="lc-ring-track"
              />
              <circle
                cx="55"
                cy="55"
                r={radius}
                className="lc-ring-seg lc-seg-easy"
                strokeDasharray={`${easyArc} ${circumference}`}
                strokeDashoffset={0}
              />
              <circle
                cx="55"
                cy="55"
                r={radius}
                className="lc-ring-seg lc-seg-medium"
                strokeDasharray={`${mediumArc} ${circumference}`}
                strokeDashoffset={-easyArc}
              />
              <circle
                cx="55"
                cy="55"
                r={radius}
                className="lc-ring-seg lc-seg-hard"
                strokeDasharray={`${hardArc} ${circumference}`}
                strokeDashoffset={-(easyArc + mediumArc)}
              />
            </svg>
            <div className="lc-ring-center">
              <span className="lc-ring-count">{data.totalSolved}</span>
              <span className="lc-ring-label">Solved</span>
            </div>
          </div>

          <div className="lc-difficulty-bars">
            <div className="lc-diff-row">
              <div className="lc-diff-meta">
                <span className="lc-diff-name easy">Easy</span>
                <span className="lc-diff-num">
                  {data.easySolved}
                  <small>/{data.totalEasy}</small>
                </span>
              </div>
              <div className="lc-diff-track">
                <div
                  className="lc-diff-fill easy"
                  style={{
                    width: `${Math.min(100, (data.easySolved / data.totalEasy) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="lc-diff-row">
              <div className="lc-diff-meta">
                <span className="lc-diff-name medium">Medium</span>
                <span className="lc-diff-num">
                  {data.mediumSolved}
                  <small>/{data.totalMedium}</small>
                </span>
              </div>
              <div className="lc-diff-track">
                <div
                  className="lc-diff-fill medium"
                  style={{
                    width: `${Math.min(100, (data.mediumSolved / data.totalMedium) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="lc-diff-row">
              <div className="lc-diff-meta">
                <span className="lc-diff-name hard">Hard</span>
                <span className="lc-diff-num">
                  {data.hardSolved}
                  <small>/{data.totalHard}</small>
                </span>
              </div>
              <div className="lc-diff-track">
                <div
                  className="lc-diff-fill hard"
                  style={{
                    width: `${Math.min(100, (data.hardSolved / data.totalHard) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Live Ratings & Activity Metrics */}
        <div className="lc-metrics-grid">
          <div className="lc-metric-box lc-metric-highlight">
            <span className="lc-metric-label">Contest Rating</span>
            <span className="lc-metric-value">
              {data.contestRating != null
                ? data.contestRating.toLocaleString()
                : 'Unrated'}
            </span>
            <span className="lc-metric-sub">
              {data.contestRating != null
                ? `Top ${data.topPercentage}% · ${data.attendedContests} contests`
                : `${data.attendedContests} rated contests yet`}
            </span>
          </div>

          <div className="lc-metric-box">
            <span className="lc-metric-label">Global Rank</span>
            <span className="lc-metric-value">
              {data.globalRanking
                ? `#${data.globalRanking.toLocaleString()}`
                : 'Active'}
            </span>
            <span className="lc-metric-sub">Worldwide standing</span>
          </div>

          <div className="lc-metric-box">
            <span className="lc-metric-label">Current Streak</span>
            <span className="lc-metric-value">
              {data.streak != null ? `${data.streak} Days` : '—'}
            </span>
            <span className="lc-metric-sub">
              {data.activeDays != null
                ? `${data.activeDays} active days`
                : 'Consistent practice'}
            </span>
          </div>
        </div>
      </div>

      <div className="lc-live-footer">
        <div className="lc-langs">
          {data.topLanguages.map((lang) => (
            <span key={lang.languageName} className="lc-lang-chip">
              {lang.languageName} <strong>{lang.problemsSolved}</strong>
            </span>
          ))}
        </div>
        <span className="lc-updated-at">Synced {updatedLabel}</span>
      </div>
    </div>
  );
};

export default LeetCodeCard;

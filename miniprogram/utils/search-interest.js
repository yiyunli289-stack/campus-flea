const MAX_TERMS = 12;
const MAX_AGE = 30 * 86400000;

function storageKey(user) {
  return 'homeSearchInterest:' + (user && user._openid || 'guest');
}

function recentSearches(entries, now = Date.now()) {
  if (!Array.isArray(entries)) return [];
  return entries.filter(row => row && typeof row.term === 'string'
    && row.term.length >= 2 && Number.isFinite(row.at)
    && row.at <= now && now - row.at <= MAX_AGE).slice(0, MAX_TERMS);
}

function recordSearch(entries, keyword, now = Date.now()) {
  const term = String(keyword || '').trim().toLowerCase().slice(0, 40);
  const previous = recentSearches(entries, now).filter(row => row.term !== term);
  return term.length < 2 ? previous : [{ term, at: now }, ...previous].slice(0, MAX_TERMS);
}

module.exports = { storageKey, recentSearches, recordSearch };

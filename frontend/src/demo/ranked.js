import { roundLikePython } from './rounding.js';

// The largest shares with their class. Like np.argsort(...)[::-1], equal ones come from the end of the list.
export function ranked(classes, shares, count) {
  return shares
    .map((share, at) => ({ share, at }))
    .sort((a, b) => b.share - a.share || b.at - a.at)
    .slice(0, count)
    .map(({ share, at }) => ({ name: classes[at], score: roundLikePython(share, 4) }));
}

/**
 * Parses an `Accept-Language` header (or a bare `navigator.language`) into
 * lowercase language tags, most preferred first.
 *
 * Quality values are honoured: `ko;q=0.5, en;q=0.9` yields `['en', 'ko']`.
 * Tags with `q=0` are dropped — the client explicitly rejected them.
 */
export function parseAcceptLanguage(header: string): string[] {
  const ranked: { tag: string; q: number }[] = [];

  for (const entry of header.split(',')) {
    const [rawTag, ...params] = entry.trim().split(';');
    const tag = rawTag?.trim().toLowerCase();
    if (!tag) continue;

    let quality = 1;
    for (const param of params) {
      const [key, value] = param.split('=');
      if (key?.trim().toLowerCase() !== 'q') continue;
      const parsed = Number.parseFloat(value ?? '');
      if (Number.isFinite(parsed)) quality = parsed;
    }

    if (quality <= 0) continue;
    ranked.push({ tag, q: quality });
  }

  // Array.prototype.sort is stable, so equal-quality tags keep header order.
  return ranked.sort((a, b) => b.q - a.q).map((entry) => entry.tag);
}

/**
 * Picks the best supported locale for a language preference string, falling back
 * when nothing matches.
 *
 * Matching is case-insensitive and tried in two passes per tag: an exact tag match
 * first (`zh-Hans` wins over `zh`), then a primary-subtag match (`ko-KR` matches a
 * supported `ko`). A `*` tag resolves to the fallback.
 */
export function matchLocale<L extends string>(
  preference: string | null | undefined,
  locales: readonly L[],
  fallback: L,
): L {
  if (!preference) return fallback;

  for (const tag of parseAcceptLanguage(preference)) {
    if (tag === '*') return fallback;

    const exact = locales.find((locale) => locale.toLowerCase() === tag);
    if (exact) return exact;

    const primary = tag.split('-')[0];
    const partial = locales.find((locale) => locale.toLowerCase().split('-')[0] === primary);
    if (partial) return partial;
  }

  return fallback;
}

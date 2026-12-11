// Local-only search: exact/prefix matches rank before bounded typo matches.
// Normalize each option once when its data changes, rather than on every keystroke.
export function normalizeSearch(value: string): string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");
}
function distance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return Infinity;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  let beforePrevious = previous;
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + Number(a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        current[j] = Math.min(current[j], beforePrevious[j - 2] + 1);
      }
    }
    if (Math.min(...current) > limit) return Infinity;
    beforePrevious = previous; previous = current;
  }
  return previous[b.length] <= limit ? previous[b.length] : Infinity;
}
function tokenScore(query: string, token: string): number {
  if (query === token) return 0;
  if (token.startsWith(query)) return 1;
  if (!/^\d+$/.test(query) && token.includes(query)) return 2;
  // Short/numeric searches remain literal, preventing noisy accidental matches.
  if (query.length < 3 || /^\d+$/.test(query)) return Infinity;
  const limit = query.length < 6 ? 1 : 2;
  let edits = distance(query, token, limit);
  // Permit a typo in a partly typed word, without an unrestricted subsequence match.
  if (token.length > query.length) {
    for (let length = Math.max(1, query.length - limit); length <= Math.min(token.length, query.length + limit); length++) {
      edits = Math.min(edits, distance(query, token.slice(0, length), limit));
    }
  }
  return Number.isFinite(edits) ? 8 + edits * 3 : Infinity;
}
export function createFuzzySearch<T>(data: readonly T[], fields: (item: T) => readonly (string | null | undefined)[]) {
  const entries = data.map((item, index) => {
    const values = fields(item).map(value => typeof value === "string" ? normalizeSearch(value) : "").filter(Boolean);
    return { item, index, values, compact: values.map(value => value.replace(/ /g, "")),
      tokens: values.flatMap((value, field) => value.split(" ").map(word => ({ word, field }))) };
  });
  return (keyword: string): T[] => {
    const query = normalizeSearch(keyword);
    if (!query) return data.slice();
    if (query.length > 100) return [];
    const compact = query.replace(/ /g, "");
    const words = [...new Set(query.split(" "))];
    const tokenScoresByWord = new Map(words.map(word => [word, new Map<string, number>()]));
    const scoreToken = (word: string, token: string) => {
      const scores = tokenScoresByWord.get(word)!;
      if (!scores.has(token)) scores.set(token, tokenScore(word, token));
      return scores.get(token)!;
    };
    return entries.map(entry => {
      let score = Infinity;
      entry.values.forEach((value, field) => {
        const weight = field === 0 ? 0 : 4;
        if (value === query || entry.compact[field] === compact) score = Math.min(score, weight);
        else if (value.startsWith(query) || entry.compact[field].startsWith(compact)) score = Math.min(score, 1 + weight);
        else if (value.includes(query) || entry.compact[field].includes(compact)) score = Math.min(score, 2 + weight);
        if (words.length === 1 && value.includes(" ")) {
          const compactScore = scoreToken(query, entry.compact[field]);
          const extraWords = Math.max(0, value.split(" ").length - 1);
          if (Number.isFinite(compactScore)) score = Math.min(score, 6 + weight + compactScore + extraWords * 0.25);
        }
      });
      const tokenScores = words.map(word => Math.min(...entry.tokens.map(token => scoreToken(word, token.word) + (token.field === 0 ? 0 : 4))));
      if (tokenScores.every(Number.isFinite)) {
        const extraWords = Math.max(0, (entry.values[0]?.split(" ").length || 0) - words.length);
        score = Math.min(score, 10 + tokenScores.reduce((sum, value) => sum + value, 0) + extraWords * 0.25);
      }
      return { ...entry, score };
    }).filter(entry => Number.isFinite(entry.score))
      .sort((a, b) => a.score - b.score || a.index - b.index).map(entry => entry.item);
  };
}

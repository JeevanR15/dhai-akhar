// Which letters a person knows, for one language. A letter is known while its number is above 0.
// Getting it right sets it to 2 and each miss takes one away, so two misses in a row forget it.
export function learn(letters, parts, right) {
  const next = { ...letters };
  for (const p of parts) next[p] = right ? 2 : Math.max(0, (next[p] ?? 0) - 1);
  return next;
}
export const knownLetters = letters => new Set(Object.keys(letters ?? {}).filter(p => letters[p] > 0));

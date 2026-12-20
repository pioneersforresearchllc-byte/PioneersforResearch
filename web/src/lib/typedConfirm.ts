// "Type this text to confirm": used before an account is deleted.

/**
 * Forgives what people cannot see or easily get wrong (extra spaces, case,
 * diacritics, أ/ا, ى/ي, ة/ه). The delete-my-account function has the same rule.
 */
export function normalizeTyped(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[\u064B-\u0652\u0670\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export function typedMatches(typed: string, expected: string): boolean {
  const want = normalizeTyped(expected)
  return want !== '' && normalizeTyped(typed) === want
}

/**
 * True when several words arrived at once: a keyboard's clipboard button or
 * autofill, which raise no paste event. One suggested word at a time is typing.
 */
export function arrivedInBulk(before: string, after: string): boolean {
  if (after.length <= before.length + 1) return false
  let start = 0
  while (start < before.length && before[start] === after[start]) start++
  let end = 0
  while (end < before.length - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end++
  return /\S\s+\S/.test(after.slice(start, after.length - end))
}

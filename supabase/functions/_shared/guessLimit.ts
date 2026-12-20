// Caps how many wrong guesses one account can make at a secret code
// (discount codes, course access codes) in a sliding window. Backed by
// public.guess_attempts (migration 0097), which only the service role can use.
// Fails open on a database error so a hiccup never blocks a real purchase.
// The service-role client. Untyped (as elsewhere in these functions): the
// project has no generated database types, so typed rpc() would reject args.
// deno-lint-ignore no-explicit-any
type Admin = any

export const GUESS_MAX = 10
export const GUESS_WINDOW_MINUTES = 60

/** True when `key` already used up its wrong guesses in the window. */
export async function guessBlocked(admin: Admin, key: string): Promise<boolean> {
  const { data, error } = await admin.rpc('guess_blocked', {
    p_key: key,
    p_max: GUESS_MAX,
    p_window_minutes: GUESS_WINDOW_MINUTES,
  })
  if (error) {
    console.error('guess_blocked failed', error)
    return false
  }
  return data === true
}

/** Records one wrong guess for `key`. Best effort. */
export async function recordWrongGuess(admin: Admin, key: string): Promise<void> {
  const { error } = await admin.rpc('guess_record', { p_key: key })
  if (error) console.error('guess_record failed', error)
}

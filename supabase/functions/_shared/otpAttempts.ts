// Atomic "one more guess" for an emailed 6-digit code. The SQL function
// otp_claim_attempt (migration 0097) bumps `attempts` on the newest live code
// in the same statement that checks the limit, so parallel requests cannot
// get past it, and hands back the hash to compare against.
// The service-role client. Untyped (as elsewhere in these functions): the
// project has no generated database types, so typed rpc() would reject args.
// deno-lint-ignore no-explicit-any
type Admin = any
export type OtpKind = 'admin' | 'signup' | 'reset'

export async function claimOtpAttempt(
  admin: Admin,
  kind: OtpKind,
  userId: string,
): Promise<{ id: string; codeHash: string } | { error: 'expired' | 'too_many' | string }> {
  const { data, error } = await admin.rpc('otp_claim_attempt', { p_kind: kind, p_user: userId })
  if (error) return { error: error.message }
  const row = (Array.isArray(data) ? data[0] : data) as { otp_id: string | null; code_hash: string | null; outcome: string } | null
  if (!row || row.outcome !== 'ok' || !row.otp_id || !row.code_hash) return { error: row?.outcome ?? 'expired' }
  return { id: row.otp_id, codeHash: row.code_hash }
}

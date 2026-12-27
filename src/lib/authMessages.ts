/** Where the links in our emails bring people back to. Each address must also be allowed in Supabase, Authentication, URL configuration. */
export const confirmedUrl = (origin: string): string => `${origin}/auth/login?confirmed=1`;
export const resetUrl = (origin: string): string => `${origin}/auth/reset-password`;

/** Sign-in problems in plain words. Anything not listed is shown as it is. */
export function signInMessage(message: string): string {
  if (/email not confirmed/i.test(message)) return 'Confirm your email first. Open the link we sent you, then sign in here.';
  if (/invalid login credentials/i.test(message)) return 'That email and password don’t match. Check both, then try again.';
  return message;
}

/** An email link that failed comes back with the reason after the # in the address. Returns null when nothing went wrong. */
export function linkProblem(hash: string, kind: 'confirm' | 'reset'): string | null {
  const details = new URLSearchParams(hash.replace(/^#/, ''));
  if (!details.get('error') && !details.get('error_code')) return null;
  return kind === 'confirm'
    ? 'That link has expired or was already used. If you have confirmed your email, sign in below.'
    : 'That reset link has expired or was already used. Ask for a new one.';
}

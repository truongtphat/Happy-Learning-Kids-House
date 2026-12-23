export type ErrorNamespace = 'account' | 'children' | 'access' | 'paths';

const ACCOUNT_CODES = [
  'invalid_email',
  'weak_password',
  'consent_required',
  'consent_outdated',
  'email_taken',
  'invalid_credentials',
  'missing_credentials',
];

const CHILD_CODES = [
  'invalid_nickname',
  'invalid_avatar',
  'invalid_birth_year',
  'invalid_locale',
  'invalid_voice',
  'child_limit',
  'invalid_pin',
];

const ACCESS_CODES = [
  'invalid_pass_end',
  'invalid_grown_up_pin',
  'invalid_link_code',
  'device_limit',
];
const PATH_ERROR_KEYS: Record<string, string> = {
  invalid_path_title: 'paths.errors.invalid_path_title',
  path_limit: 'paths.limit',
};
const WRONG_PASSWORD = 'invalid_credentials';

const NETWORK_STATUS = 0;
const TOO_MANY_REQUESTS = 429;

// Maps a failed call to an i18n key; raw server text is never shown.
export function describeApiError(
  status: number,
  errors: readonly string[] | undefined,
  namespace: ErrorNamespace,
): string {
  if (status === NETWORK_STATUS) return 'account.errors.network';
  if (status === TOO_MANY_REQUESTS) return 'account.errors.tooMany';

  const code = errors?.[0];
  // Whatever else went wrong, the adult can only try again.
  if (namespace === 'paths') return (code && PATH_ERROR_KEYS[code]) || 'paths.errors.save';
  if (code === undefined) return 'account.errors.generic';
  if (namespace === 'access' && code === WRONG_PASSWORD) return 'access.errors.wrongPassword';
  if (ACCESS_CODES.includes(code)) return `access.errors.${code}`;
  if (namespace === 'children' && CHILD_CODES.includes(code)) return `children.errors.${code}`;
  if (namespace === 'account' && ACCOUNT_CODES.includes(code)) return `account.errors.${code}`;
  if (CHILD_CODES.includes(code)) return `children.errors.${code}`;
  if (ACCOUNT_CODES.includes(code)) return `account.errors.${code}`;
  return 'account.errors.generic';
}

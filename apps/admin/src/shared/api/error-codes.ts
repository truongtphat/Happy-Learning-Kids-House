const NETWORK_STATUS = 0;
const TOO_MANY_REQUESTS = 429;

const CODE_KEYS: Record<string, string> = {
  invalid_credentials: 'errors.invalid_credentials',
  invalid_email: 'errors.invalid_request',
  missing_credentials: 'errors.invalid_request',
  unsupported_media: 'errors.unsupported_media',
  file_too_large: 'errors.file_too_large',
  missing_file: 'errors.missing_file',
  invalid_kind: 'errors.invalid_kind',
  invalid_locale: 'errors.invalid_locale',
  voice_not_found: 'errors.voice_not_found',
  wrong_code: 'errors.wrong_code',
  wrong_password: 'errors.wrong_password',
  password_needed: 'errors.password_needed',
  ticket_not_valid: 'errors.ticket_not_valid',
  second_step_not_available: 'secondStep.notAvailable',
};

// Maps a failed call to an i18n key; raw server text is never shown.
export function describeApiError(status: number, errors: readonly string[] | undefined): string {
  if (status === NETWORK_STATUS) return 'errors.offline';
  if (status === TOO_MANY_REQUESTS) return 'errors.rate_limited';

  const code = errors?.[0];
  if (code === undefined) return 'errors.generic';
  const key = Object.hasOwn(CODE_KEYS, code) ? CODE_KEYS[code] : undefined;
  return key ?? 'errors.generic';
}

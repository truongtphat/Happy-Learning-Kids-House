export const PATH_ADDRESS = '/path';

const FROM_PARAMETER = 'from';
const FROM_PATH = 'path';

/** A lesson opened from the path: its Back and Next stay in the path. */
export function lessonInPathAddress(lessonId: string): string {
  return `/lesson/${lessonId}?${FROM_PARAMETER}=${FROM_PATH}`;
}

export function isFromPath(parameters: URLSearchParams): boolean {
  return parameters.get(FROM_PARAMETER) === FROM_PATH;
}

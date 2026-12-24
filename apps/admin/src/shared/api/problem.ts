// The server adds an `errors` array of codes to ProblemDetails; the generated type omits it.
export function readProblemCodes(error: unknown): string[] | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const codes = (error as { errors?: unknown }).errors;
  return Array.isArray(codes)
    ? codes.filter((code): code is string => typeof code === 'string')
    : undefined;
}

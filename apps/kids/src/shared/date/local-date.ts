/** The date on this device as `yyyy-mm-dd`. `toISOString` would give the date in UTC. */
export function toLocalDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

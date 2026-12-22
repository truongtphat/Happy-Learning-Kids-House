export const OPEN_CHROME_ENDPOINT = 'remote-debugging://chrome';

const ATTACH_FLAG = '--attach';

export function attachEndpoint(args: string[]): string | null {
  const argument = args.find((arg) => arg === ATTACH_FLAG || arg.startsWith(`${ATTACH_FLAG}=`));
  if (!argument) return null;
  return argument.slice(ATTACH_FLAG.length + 1) || OPEN_CHROME_ENDPOINT;
}

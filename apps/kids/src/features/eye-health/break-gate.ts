type Settle = () => Promise<void>;

let settle: Settle | undefined;

/** A screen that must finish something first, such as a stroke, before the break covers it. */
export function setBreakGate(next: Settle | undefined): void {
  settle = next;
}

export function passBreakGate(startBreak: () => void): void {
  if (!settle) startBreak();
  // A problem there never cancels the break.
  else void settle().then(startBreak, startBreak);
}

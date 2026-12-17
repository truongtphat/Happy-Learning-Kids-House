export type GateChallenge = { a: number; b: number; answer: number };

const MIN_FACTOR = 6;
const MAX_FACTOR = 9;

// `random` returns a value in [0, 1), like Math.random.
export function createGateChallenge(random: () => number): GateChallenge {
  const span = MAX_FACTOR - MIN_FACTOR + 1;
  const a = MIN_FACTOR + Math.floor(random() * span);
  const b = MIN_FACTOR + Math.floor(random() * span);
  return { a, b, answer: a * b };
}

export function checkGateAnswer(challenge: GateChallenge, input: string): boolean {
  const trimmed = input.trim();
  return /^\d+$/.test(trimmed) && Number(trimmed) === challenge.answer;
}

import { getSetting, setSetting } from '../progress/progress-store';

const rewardsKey = (childId: string) => `rewards:${childId}`;

export async function getEarnedRewards(childId: string): Promise<string[]> {
  return parseSlugs(await getSetting(rewardsKey(childId)));
}

// Rewards are never taken back, so saving is a union with what is already stored.
export async function saveEarnedRewards(
  childId: string,
  rewards: { rewardSlug: string }[],
): Promise<void> {
  const stored = await getEarnedRewards(childId);
  const union = [...new Set([...stored, ...rewards.map((reward) => reward.rewardSlug)])];
  await setSetting(rewardsKey(childId), JSON.stringify(union));
}

function parseSlugs(raw: string | undefined): string[] {
  if (raw === undefined) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((slug): slug is string => typeof slug === 'string');
  } catch {
    return [];
  }
}

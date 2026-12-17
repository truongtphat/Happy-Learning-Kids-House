export function pickTitle(title: { en: string; vi: string }, language: string): string {
  return language === 'vi' ? title.vi : title.en;
}

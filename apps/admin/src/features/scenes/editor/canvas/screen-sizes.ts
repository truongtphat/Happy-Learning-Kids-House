/** The kids app as it is shown in the editor, in real pixels. */
export const SCREEN_SIZES = {
  wide: { width: 1366, height: 768 },
  tablet: { width: 820, height: 1180 },
  phone: { width: 390, height: 844 },
} as const;

export type ScreenSize = keyof typeof SCREEN_SIZES;
export const SCREENS = Object.keys(SCREEN_SIZES) as ScreenSize[];

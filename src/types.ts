export type DisplayMode = 'standby' | 'gallery' | 'minimal' | 'editorial' | 'horizon';

export type StandbyClockStyle = 'digital' | 'analog';

export type SceneCategory = 'all' | 'nature' | 'architecture' | 'night' | 'personal';

export type SlideInterval = 10 | 20 | 45 | 90 | 0; // 0 = manual

export interface ScreensaverScene {
  id: string;
  title: string;
  location: string;
  collection: Exclude<SceneCategory, 'all'>;
  imageUrl: string;
  fallbackGradient: string;
  caption: string;
  isPersonal?: boolean;
  kbVariant: 'a' | 'b' | 'c';
}

export interface ScreensaverSettings {
  mode: DisplayMode;
  standbyClockStyle: StandbyClockStyle;
  category: SceneCategory;
  intervalSeconds: SlideInterval;
  use24Hour: boolean;
  showSeconds: boolean;
  showDate: boolean;
  showCaption: boolean;
  kenBurns: boolean;
  pixelShift: boolean;
  nightTint: boolean;
  dimLevel: number; // 0 to 65
  shuffle: boolean;
}

export const DEFAULT_SETTINGS: ScreensaverSettings = {
  mode: 'standby',
  standbyClockStyle: 'analog',
  category: 'all',
  intervalSeconds: 20,
  use24Hour: false,
  showSeconds: true,
  showDate: true,
  showCaption: true,
  kenBurns: true,
  pixelShift: true,
  nightTint: false,
  dimLevel: 0,
  shuffle: false,
};

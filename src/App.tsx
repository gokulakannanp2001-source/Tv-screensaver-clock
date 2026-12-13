import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  SlidersHorizontal,
  Maximize,
  Minimize,
  Images,
  Trash2,
  Moon,
  Clock,
} from 'lucide-react';
import { CURATED_SCENES } from './data/scenes';
import {
  DEFAULT_SETTINGS,
  type DisplayMode,
  type ScreensaverScene,
  type ScreensaverSettings,
} from './types';
import { ClockDisplay } from './components/ClockDisplay';
import { StandbyView } from './components/StandbyView';
import { ZenHorizonCanvas } from './components/ZenHorizonCanvas';
import { SettingsDrawer } from './components/SettingsDrawer';
import { findNextSpatialElement, type NavDirection } from './utils/spatialNav';

const STORAGE_KEY = 'stillframe.tv.settings.v3';
const MODE_ORDER: DisplayMode[] = ['standby', 'gallery', 'editorial', 'horizon', 'minimal'];

function loadSettings(): ScreensaverSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ScreensaverSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const isScreensaverMode = useMemo(() => {
    try {
      return new URLSearchParams(window.location.search).get('screensaver') === '1';
    } catch {
      return false;
    }
  }, []);

  const [settings, setSettings] = useState<ScreensaverSettings>(loadSettings);
  const [personalScenes, setPersonalScenes] = useState<ScreensaverScene[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hudVisible, setHudVisible] = useState(false);
  const [shelfOpen, setShelfOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [now, setNow] = useState(() => new Date());
  const [pixelOffset, setPixelOffset] = useState({ x: 0, y: 0 });

  const hideTimerRef = useRef<number | null>(null);
  const prefsButtonRef = useRef<HTMLButtonElement | null>(null);
  const objectUrlsRef = useRef<string[]>([]);

  // Filtered active playlist
  const scenes = useMemo(() => {
    const combined = [...CURATED_SCENES, ...personalScenes];
    if (settings.category === 'all') return combined;
    const filtered = combined.filter((s) => s.collection === settings.category);
    return filtered.length > 0 ? filtered : CURATED_SCENES;
  }, [personalScenes, settings.category]);

  const safeIndex = scenes.length > 0 ? currentIndex % scenes.length : 0;
  const activeScene = scenes[safeIndex] ?? CURATED_SCENES[0];

  // Persist preferences locally
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  // Cleanup created object URLs on unmount
  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  // Live clock tick
  useEffect(() => {
    const tick = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(tick);
  }, []);

  // Subtle OLED burn-in pixel shift (shifts a few pixels every 60s)
  useEffect(() => {
    if (!settings.pixelShift) {
      setPixelOffset({ x: 0, y: 0 });
      return;
    }
    const shiftTimer = window.setInterval(() => {
      const rx = Math.round((Math.random() - 0.5) * 18);
      const ry = Math.round((Math.random() - 0.5) * 12);
      setPixelOffset({ x: rx, y: ry });
    }, 60_000);
    return () => window.clearInterval(shiftTimer);
  }, [settings.pixelShift]);

  // Wake HUD and schedule auto-hide after inactivity (disabled during active system screensaver)
  const wakeHud = useCallback(() => {
    if (isScreensaverMode) return;
    setHudVisible(true);
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      if (!settingsOpen && !shelfOpen) {
        setHudVisible(false);
      }
    }, 6000);
  }, [isScreensaverMode, settingsOpen, shelfOpen]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  // Keep HUD visible while drawer or shelf is open
  useEffect(() => {
    if (isScreensaverMode) return;
    if (settingsOpen || shelfOpen) {
      setHudVisible(true);
      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
      }
    }
  }, [isScreensaverMode, settingsOpen, shelfOpen]);

  const goNext = useCallback(() => {
    if (scenes.length <= 1) return;
    if (settings.shuffle) {
      let next = Math.floor(Math.random() * scenes.length);
      if (next === safeIndex) next = (next + 1) % scenes.length;
      setCurrentIndex(next);
    } else {
      setCurrentIndex((prev) => (prev + 1) % scenes.length);
    }
  }, [scenes.length, settings.shuffle, safeIndex]);

  const goPrev = useCallback(() => {
    if (scenes.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + scenes.length) % scenes.length);
  }, [scenes.length]);

  // Automatic slideshow advancement
  useEffect(() => {
    if (
      paused ||
      settings.intervalSeconds === 0 ||
      scenes.length <= 1 ||
      settings.mode === 'standby' ||
      settings.mode === 'minimal' ||
      settings.mode === 'horizon'
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      goNext();
    }, settings.intervalSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [paused, settings.intervalSeconds, settings.mode, scenes.length, goNext]);

  // Keep TV display awake using Screen Wake Lock API when available
  useEffect(() => {
    let wakeLockSentinel: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };

    const requestWakeLock = async () => {
      try {
        if (nav.wakeLock && document.visibilityState === 'visible') {
          wakeLockSentinel = await nav.wakeLock.request('screen');
        }
      } catch {
        // Ignore if not supported or denied
      }
    };

    requestWakeLock();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (wakeLockSentinel) {
        wakeLockSentinel.release().catch(() => undefined);
      }
    };
  }, []);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if blocked by iframe/browser policy
    }
  }, []);

  const updateSettings = useCallback((patch: Partial<ScreensaverSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    if (patch.category !== undefined) {
      setCurrentIndex(0);
    }
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setCurrentIndex(0);
    setPaused(false);
  }, []);

  const handleUploadPhotos = useCallback((files: FileList) => {
    const added: ScreensaverScene[] = [];
    Array.from(files).forEach((file, idx) => {
      if (!file.type.startsWith('image/')) return;
      const url = URL.createObjectURL(file);
      objectUrlsRef.current.push(url);
      const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
      const title = baseName.length > 0 ? baseName.slice(0, 38) : `Personal Photo ${idx + 1}`;
      added.push({
        id: `personal-${Date.now()}-${idx}`,
        title,
        location: 'Personal Collection',
        collection: 'personal',
        imageUrl: url,
        fallbackGradient: 'linear-gradient(155deg, #16161a 0%, #27272e 100%)',
        caption: 'Added from your device for this TV session.',
        isPersonal: true,
        kbVariant: (['a', 'b', 'c'] as const)[idx % 3],
      });
    });
    if (added.length > 0) {
      setPersonalScenes((prev) => [...prev, ...added]);
      setSettings((prev) => ({ ...prev, category: 'personal', mode: prev.mode === 'minimal' ? 'gallery' : prev.mode }));
      setCurrentIndex(0);
    }
  }, []);

  const removePersonalScene = useCallback((id: string) => {
    setPersonalScenes((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (next.length === 0) {
        setSettings((s) => (s.category === 'personal' ? { ...s, category: 'all' } : s));
      }
      return next;
    });
  }, []);

  const cycleMode = useCallback(() => {
    setSettings((prev) => {
      const idx = MODE_ORDER.indexOf(prev.mode);
      return { ...prev, mode: MODE_ORDER[(idx + 1) % MODE_ORDER.length] };
    });
  }, []);

  // Android TV D-pad & Keyboard remote controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Allow native interaction inside range inputs or buttons when drawer is open
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === 'Escape' || e.key === 'Backspace') {
        if (settingsOpen) {
          e.preventDefault();
          setSettingsOpen(false);
          return;
        }
        if (shelfOpen) {
          e.preventDefault();
          setShelfOpen(false);
          return;
        }
        if (hudVisible) {
          setHudVisible(false);
        }
        return;
      }

      if (settingsOpen) return;

      wakeHud();

      const getHudButtons = () =>
        Array.from(
          document.querySelectorAll<HTMLElement>(
            'header button:not([disabled]), [data-tv-dock] button:not([disabled])'
          )
        ).filter((el) => el.offsetParent !== null);

      // When the HUD is visible, use 2D spatial D-pad navigation so Up/Down jumps between top bar and bottom dock
      if (hudVisible && (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        const items = getHudButtons();
        if (items.length > 0) {
          const activeEl = document.activeElement as HTMLElement | null;
          const isInsideHud = Boolean(activeEl && items.includes(activeEl));

          if (isInsideHud || shelfOpen || settings.mode === 'standby' || settings.mode === 'minimal' || settings.mode === 'horizon') {
            e.preventDefault();
            const direction: NavDirection =
              e.key === 'ArrowUp'
                ? 'up'
                : e.key === 'ArrowDown'
                  ? 'down'
                  : e.key === 'ArrowLeft'
                    ? 'left'
                    : 'right';
            const nextEl = findNextSpatialElement(activeEl, direction, items);
            if (nextEl) {
              nextEl.focus();
              nextEl.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
            }
            return;
          }
        }
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (settings.mode === 'gallery' || settings.mode === 'editorial') {
          setShelfOpen(true);
        } else {
          setSettingsOpen(true);
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setShelfOpen(false);
      } else if (e.key === 'Enter' && !hudVisible && tag !== 'BUTTON') {
        e.preventDefault();
        wakeHud();
        window.setTimeout(() => prefsButtonRef.current?.focus(), 60);
      } else if (e.key === 'ContextMenu' || e.key.toLowerCase() === 's') {
        e.preventDefault();
        setSettingsOpen(true);
      } else if ((e.key === ' ' || e.key.toLowerCase() === 'p') && tag !== 'BUTTON') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        cycleMode();
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setSettings((prev) => ({ ...prev, nightTint: !prev.nightTint }));
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        setSettings((prev) => ({
          ...prev,
          standbyClockStyle: prev.standbyClockStyle === 'analog' ? 'digital' : 'analog',
        }));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, shelfOpen, hudVisible, settings.mode, wakeHud, goNext, goPrev, toggleFullscreen, cycleMode]);

  const markImageFailed = useCallback((id: string) => {
    setFailedImages((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);

  const kbClass = settings.kenBurns
    ? activeScene.kbVariant === 'a'
      ? 'animate-kb-a'
      : activeScene.kbVariant === 'b'
        ? 'animate-kb-b'
        : 'animate-kb-c'
    : '';

  const showPhotographyMode = settings.mode === 'gallery' || settings.mode === 'editorial';

  return (
    <main
      className="relative w-full h-full bg-[#000000] text-[#f4f3ef] overflow-hidden"
      onMouseMove={wakeHud}
      onTouchStart={wakeHud}
      onClick={(e) => {
        // Clicking empty ambient canvas toggles HUD visibility gently
        if (e.target === e.currentTarget) {
          setHudVisible((prev) => !prev);
        }
      }}
    >
      {/* MODE 0: Apple iOS StandBy Clock & Calendar */}
      {settings.mode === 'standby' && (
        <StandbyView
          now={now}
          use24Hour={settings.use24Hour}
          showSeconds={settings.showSeconds}
          nightTint={settings.nightTint}
          clockStyle={settings.standbyClockStyle}
          offsetX={pixelOffset.x}
          offsetY={pixelOffset.y}
        />
      )}

      {/* MODE 1: Full-Bleed Gallery */}
      {settings.mode === 'gallery' && (
        <div className="absolute inset-0">
          {scenes.map((scene, idx) => {
            const isActive = idx === safeIndex;
            const isFailed = Boolean(failedImages[scene.id]);
            return (
              <div
                key={scene.id}
                aria-hidden={!isActive}
                className={`absolute inset-0 transition-opacity duration-[1600ms] ease-out ${
                  isActive ? 'opacity-100 z-0' : 'opacity-0 pointer-events-none z-0'
                }`}
                style={{ background: scene.fallbackGradient }}
              >
                {!isFailed && (
                  <img
                    src={scene.imageUrl}
                    alt={`${scene.title} — ${scene.location}`}
                    referrerPolicy="no-referrer"
                    onError={() => markImageFailed(scene.id)}
                    className={`w-full h-full object-cover will-change-transform ${
                      isActive ? kbClass : ''
                    }`}
                  />
                )}
              </div>
            );
          })}

          {/* Measured contrast scrim for bottom clock & caption readability */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-t from-black/78 via-black/18 to-black/22"
          />

          {/* Bottom ambient overlay: Clock left, scene info right (TV overscan-safe) */}
          <div
            className={`absolute inset-x-0 z-20 px-[5vw] transition-all duration-500 ease-out flex flex-col md:flex-row md:items-end md:justify-between gap-6 pointer-events-none ${
              hudVisible ? 'bottom-28 md:bottom-32' : 'bottom-[5.5vh]'
            }`}
          >
            <ClockDisplay
              now={now}
              use24Hour={settings.use24Hour}
              showSeconds={settings.showSeconds}
              showDate={settings.showDate}
              variant="gallery"
              offsetX={pixelOffset.x}
              offsetY={pixelOffset.y}
            />

            {settings.showCaption && (
              <div
                className="max-w-md md:text-right transition-transform duration-[1800ms] ease-out"
                style={{
                  transform: `translate3d(${Math.round(pixelOffset.x * 0.5)}px, ${Math.round(pixelOffset.y * 0.5)}px, 0)`,
                }}
              >
                <p className="font-display text-2xl md:text-3xl font-medium tracking-tight text-[#f4f3ef] drop-shadow-[0_2px_14px_rgba(0,0,0,0.7)]">
                  {activeScene.title}
                </p>
                <p className="mt-1.5 text-sm md:text-lg text-[#f4f3ef]/80 flex md:justify-end items-center gap-2.5 drop-shadow-[0_1px_10px_rgba(0,0,0,0.7)]">
                  <span>{activeScene.location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{activeScene.collection}</span>
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 2: OLED Minimal Clock */}
      {settings.mode === 'minimal' && (
        <div className="absolute inset-0 bg-[#000000] flex items-center justify-center px-6">
          <ClockDisplay
            now={now}
            use24Hour={settings.use24Hour}
            showSeconds={settings.showSeconds}
            showDate={settings.showDate}
            variant="minimal"
            offsetX={pixelOffset.x * 1.4}
            offsetY={pixelOffset.y * 1.4}
          />
        </div>
      )}

      {/* MODE 3: Editorial Split Frame (TV overscan-safe) */}
      {settings.mode === 'editorial' && (
        <div className="absolute inset-0 bg-[#000000] grid grid-cols-1 lg:grid-cols-12 items-center px-[5vw] py-[5vh] gap-10 lg:gap-16">
          <div className="lg:col-span-5 flex flex-col justify-between space-y-12">
            <div className="space-y-2.5">
              <p className="font-display text-xl font-medium tracking-tight text-[#f4f3ef]/90">
                Stillframe
              </p>
              <div className="h-px w-14 bg-[#e6b35a]/75" aria-hidden="true" />
            </div>

            <ClockDisplay
              now={now}
              use24Hour={settings.use24Hour}
              showSeconds={settings.showSeconds}
              showDate={settings.showDate}
              variant="editorial"
              offsetX={Math.round(pixelOffset.x * 0.5)}
              offsetY={Math.round(pixelOffset.y * 0.5)}
            />

            {settings.showCaption && (
              <div className="pt-7 border-t border-white/10 max-w-lg space-y-2.5">
                <h2 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-[#f4f3ef]">
                  {activeScene.title}
                </h2>
                <p className="text-sm md:text-base text-[#f4f3ef]/65 flex items-center gap-2.5">
                  <span>{activeScene.location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{activeScene.collection}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums font-mono">
                    {safeIndex + 1} / {scenes.length}
                  </span>
                </p>
                <p className="text-base md:text-lg leading-relaxed text-[#f4f3ef]/75 pt-1">
                  {activeScene.caption}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 relative w-full aspect-video rounded-xl overflow-hidden bg-[#121215] border border-white/10 shadow-2xl">
            {scenes.map((scene, idx) => {
              const isActive = idx === safeIndex;
              const isFailed = Boolean(failedImages[scene.id]);
              return (
                <div
                  key={scene.id}
                  aria-hidden={!isActive}
                  className={`absolute inset-0 transition-opacity duration-[1400ms] ease-out ${
                    isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                  style={{ background: scene.fallbackGradient }}
                >
                  {!isFailed && (
                    <img
                      src={scene.imageUrl}
                      alt={`${scene.title} — ${scene.location}`}
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed(scene.id)}
                      className={`w-full h-full object-cover ${isActive ? kbClass : ''}`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODE 4: Zen Horizon Procedural Canvas */}
      {settings.mode === 'horizon' && (
        <div className="absolute inset-0">
          <ZenHorizonCanvas />
          <div className="relative z-10 w-full h-full flex items-center justify-center px-6 pb-20">
            <ClockDisplay
              now={now}
              use24Hour={settings.use24Hour}
              showSeconds={settings.showSeconds}
              showDate={settings.showDate}
              variant="horizon"
              offsetX={pixelOffset.x}
              offsetY={pixelOffset.y}
            />
          </div>
        </div>
      )}

      {/* Ambient Night Dimming Layer */}
      {settings.dimLevel > 0 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-30 pointer-events-none bg-black transition-opacity duration-300"
          style={{ opacity: settings.dimLevel / 100 }}
        />
      )}

      {/* Subtle Top Bar (hidden when screensaver starts; never shown in system DreamService) */}
      {!isScreensaverMode && (
      <header
        className={`fixed top-0 inset-x-0 z-40 px-[5vw] py-[4vh] flex items-center justify-between gap-8 transition-all duration-300 ${
          hudVisible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 -translate-y-3 pointer-events-none'
        }`}
      >
        <span className="font-display text-2xl font-medium tracking-tight text-[#f4f3ef] whitespace-nowrap shrink-0 drop-shadow-[0_1px_12px_rgba(0,0,0,0.65)]">
          Stillframe
        </span>

        <nav className="flex items-center gap-4 md:gap-7 text-xs md:text-base text-[#f4f3ef]/75 overflow-x-auto no-scrollbar">
          {MODE_ORDER.map((mode) => {
            const label =
              mode === 'standby'
                ? 'StandBy'
                : mode === 'gallery'
                  ? 'Gallery'
                  : mode === 'editorial'
                    ? 'Editorial'
                    : mode === 'horizon'
                      ? 'Horizon'
                      : 'OLED';
            const active = settings.mode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => updateSettings({ mode })}
                className={`whitespace-nowrap shrink-0 pb-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#f4f3ef] border-b-2 border-[#e6b35a]'
                    : 'text-[#f4f3ef]/65 hover:text-[#f4f3ef]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>

        <button
          ref={prefsButtonRef}
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="h-12 px-5 rounded-lg bg-[#101013]/85 hover:bg-[#1a1a1f] border border-white/15 backdrop-blur-md text-sm md:text-base font-medium text-[#f4f3ef] inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#e6b35a]" />
          Preferences
        </button>
      </header>
      )}

      {/* Auto-Hiding Bottom TV Control Dock + Scene Shelf (overscan-safe) */}
      {!isScreensaverMode && (
      <div
        data-tv-dock="true"
        className={`fixed bottom-0 inset-x-0 z-40 transition-all duration-300 ${
          hudVisible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        {/* Expandable TV Scene Shelf */}
        {shelfOpen && showPhotographyMode && (
          <div className="px-[5vw] pb-5">
            <div className="bg-[#0d0d10]/92 backdrop-blur-xl border border-white/15 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm md:text-base text-[#f4f3ef]/75">
                  <span className="capitalize">{settings.category}</span>
                  <span className="mx-2.5" aria-hidden="true">·</span>
                  <span className="tabular-nums">{scenes.length} scenes</span>
                </p>
                <button
                  type="button"
                  onClick={() => setShelfOpen(false)}
                  className="text-sm text-[#f4f3ef]/70 hover:text-[#f4f3ef] transition-colors cursor-pointer"
                >
                  Hide shelf
                </button>
              </div>
              <div className="flex items-stretch gap-4 overflow-x-auto no-scrollbar pb-1">
                {scenes.map((scene, idx) => {
                  const active = idx === safeIndex;
                  const isFailed = Boolean(failedImages[scene.id]);
                  return (
                    <div key={scene.id} className="relative shrink-0 w-56 md:w-64 group">
                      <button
                        type="button"
                        onClick={() => setCurrentIndex(idx)}
                        className={`w-full text-left rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                          active
                            ? 'border-[#e6b35a] scale-[1.01]'
                            : 'border-white/10 hover:border-white/35'
                        }`}
                      >
                        <div
                          className="w-full aspect-video relative overflow-hidden"
                          style={{ background: scene.fallbackGradient }}
                        >
                          {!isFailed && (
                            <img
                              src={scene.imageUrl}
                              alt={scene.title}
                              referrerPolicy="no-referrer"
                              onError={() => markImageFailed(scene.id)}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="px-3.5 py-2.5 bg-[#141418]">
                          <p className="text-sm md:text-base font-medium text-[#f4f3ef] truncate">
                            {scene.title}
                          </p>
                          <p className="text-xs md:text-sm text-[#f4f3ef]/55 truncate">
                            {scene.location}
                          </p>
                        </div>
                      </button>
                      {scene.isPersonal && (
                        <button
                          type="button"
                          onClick={() => removePersonalScene(scene.id)}
                          aria-label={`Remove ${scene.title}`}
                          className="absolute top-2 right-2 h-8 w-8 rounded-md bg-black/80 text-[#f4f3ef]/85 hover:text-red-300 flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Compact Lean-Back Bottom Control Bar */}
        <div className="px-[5vw] pb-[4vh] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-[#101013]/85 backdrop-blur-md border border-white/15 rounded-lg p-1.5">
            {showPhotographyMode && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous scene"
                  className="h-11 w-11 rounded-md flex items-center justify-center text-[#f4f3ef]/85 hover:text-[#f4f3ef] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? 'Resume slideshow' : 'Pause slideshow'}
                  className="h-11 px-4 rounded-md flex items-center gap-2 text-sm md:text-base font-medium text-[#f4f3ef] hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {paused ? (
                    <>
                      <Play className="w-4 h-4 text-[#e6b35a]" />
                      Play
                    </>
                  ) : (
                    <>
                      <Pause className="w-4 h-4" />
                      Pause
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next scene"
                  className="h-11 w-11 rounded-md flex items-center justify-center text-[#f4f3ef]/85 hover:text-[#f4f3ef] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <div className="w-px h-6 bg-white/15 mx-1" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setShelfOpen((o) => !o)}
                  className={`h-11 px-4 rounded-md flex items-center gap-2 text-sm md:text-base font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    shelfOpen
                      ? 'bg-[#e6b35a] text-[#050505]'
                      : 'text-[#f4f3ef]/90 hover:text-[#f4f3ef] hover:bg-white/10'
                  }`}
                >
                  <Images className="w-4 h-4" />
                  Scenes
                </button>
              </>
            )}

            {settings.mode === 'standby' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({
                      standbyClockStyle:
                        settings.standbyClockStyle === 'analog' ? 'digital' : 'analog',
                    })
                  }
                  className="h-11 px-4 rounded-md flex items-center gap-2 text-sm md:text-base font-medium text-[#f4f3ef]/90 hover:text-[#f4f3ef] hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Clock className="w-4 h-4 text-[#e6b35a]" />
                  {settings.standbyClockStyle === 'analog' ? 'Digital' : 'Analog'}
                </button>
                <div className="w-px h-6 bg-white/15 mx-1" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => updateSettings({ nightTint: !settings.nightTint })}
                  className={`h-11 px-4 rounded-md flex items-center gap-2 text-sm md:text-base font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    settings.nightTint
                      ? 'bg-[#ff3b30] text-[#140202]'
                      : 'text-[#f4f3ef]/90 hover:text-[#f4f3ef] hover:bg-white/10'
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  {settings.nightTint ? 'Night Red On' : 'Night Red'}
                </button>
              </>
            )}

            {!showPhotographyMode && settings.mode !== 'standby' && (
              <span className="px-4 py-2 text-sm md:text-base text-[#f4f3ef]/75 whitespace-nowrap">
                {settings.mode === 'minimal' ? 'OLED pixel-shift clock' : 'Ambient horizon canvas'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            {showPhotographyMode && (
              <span className="hidden md:inline text-sm md:text-base text-[#f4f3ef]/70 tabular-nums font-mono">
                {safeIndex + 1} / {scenes.length}
              </span>
            )}
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="h-14 px-5 rounded-lg bg-[#101013]/85 hover:bg-[#1a1a1f] border border-white/15 backdrop-blur-md text-sm md:text-base font-medium text-[#f4f3ef] inline-flex items-center gap-2.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              {isFullscreen ? (
                <>
                  <Minimize className="w-4 h-4" />
                  Exit
                </>
              ) : (
                <>
                  <Maximize className="w-4 h-4" />
                  Fullscreen
                </>
              )}
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Preferences Drawer */}
      <SettingsDrawer
        open={settingsOpen}
        onClose={() => {
          setSettingsOpen(false);
          window.setTimeout(() => prefsButtonRef.current?.focus(), 60);
        }}
        settings={settings}
        onUpdate={updateSettings}
        onReset={resetSettings}
        onUploadPhotos={handleUploadPhotos}
        personalCount={personalScenes.length}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
      />
    </main>
  );
}

import { useEffect, useRef } from 'react';
import { X, Upload, Maximize, Minimize, RotateCcw } from 'lucide-react';
import { findNextSpatialElement, type NavDirection } from '../utils/spatialNav';
import type {
  DisplayMode,
  SceneCategory,
  ScreensaverSettings,
  SlideInterval,
} from '../types';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: ScreensaverSettings;
  onUpdate: (patch: Partial<ScreensaverSettings>) => void;
  onReset: () => void;
  onUploadPhotos: (files: FileList) => void;
  personalCount: number;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

const DISPLAY_MODES: { value: DisplayMode; label: string }[] = [
  { value: 'standby', label: 'StandBy' },
  { value: 'gallery', label: 'Gallery' },
  { value: 'minimal', label: 'OLED Clock' },
  { value: 'editorial', label: 'Editorial' },
  { value: 'horizon', label: 'Horizon' },
];

const CATEGORIES: { value: SceneCategory; label: string }[] = [
  { value: 'all', label: 'All Scenes' },
  { value: 'nature', label: 'Nature' },
  { value: 'architecture', label: 'Architecture' },
  { value: 'night', label: 'Night Sky' },
  { value: 'personal', label: 'Personal' },
];

const INTERVALS: { value: SlideInterval; label: string }[] = [
  { value: 10, label: '10s' },
  { value: 20, label: '20s' },
  { value: 45, label: '45s' },
  { value: 90, label: '90s' },
  { value: 0, label: 'Manual' },
];

export function SettingsDrawer({
  open,
  onClose,
  settings,
  onUpdate,
  onReset,
  onUploadPhotos,
  personalCount,
  isFullscreen,
  onToggleFullscreen,
}: SettingsDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const panel = drawerRef.current;
    if (!panel) return;

    const getFocusable = () =>
      Array.from(
        panel.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input[type="range"]:not([disabled])'
        )
      ).filter((el) => el.offsetParent !== null);

    // Move visible TV D-pad focus into the drawer immediately when it opens
    const focusTimer = window.setTimeout(() => {
      const items = getFocusable();
      if (items[1]) {
        items[1].focus();
      } else if (items[0]) {
        items[0].focus();
      }
    }, 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key !== 'ArrowDown' &&
        e.key !== 'ArrowUp' &&
        e.key !== 'ArrowRight' &&
        e.key !== 'ArrowLeft'
      ) {
        return;
      }

      const active = document.activeElement as HTMLElement | null;
      // Allow range slider to adjust left/right natively
      if (
        active?.tagName === 'INPUT' &&
        (active as HTMLInputElement).type === 'range' &&
        (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      ) {
        return;
      }

      const items = getFocusable();
      if (items.length === 0) return;

      e.preventDefault();
      e.stopPropagation();

      const direction: NavDirection =
        e.key === 'ArrowUp'
          ? 'up'
          : e.key === 'ArrowDown'
            ? 'down'
            : e.key === 'ArrowLeft'
              ? 'left'
              : 'right';

      const nextEl = findNextSpatialElement(active, direction, items);
      if (nextEl) {
        nextEl.focus();
        nextEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Screensaver settings"
    >
      {/* Soft backdrop scrim */}
      <button
        type="button"
        aria-label="Close settings"
        onClick={onClose}
        tabIndex={-1}
        className="fixed inset-0 bg-black/75 backdrop-blur-[2px] cursor-default"
      />

      {/* Right drawer panel */}
      <aside
        ref={drawerRef}
        className="relative z-10 h-full w-full max-w-[460px] bg-[#050506] border-l border-white/10 flex flex-col"
      >
        <div className="flex items-center justify-between px-8 py-6 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-medium tracking-tight text-[#f4f3ef]">
              Preferences
            </h2>
            <p className="text-sm text-[#f4f3ef]/55 mt-0.5">
              Saved automatically on this TV
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-12 w-12 rounded-full flex items-center justify-center text-[#f4f3ef]/75 hover:text-[#f4f3ef] hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close preferences"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar px-8 py-7 space-y-8">
          {/* Display Mode */}
          <section>
            <h3 className="text-sm font-medium text-[#f4f3ef]/60 mb-3">
              Display Mode
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {DISPLAY_MODES.map((mode) => {
                const active = settings.mode === mode.value;
                return (
                  <button
                    key={mode.value}
                    type="button"
                    onClick={() => onUpdate({ mode: mode.value })}
                    className={`h-12 px-4 rounded-lg text-base font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#e6b35a] text-[#050505] border-[#e6b35a]'
                        : 'bg-white/[0.04] text-[#f4f3ef]/85 border-white/10 hover:bg-white/[0.09] hover:text-[#f4f3ef]'
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* StandBy Clock Style */}
          <section>
            <h3 className="text-sm font-medium text-[#f4f3ef]/60 mb-3">
              StandBy Clock Style
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {(['analog', 'digital'] as const).map((style) => {
                const active = settings.standbyClockStyle === style;
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() => onUpdate({ standbyClockStyle: style })}
                    className={`h-11 px-4 rounded-lg text-sm font-medium capitalize whitespace-nowrap transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#f4f3ef] text-[#050505] border-[#f4f3ef]'
                        : 'bg-white/[0.04] text-[#f4f3ef]/80 border-white/10 hover:bg-white/[0.09]'
                    }`}
                  >
                    {style}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Collection Filter */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-medium text-[#f4f3ef]/55">
                Collection
              </h3>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#e6b35a] hover:text-[#f0c77c] transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Add photos
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    onUploadPhotos(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const disabled = cat.value === 'personal' && personalCount === 0;
                const active = settings.category === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    disabled={disabled}
                    onClick={() => onUpdate({ category: cat.value })}
                    className={`h-9 px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors border ${
                      disabled
                        ? 'opacity-35 cursor-not-allowed bg-transparent text-[#f4f3ef]/50 border-white/10'
                        : active
                          ? 'bg-[#f4f3ef] text-[#050505] border-[#f4f3ef] cursor-pointer'
                          : 'bg-white/[0.04] text-[#f4f3ef]/80 border-white/10 hover:bg-white/[0.09] cursor-pointer'
                    }`}
                  >
                    {cat.label}
                    {cat.value === 'personal' && personalCount > 0
                      ? ` (${personalCount})`
                      : ''}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Slideshow Timing */}
          <section>
            <h3 className="text-xs font-medium text-[#f4f3ef]/55 mb-3">
              Slide Interval
            </h3>
            <div className="grid grid-cols-5 gap-1.5">
              {INTERVALS.map((item) => {
                const active = settings.intervalSeconds === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => onUpdate({ intervalSeconds: item.value })}
                    className={`h-10 rounded-lg text-xs font-medium tabular-nums whitespace-nowrap transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#f4f3ef] text-[#050505] border-[#f4f3ef]'
                        : 'bg-white/[0.04] text-[#f4f3ef]/75 border-white/10 hover:bg-white/[0.09]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Brightness / Dimming */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-medium text-[#f4f3ef]/55">
                Night Dimming
              </h3>
              <span className="text-xs tabular-nums text-[#f4f3ef]/80 font-mono">
                {settings.dimLevel}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={65}
              step={5}
              value={settings.dimLevel}
              onChange={(e) => onUpdate({ dimLevel: Number(e.target.value) })}
              className="ambient-slider w-full cursor-pointer"
              aria-label="Night dimming percentage"
            />
          </section>

          {/* Display Toggles */}
          <section className="space-y-1 border-t border-white/10 pt-5">
            <ToggleRow
              label="24-hour clock"
              checked={settings.use24Hour}
              onChange={(checked) => onUpdate({ use24Hour: checked })}
            />
            <ToggleRow
              label="Show seconds"
              checked={settings.showSeconds}
              onChange={(checked) => onUpdate({ showSeconds: checked })}
            />
            <ToggleRow
              label="Show date"
              checked={settings.showDate}
              onChange={(checked) => onUpdate({ showDate: checked })}
            />
            <ToggleRow
              label="Show scene caption"
              checked={settings.showCaption}
              onChange={(checked) => onUpdate({ showCaption: checked })}
            />
            <ToggleRow
              label="Slow pan & zoom"
              checked={settings.kenBurns}
              onChange={(checked) => onUpdate({ kenBurns: checked })}
            />
            <ToggleRow
              label="OLED pixel shift"
              checked={settings.pixelShift}
              onChange={(checked) => onUpdate({ pixelShift: checked })}
            />
            <ToggleRow
              label="StandBy night red tint"
              checked={settings.nightTint}
              onChange={(checked) => onUpdate({ nightTint: checked })}
            />
            <ToggleRow
              label="Shuffle order"
              checked={settings.shuffle}
              onChange={(checked) => onUpdate({ shuffle: checked })}
            />
          </section>

          {/* Remote shortcuts */}
          <section className="border-t border-white/10 pt-5">
            <h3 className="text-xs font-medium text-[#f4f3ef]/55 mb-3">
              Remote &amp; Keyboard Shortcuts
            </h3>
            <dl className="space-y-2 text-xs text-[#f4f3ef]/70">
              <div className="flex items-center justify-between">
                <dt>Previous / Next scene</dt>
                <dd className="font-mono text-[#f4f3ef]/90">← / →</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt>Show / Hide controls</dt>
                <dd className="font-mono text-[#f4f3ef]/90">↑ / ↓ / Enter</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt>Pause slideshow</dt>
                <dd className="font-mono text-[#f4f3ef]/90">P / Space</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt>Cycle display mode</dt>
                <dd className="font-mono text-[#f4f3ef]/90">M</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt>Switch Analog / Digital</dt>
                <dd className="font-mono text-[#f4f3ef]/90">C</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt>Toggle night red tint</dt>
                <dd className="font-mono text-[#f4f3ef]/90">N</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt>Toggle fullscreen</dt>
                <dd className="font-mono text-[#f4f3ef]/90">F</dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-white/10 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="flex-1 h-11 px-4 rounded-lg bg-[#f4f3ef] text-[#050505] hover:bg-white font-medium text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
          >
            {isFullscreen ? (
              <>
                <Minimize className="w-4 h-4" />
                Exit fullscreen
              </>
            ) : (
              <>
                <Maximize className="w-4 h-4" />
                Launch fullscreen
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="h-11 px-3.5 rounded-lg border border-white/15 text-[#f4f3ef]/75 hover:text-[#f4f3ef] hover:bg-white/[0.06] inline-flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer"
            title="Reset preferences to defaults"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </aside>
    </div>
  );
}

interface ToggleRowProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleRow({ label, checked, onChange }: ToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full h-11 flex items-center justify-between text-sm text-[#f4f3ef]/85 hover:text-[#f4f3ef] transition-colors cursor-pointer"
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={`relative w-10 h-6 rounded-full transition-colors duration-200 ${
          checked ? 'bg-[#e6b35a]' : 'bg-white/15'
        }`}
      >
        <span
          className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-[#050505] transition-transform duration-200 ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}

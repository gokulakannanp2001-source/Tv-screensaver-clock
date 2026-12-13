import { useMemo } from 'react';
import type { StandbyClockStyle } from '../types';
import { AnalogClockWidget } from './AnalogClockWidget';

interface StandbyViewProps {
  now: Date;
  use24Hour: boolean;
  showSeconds: boolean;
  nightTint: boolean;
  clockStyle: StandbyClockStyle;
  offsetX?: number;
  offsetY?: number;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function StandbyView({
  now,
  use24Hour,
  showSeconds,
  nightTint,
  clockStyle,
  offsetX = 0,
  offsetY = 0,
}: StandbyViewProps) {
  const rawHours = now.getHours();
  const period = rawHours >= 12 ? 'PM' : 'AM';
  const displayHours = use24Hour
    ? String(rawHours).padStart(2, '0')
    : String(rawHours % 12 || 12);
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  const weekdayShort = now.toLocaleDateString(undefined, { weekday: 'short' });
  const weekdayLong = now.toLocaleDateString(undefined, { weekday: 'long' });
  const monthLong = now.toLocaleDateString(undefined, { month: 'long' });
  const year = now.getFullYear();
  const todayDate = now.getDate();

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(year, now.getMonth(), 1).getDay();
    const daysInMonth = new Date(year, now.getMonth() + 1, 0).getDate();
    const cells: Array<number | null> = [];

    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(d);
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    return cells;
  }, [year, now.getMonth()]);

  const shiftStyle =
    offsetX !== 0 || offsetY !== 0
      ? { transform: `translate3d(${offsetX}px, ${offsetY}px, 0)` }
      : undefined;

  const accentColor = nightTint ? 'text-[#ff3b30]' : 'text-[#ff453a]';
  const primaryText = nightTint ? 'text-[#ff453a]/90' : 'text-[#f5f5f7]';
  const mutedText = nightTint ? 'text-[#ff3b30]/45' : 'text-[#f5f5f7]/45';
  const cardSurface = nightTint
    ? 'bg-[#000000] border-[#ff3b30]/22'
    : 'bg-[#000000] border-white/[0.08]';
  const todayBg = nightTint
    ? 'bg-[#ff3b30] text-[#140202]'
    : 'bg-[#ff453a] text-[#ffffff]';
  const dividerColor = nightTint ? 'bg-[#ff3b30]/22' : 'bg-white/[0.1]';
  const secondProgress = (now.getSeconds() / 59) * 100;

  return (
    <div className="absolute inset-0 bg-[#000000] flex items-center justify-center px-[3vw] py-[4vh]">
      {/* Always side-by-side 16:9 TV StandBy dual-widget layout */}
      <div
        className="w-full max-w-[1640px] grid grid-cols-2 items-center gap-[clamp(1rem,3.5vw,4rem)] transition-transform duration-[1800ms] ease-out"
        style={shiftStyle}
      >
        {/* LEFT WIDGET: Apple StandBy Analog Dial or Digital Clock */}
        {clockStyle === 'analog' ? (
          <section
            aria-label="Analog clock"
            className="flex items-center justify-center min-w-0"
          >
            <AnalogClockWidget
              now={now}
              nightTint={nightTint}
              showSeconds={showSeconds}
            />
          </section>
        ) : (
          <section
            aria-label="Digital clock"
            className="flex flex-col items-center justify-center min-w-0"
          >
            <div className="flex items-center gap-[clamp(0.4rem,1vw,0.9rem)] mb-[clamp(0.4rem,1.4vh,1.25rem)]">
              <span
                className={`font-display font-semibold tracking-wide text-[clamp(0.85rem,2vw,1.9rem)] ${accentColor}`}
              >
                <span className="hidden md:inline">{weekdayLong}</span>
                <span className="md:hidden">{weekdayShort}</span>
              </span>
              {!use24Hour && (
                <>
                  <span className={`text-[clamp(0.8rem,1.6vw,1.5rem)] ${mutedText}`} aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={`font-display font-medium tracking-[0.14em] text-[clamp(0.8rem,1.7vw,1.6rem)] ${mutedText}`}
                  >
                    {period}
                  </span>
                </>
              )}
            </div>

            <div
              className={`font-display font-semibold tabular-nums leading-[0.88] tracking-[-0.04em] flex items-baseline whitespace-nowrap ${primaryText}`}
            >
              <span className="text-[clamp(3.2rem,11.5vw,13.5rem)]">{displayHours}</span>
              <span
                className={`text-[clamp(2.6rem,9.5vw,11rem)] px-[0.06em] leading-none transition-opacity duration-500 ${
                  now.getSeconds() % 2 === 0 ? 'opacity-100' : 'opacity-40'
                } ${nightTint ? 'text-[#ff3b30]/80' : 'text-[#f5f5f7]/75'}`}
              >
                :
              </span>
              <span className="text-[clamp(3.2rem,11.5vw,13.5rem)]">{minutes}</span>
            </div>

            {/* Seconds progress bar & date */}
            <div className="mt-[clamp(0.75rem,2.4vh,2.2rem)] w-[82%] max-w-[420px]">
              {showSeconds ? (
                <div className="flex items-center gap-[clamp(0.5rem,1.2vw,1rem)]">
                  <span
                    className={`font-display font-medium tabular-nums text-[clamp(0.9rem,2vw,1.8rem)] ${accentColor}`}
                  >
                    {seconds}
                  </span>
                  <div className={`flex-1 h-1.5 rounded-full overflow-hidden ${dividerColor}`}>
                    <div
                      className={`h-full rounded-full transition-all duration-700 ease-linear ${
                        nightTint ? 'bg-[#ff3b30]' : 'bg-[#ff453a]'
                      }`}
                      style={{ width: `${secondProgress}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className={`h-px w-full ${dividerColor}`} />
              )}
              <p
                className={`mt-[clamp(0.45rem,1.3vh,1.1rem)] text-[clamp(0.78rem,1.5vw,1.35rem)] font-normal tracking-wide text-center truncate ${mutedText}`}
              >
                {monthLong} {todayDate}, {year}
              </p>
            </div>
          </section>
        )}

        {/* RIGHT WIDGET: iOS StandBy Monthly Calendar Card */}
        <section
          aria-label="Monthly calendar"
          className={`w-full rounded-[clamp(18px,2.4vw,34px)] border p-[clamp(1rem,3vw,2.75rem)] transition-colors duration-300 ${cardSurface}`}
        >
          {/* Calendar Header */}
          <div className="flex items-baseline justify-between mb-[clamp(0.6rem,2vh,1.85rem)]">
            <h2
              className={`font-display font-semibold tracking-tight text-[clamp(1.1rem,2.6vw,2.6rem)] ${accentColor}`}
            >
              {monthLong}
            </h2>
            <span
              className={`font-display font-medium tabular-nums text-[clamp(0.95rem,2vw,1.9rem)] ${mutedText}`}
            >
              {year}
            </span>
          </div>

          {/* Weekday Row */}
          <div className="grid grid-cols-7 mb-[clamp(0.3rem,1vh,0.85rem)]">
            {WEEKDAYS.map((day, idx) => (
              <div
                key={`${day}-${idx}`}
                className={`text-center font-display font-semibold tracking-wider text-[clamp(0.65rem,1.2vw,1.1rem)] ${
                  idx === 0 || idx === 6
                    ? mutedText
                    : nightTint
                      ? 'text-[#ff3b30]/70'
                      : 'text-[#f5f5f7]/60'
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Day Grid */}
          <div className="grid grid-cols-7 gap-y-[clamp(0.2rem,0.9vh,0.75rem)]">
            {calendarCells.map((day, idx) => {
              if (day === null) {
                return (
                  <div
                    key={`empty-${idx}`}
                    aria-hidden="true"
                    className="aspect-square flex items-center justify-center"
                  />
                );
              }
              const isToday = day === todayDate;
              const isWeekend = idx % 7 === 0 || idx % 7 === 6;

              return (
                <div
                  key={`day-${day}`}
                  className="aspect-square flex items-center justify-center"
                >
                  <span
                    aria-current={isToday ? 'date' : undefined}
                    className={`inline-flex items-center justify-center w-[84%] h-[84%] max-w-16 max-h-16 rounded-full font-display tabular-nums text-[clamp(0.72rem,1.75vw,1.65rem)] transition-colors ${
                      isToday
                        ? `${todayBg} font-semibold shadow-sm`
                        : isWeekend
                          ? `${mutedText} font-normal`
                          : `${primaryText} font-medium`
                    }`}
                  >
                    {day}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

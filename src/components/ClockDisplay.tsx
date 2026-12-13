interface ClockDisplayProps {
  now: Date;
  use24Hour: boolean;
  showSeconds: boolean;
  showDate: boolean;
  variant: 'gallery' | 'minimal' | 'editorial' | 'horizon';
  offsetX?: number;
  offsetY?: number;
}

export function ClockDisplay({
  now,
  use24Hour,
  showSeconds,
  showDate,
  variant,
  offsetX = 0,
  offsetY = 0,
}: ClockDisplayProps) {
  const rawHours = now.getHours();
  const period = rawHours >= 12 ? 'PM' : 'AM';
  const displayHours = use24Hour
    ? String(rawHours).padStart(2, '0')
    : String(rawHours % 12 || 12);
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  const dateText = now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const shiftStyle =
    offsetX !== 0 || offsetY !== 0
      ? { transform: `translate3d(${offsetX}px, ${offsetY}px, 0)` }
      : undefined;

  if (variant === 'minimal') {
    return (
      <div
        className="transition-transform duration-[1800ms] ease-out text-center"
        style={shiftStyle}
      >
        <div className="flex items-baseline justify-center gap-3 md:gap-6 font-display tabular-nums leading-none tracking-tight text-[#f4f3ef]">
          <span className="font-light text-[clamp(6rem,22vw,19rem)]">
            {displayHours}:{minutes}
          </span>
          {(showSeconds || !use24Hour) && (
            <div className="flex flex-col items-start justify-end pb-[0.14em] gap-1.5 text-[#f4f3ef]/65">
              {showSeconds && (
                <span className="font-light text-[clamp(2rem,4.8vw,4.4rem)] leading-none">
                  {seconds}
                </span>
              )}
              {!use24Hour && (
                <span className="font-sans text-[clamp(1rem,1.8vw,1.6rem)] font-medium tracking-[0.18em] text-[#e6b35a]">
                  {period}
                </span>
              )}
            </div>
          )}
        </div>
        {showDate && (
          <div className="mt-7 flex items-center justify-center gap-3 text-lg md:text-2xl font-normal tracking-wide text-[#f4f3ef]/65">
            <span>{dateText}</span>
          </div>
        )}
      </div>
    );
  }

  if (variant === 'horizon') {
    return (
      <div
        className="transition-transform duration-[1800ms] ease-out text-center"
        style={shiftStyle}
      >
        <div className="flex items-baseline justify-center gap-4 font-display tabular-nums leading-none tracking-tight text-[#f4f3ef] drop-shadow-[0_6px_30px_rgba(0,0,0,0.5)]">
          <span className="font-light text-[clamp(5rem,16vw,13.5rem)]">
            {displayHours}:{minutes}
          </span>
          {showSeconds && (
            <span className="font-light text-[clamp(1.8rem,4vw,3.4rem)] text-[#f4f3ef]/70">
              {seconds}
            </span>
          )}
          {!use24Hour && (
            <span className="font-sans text-[clamp(1rem,1.8vw,1.5rem)] font-medium tracking-[0.16em] text-[#e6b35a]">
              {period}
            </span>
          )}
        </div>
        {showDate && (
          <p className="mt-5 text-lg md:text-2xl font-normal tracking-wide text-[#f4f3ef]/85">
            {dateText}
          </p>
        )}
      </div>
    );
  }

  if (variant === 'editorial') {
    return (
      <div
        className="transition-transform duration-[1800ms] ease-out"
        style={shiftStyle}
      >
        <div className="flex items-baseline gap-3.5 font-display tabular-nums leading-[0.9] tracking-tight text-[#f4f3ef]">
          <span className="font-light text-[clamp(4.5rem,10.5vw,10rem)]">
            {displayHours}:{minutes}
          </span>
          {showSeconds && (
            <span className="font-light text-[clamp(1.6rem,3vw,2.75rem)] text-[#f4f3ef]/60">
              {seconds}
            </span>
          )}
          {!use24Hour && (
            <span className="font-sans text-sm md:text-lg font-medium tracking-[0.16em] text-[#e6b35a]">
              {period}
            </span>
          )}
        </div>
        {showDate && (
          <p className="mt-5 text-lg md:text-2xl font-normal text-[#f4f3ef]/80">
            {dateText}
          </p>
        )}
      </div>
    );
  }

  // Default: gallery bottom-left corner clock (calibrated for 10-foot TV viewing)
  return (
    <div
      className="transition-transform duration-[1800ms] ease-out"
      style={shiftStyle}
    >
      <div className="flex items-baseline gap-3 font-display tabular-nums leading-none tracking-tight text-[#f4f3ef] drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)]">
        <span className="font-light text-[clamp(4.4rem,9.5vw,8.75rem)]">
          {displayHours}:{minutes}
        </span>
        {showSeconds && (
          <span className="font-light text-[clamp(1.6rem,2.8vw,2.5rem)] text-[#f4f3ef]/75">
            {seconds}
          </span>
        )}
        {!use24Hour && (
          <span className="font-sans text-sm md:text-lg font-medium tracking-[0.16em] text-[#e6b35a] drop-shadow-none">
            {period}
          </span>
        )}
      </div>
      {showDate && (
        <p className="mt-3 text-base md:text-2xl font-normal tracking-wide text-[#f4f3ef]/90 drop-shadow-[0_2px_14px_rgba(0,0,0,0.7)]">
          {dateText}
        </p>
      )}
    </div>
  );
}

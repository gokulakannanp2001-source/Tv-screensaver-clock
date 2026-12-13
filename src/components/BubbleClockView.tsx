interface BubbleClockViewProps {
  now: Date;
  use24Hour: boolean;
  nightTint: boolean;
  offsetX?: number;
  offsetY?: number;
}

export function BubbleClockView({
  now,
  use24Hour,
  nightTint,
  offsetX = 0,
  offsetY = 0,
}: BubbleClockViewProps) {
  const rawHours = now.getHours();
  const displayHours = use24Hour
    ? String(rawHours).padStart(2, '0')
    : String(rawHours % 12 || 12);
  const minutes = String(now.getMinutes()).padStart(2, '0');

  const hourChars = displayHours.split('');
  const minuteChars = minutes.split('');

  const colonBlink = now.getSeconds() % 2 === 0;

  const palette = nightTint
    ? {
        h1: '#e11d48',
        h2: '#f43f5e',
        m1: '#be123c',
        m2: '#ff3b30',
        dot: 'rgba(255, 59, 48, 0.58)',
      }
    : {
        h1: '#f778b9', // vibrant soft pink
        h2: '#ff85b3', // warm rose pink
        m1: '#9b82ff', // periwinkle lavender
        m2: '#c026d3', // bold magenta violet
        dot: 'rgba(226, 224, 236, 0.65)', // translucent frosted colon circles
      };

  const shiftStyle =
    offsetX !== 0 || offsetY !== 0
      ? { transform: `translate3d(${offsetX}px, ${offsetY}px, 0)` }
      : undefined;

  const isTwoDigitHour = hourChars.length === 2;
  // Sized aggressively to fill a 16:9 TV screen edge-to-edge while staying within viewport height
  const digitSizeClass = isTwoDigitHour
    ? 'text-[min(32vw,68vh)]'
    : 'text-[min(38vw,74vh)]';

  const dotSize = isTwoDigitHour ? 'min(7.2vw, 15vh)' : 'min(8.5vw, 17vh)';

  return (
    <div className="absolute inset-0 bg-[#000000] flex items-center justify-center overflow-hidden px-[1.5vw]">
      <div
        className="flex items-center justify-center select-none transition-transform duration-[1800ms] ease-out"
        style={{
          ...shiftStyle,
          fontFamily: '"Fredoka", "Outfit", ui-rounded, sans-serif',
        }}
        aria-label={`Time ${displayHours}:${minutes}`}
      >
        {/* Hours */}
        <div className="flex items-center -mr-[0.07em]">
          {hourChars.map((ch, idx) => {
            const isFirst = idx === 0;
            const rotate = isTwoDigitHour
              ? isFirst
                ? '-5deg'
                : '4deg'
              : '-4deg';
            const translateY = isTwoDigitHour
              ? isFirst
                ? '-0.025em'
                : '0.03em'
              : '0.01em';
            const color = isFirst ? palette.h1 : palette.h2;

            return (
              <span
                key={`h-${idx}`}
                className={`inline-block font-bold leading-[0.8] tracking-[-0.05em] ${digitSizeClass} transition-colors duration-300 ${
                  idx > 0 ? '-ml-[0.075em]' : ''
                }`}
                style={{
                  color,
                  transform: `translateY(${translateY}) rotate(${rotate})`,
                  zIndex: isFirst ? 2 : 1,
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>

        {/* Frosted overlapping circular colon dots */}
        <div
          aria-hidden="true"
          className="relative flex flex-col items-center justify-center mx-[-0.03em] z-20 transition-opacity duration-500"
          style={{
            gap: isTwoDigitHour ? 'min(4vw, 8.5vh)' : 'min(4.8vw, 10vh)',
            opacity: colonBlink ? 1 : 0.42,
            transform: 'translateY(-0.01em)',
          }}
        >
          <span
            className="block rounded-full backdrop-blur-[2px]"
            style={{
              width: dotSize,
              height: dotSize,
              backgroundColor: palette.dot,
              transform: 'translateX(-0.1em)',
              mixBlendMode: 'screen',
            }}
          />
          <span
            className="block rounded-full backdrop-blur-[2px]"
            style={{
              width: dotSize,
              height: dotSize,
              backgroundColor: palette.dot,
              transform: 'translateX(0.18em)',
              mixBlendMode: 'screen',
            }}
          />
        </div>

        {/* Minutes */}
        <div className="flex items-center -ml-[0.07em]">
          {minuteChars.map((ch, idx) => {
            const isFirst = idx === 0;
            const rotate = isFirst ? '5deg' : '-4deg';
            const translateY = isFirst ? '0.025em' : '-0.025em';
            const color = isFirst ? palette.m1 : palette.m2;

            return (
              <span
                key={`m-${idx}`}
                className={`inline-block font-bold leading-[0.8] tracking-[-0.05em] ${digitSizeClass} transition-colors duration-300 ${
                  isFirst ? 'z-10' : '-ml-[0.06em] z-0'
                }`}
                style={{
                  color,
                  transform: `translateY(${translateY}) rotate(${rotate})`,
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';

interface SquareAnalogClockProps {
  now: Date;
  nightTint: boolean;
  showSeconds: boolean;
}

/**
 * Projects a ray at `angleDeg` (0 = 12 o'clock, clockwise) from the center (160,160)
 * onto a square of half-size `half`. Returns the outer intersection point (x, y).
 */
function pointOnSquare(angleDeg: number, half: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  const scale = absX > absY ? half / absX : half / absY;
  return {
    x: 160 + dx * scale,
    y: 160 + dy * scale,
  };
}

export function SquareAnalogClock({
  now,
  nightTint,
  showSeconds,
}: SquareAnalogClockProps) {
  const [smoothMs, setSmoothMs] = useState(() => Date.now());

  useEffect(() => {
    if (!showSeconds) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let rafId = 0;
    const tick = () => {
      setSmoothMs(Date.now());
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [showSeconds]);

  const current = showSeconds ? new Date(smoothMs) : now;
  const ms = current.getMilliseconds();
  const sec = current.getSeconds() + ms / 1000;
  const min = current.getMinutes() + sec / 60;
  const hr = (current.getHours() % 12) + min / 60;

  const secondAngle = sec * 6;
  const minuteAngle = min * 6;
  const hourAngle = hr * 30;

  const primaryColor = nightTint ? '#ff3b30' : '#f5f5f7';
  const minorTickColor = nightTint ? 'rgba(255, 59, 48, 0.55)' : 'rgba(245, 245, 247, 0.72)';
  const secondHandColor = nightTint ? '#ff3b30' : '#f5c041';

  return (
    <div className="relative w-full aspect-square max-w-[min(43vw,76vh)] mx-auto flex items-center justify-center">
      <svg
        viewBox="0 0 320 320"
        className="w-full h-full select-none overflow-visible"
        role="img"
        aria-label={`Analog clock showing ${current.toLocaleTimeString()}`}
      >
        {/* 60 radial ticks projected cleanly onto a square perimeter (matching Apple StandBy dial) */}
        {Array.from({ length: 60 }, (_, i) => {
          const isHour = i % 5 === 0;
          const angle = i * 6;
          const outer = pointOnSquare(angle, 150);
          const innerHalf = isHour ? 118 : 134;
          const inner = pointOnSquare(angle, innerHalf);

          return (
            <line
              key={i}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke={isHour ? primaryColor : minorTickColor}
              strokeWidth={isHour ? '3.4' : '1.8'}
              strokeLinecap="round"
            />
          );
        })}

        {/* Bold 12 / 3 / 6 / 9 numerals only */}
        {[
          { label: '12', x: 160, y: 78 },
          { label: '3', x: 244, y: 160 },
          { label: '6', x: 160, y: 242 },
          { label: '9', x: 76, y: 160 },
        ].map(({ label, x, y }) => (
          <text
            key={label}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            fill={primaryColor}
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '42px',
              fontWeight: 500,
              letterSpacing: '-0.03em',
            }}
          >
            {label}
          </text>
        ))}

        {/* Hour hand (Apple rounded baton with thin stem) */}
        <g transform={`rotate(${hourAngle} 160 160)`}>
          <line
            x1="160"
            y1="160"
            x2="160"
            y2="132"
            stroke={primaryColor}
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          <line
            x1="160"
            y1="132"
            x2="160"
            y2="82"
            stroke={primaryColor}
            strokeWidth="12"
            strokeLinecap="round"
          />
        </g>

        {/* Minute hand (Apple rounded baton with thin stem) */}
        <g transform={`rotate(${minuteAngle} 160 160)`}>
          <line
            x1="160"
            y1="160"
            x2="160"
            y2="130"
            stroke={primaryColor}
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          <line
            x1="160"
            y1="130"
            x2="160"
            y2="40"
            stroke={primaryColor}
            strokeWidth="10"
            strokeLinecap="round"
          />
        </g>

        {/* Center cap */}
        <circle cx="160" cy="160" r="8" fill={primaryColor} />

        {/* Warm yellow-gold sweeping seconds hand */}
        {showSeconds && (
          <g transform={`rotate(${secondAngle} 160 160)`}>
            <line
              x1="160"
              y1="186"
              x2="160"
              y2="24"
              stroke={secondHandColor}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <circle cx="160" cy="160" r="5.2" fill={secondHandColor} />
            <circle cx="160" cy="160" r="2.2" fill="#000000" />
          </g>
        )}

        {!showSeconds && <circle cx="160" cy="160" r="3" fill="#000000" />}
      </svg>
    </div>
  );
}

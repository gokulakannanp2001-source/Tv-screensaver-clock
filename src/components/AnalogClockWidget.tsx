import { useEffect, useState } from 'react';

interface AnalogClockWidgetProps {
  now: Date;
  nightTint: boolean;
  showSeconds: boolean;
}

const HOUR_NUMERALS = [
  { label: '12', angle: 0 },
  { label: '1', angle: 30 },
  { label: '2', angle: 60 },
  { label: '3', angle: 90 },
  { label: '4', angle: 120 },
  { label: '5', angle: 150 },
  { label: '6', angle: 180 },
  { label: '7', angle: 210 },
  { label: '8', angle: 240 },
  { label: '9', angle: 270 },
  { label: '10', angle: 300 },
  { label: '11', angle: 330 },
];

export function AnalogClockWidget({
  now,
  nightTint,
  showSeconds,
}: AnalogClockWidgetProps) {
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

  const cardSurface = nightTint
    ? 'bg-[#000000] border-[#ff3b30]/20'
    : 'bg-[#000000] border-white/[0.06]';
  const numeralColor = nightTint ? '#ff3b30' : '#f5f5f7';
  const majorTickColor = nightTint ? 'rgba(255, 59, 48, 0.94)' : 'rgba(245, 245, 247, 0.95)';
  const minorTickColor = nightTint ? 'rgba(255, 59, 48, 0.25)' : 'rgba(245, 245, 247, 0.22)';
  const handColor = nightTint ? '#ff3b30' : '#f5f5f7';
  const secondHandColor = nightTint ? '#ff3b30' : '#ff9f0a';
  const centerPinBg = '#000000';

  const weekdayShort = current.toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase();
  const dayNum = current.getDate();

  return (
    <div
      className={`relative w-full aspect-square max-w-[min(44vw,80vh)] mx-auto rounded-[clamp(28px,3.6vw,52px)] border p-[clamp(0.45rem,1vw,1.1rem)] flex items-center justify-center transition-colors duration-300 ${cardSurface}`}
    >
      <svg
        viewBox="0 0 320 320"
        className="w-full h-full select-none overflow-visible"
        role="img"
        aria-label={`Analog clock showing ${current.toLocaleTimeString()}`}
      >
        {/* Subtle inner bezel ring */}
        <circle
          cx="160"
          cy="160"
          r="152"
          fill="none"
          stroke={nightTint ? 'rgba(255, 59, 48, 0.14)' : 'rgba(255, 255, 255, 0.06)'}
          strokeWidth="1.5"
        />

        {/* 60 radial minute & hour ticks */}
        {Array.from({ length: 60 }, (_, i) => {
          const isHour = i % 5 === 0;
          const angle = i * 6;
          return (
            <line
              key={i}
              x1="160"
              y1={isHour ? '14' : '16'}
              x2="160"
              y2={isHour ? '30' : '24'}
              transform={`rotate(${angle} 160 160)`}
              stroke={isHour ? majorTickColor : minorTickColor}
              strokeWidth={isHour ? '3.6' : '1.5'}
              strokeLinecap="round"
            />
          );
        })}

        {/* Apple StandBy style geometric hour numerals */}
        {HOUR_NUMERALS.map(({ label, angle }) => {
          const rad = ((angle - 90) * Math.PI) / 180;
          const radius = 108;
          const x = 160 + radius * Math.cos(rad);
          const y = 160 + radius * Math.sin(rad);
          return (
            <text
              key={label}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              fill={numeralColor}
              fillOpacity={nightTint ? 0.92 : 0.96}
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: label === '12' || label === '3' || label === '6' || label === '9' ? '30px' : '25px',
                fontWeight: 500,
                letterSpacing: '-0.02em',
              }}
            >
              {label}
            </text>
          );
        })}

        {/* Subtle weekday & day date */}
        <text
          x="160"
          y="218"
          textAnchor="middle"
          dominantBaseline="central"
          fill={nightTint ? '#ff3b30' : '#ff453a'}
          fillOpacity={nightTint ? 0.8 : 0.94}
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '14px',
            fontWeight: 600,
            letterSpacing: '0.12em',
          }}
        >
          {weekdayShort} {dayNum}
        </text>

        {/* Hour hand (Apple rounded baton with thin stem) */}
        <g transform={`rotate(${hourAngle} 160 160)`}>
          <line
            x1="160"
            y1="160"
            x2="160"
            y2="130"
            stroke={handColor}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <line
            x1="160"
            y1="130"
            x2="160"
            y2="76"
            stroke={handColor}
            strokeWidth="12.5"
            strokeLinecap="round"
          />
        </g>

        {/* Minute hand (Apple rounded baton with thin stem) */}
        <g transform={`rotate(${minuteAngle} 160 160)`}>
          <line
            x1="160"
            y1="160"
            x2="160"
            y2="128"
            stroke={handColor}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <line
            x1="160"
            y1="128"
            x2="160"
            y2="38"
            stroke={handColor}
            strokeWidth="10"
            strokeLinecap="round"
          />
        </g>

        {/* Center pivot cap under seconds hand */}
        <circle cx="160" cy="160" r="8.5" fill={handColor} />

        {/* Smooth sweeping Apple orange/red seconds hand */}
        {showSeconds && (
          <g transform={`rotate(${secondAngle} 160 160)`}>
            <line
              x1="160"
              y1="190"
              x2="160"
              y2="28"
              stroke={secondHandColor}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <circle cx="160" cy="160" r="5.5" fill={secondHandColor} />
            <circle cx="160" cy="160" r="2.4" fill={centerPinBg} />
          </g>
        )}

        {!showSeconds && <circle cx="160" cy="160" r="3" fill={centerPinBg} />}
      </svg>
    </div>
  );
}

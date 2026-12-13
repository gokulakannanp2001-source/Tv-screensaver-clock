import { useEffect, useState } from 'react';
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Navigation,
  Sun,
} from 'lucide-react';
import { SquareAnalogClock } from './SquareAnalogClock';

interface WeatherStandbyViewProps {
  now: Date;
  nightTint: boolean;
  showSeconds: boolean;
  offsetX?: number;
  offsetY?: number;
}

interface WeatherData {
  temperature: number;
  high: number;
  low: number;
  weatherCode: number;
  updatedAt: number;
}

// Namakkal, Tamil Nadu 638207, India
const LOCATION_LABEL = 'Namakkal';
const LATITUDE = 11.2189;
const LONGITUDE = 78.1674;
const CACHE_KEY = 'stillframe.weather.namakkal.v1';

function mapWeatherCode(code: number): { label: string; kind: 'sun' | 'partly' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm' } {
  if (code === 0) return { label: 'Clear', kind: 'sun' };
  if (code === 1 || code === 2) return { label: 'Partly Cloudy', kind: 'partly' };
  if (code === 3) return { label: 'Cloudy', kind: 'cloud' };
  if (code === 45 || code === 48) return { label: 'Foggy', kind: 'fog' };
  if (code >= 51 && code <= 57) return { label: 'Drizzle', kind: 'drizzle' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { label: 'Rain', kind: 'rain' };
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return { label: 'Snow', kind: 'snow' };
  if (code >= 95) return { label: 'Thunderstorm', kind: 'storm' };
  return { label: 'Clear', kind: 'sun' };
}

function WeatherGlyph({ kind, className }: { kind: ReturnType<typeof mapWeatherCode>['kind']; className: string }) {
  switch (kind) {
    case 'sun':
      return <Sun className={className} />;
    case 'partly':
      return <CloudSun className={className} />;
    case 'cloud':
      return <Cloud className={className} fill="currentColor" />;
    case 'fog':
      return <CloudFog className={className} />;
    case 'drizzle':
      return <CloudDrizzle className={className} />;
    case 'rain':
      return <CloudRain className={className} />;
    case 'snow':
      return <CloudSnow className={className} />;
    case 'storm':
      return <CloudLightning className={className} />;
  }
}

function loadCachedWeather(): WeatherData | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as WeatherData;
  } catch {
    return null;
  }
}

export function WeatherStandbyView({
  now,
  nightTint,
  showSeconds,
  offsetX = 0,
  offsetY = 0,
}: WeatherStandbyViewProps) {
  const [weather, setWeather] = useState<WeatherData | null>(loadCachedWeather);
  const [loading, setLoading] = useState(!loadCachedWeather());

  useEffect(() => {
    let cancelled = false;

    const fetchWeather = async () => {
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${LATITUDE}&longitude=${LONGITUDE}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FKolkata&forecast_days=1`;
        const res = await fetch(url);
        if (!res.ok) return;
        const json = await res.json();

        const currentTemp = Math.round(Number(json?.current?.temperature_2m));
        const weatherCode = Number(json?.current?.weather_code ?? 0);
        const maxTemp = Math.round(Number(json?.daily?.temperature_2m_max?.[0] ?? currentTemp));
        const minTemp = Math.round(Number(json?.daily?.temperature_2m_min?.[0] ?? currentTemp));

        if (!Number.isFinite(currentTemp)) return;

        const nextData: WeatherData = {
          temperature: currentTemp,
          high: maxTemp,
          low: minTemp,
          weatherCode,
          updatedAt: Date.now(),
        };

        if (!cancelled) {
          setWeather(nextData);
          setLoading(false);
          try {
            window.localStorage.setItem(CACHE_KEY, JSON.stringify(nextData));
          } catch {
            // Ignore quota issues
          }
        }
      } catch {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchWeather();
    const timer = window.setInterval(fetchWeather, 15 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const shiftStyle =
    offsetX !== 0 || offsetY !== 0
      ? { transform: `translate3d(${offsetX}px, ${offsetY}px, 0)` }
      : undefined;

  const primaryText = nightTint ? 'text-[#ff3b30]' : 'text-[#f5f5f7]';
  const mutedText = nightTint ? 'text-[#ff3b30]/75' : 'text-[#f5f5f7]/88';

  const info = weather ? mapWeatherCode(weather.weatherCode) : mapWeatherCode(0);

  return (
    <div className="absolute inset-0 bg-[#000000] flex items-center justify-center px-[4vw] py-[5vh]">
      <div
        className="w-full max-w-[1580px] grid grid-cols-2 items-center gap-[clamp(1.75rem,5vw,6rem)] transition-transform duration-[1800ms] ease-out"
        style={shiftStyle}
      >
        {/* LEFT: Square Apple StandBy Analog Dial */}
        <section aria-label="Square analog clock" className="flex items-center justify-center min-w-0">
          <SquareAnalogClock
            now={now}
            nightTint={nightTint}
            showSeconds={showSeconds}
          />
        </section>

        {/* RIGHT: Live Weather for Namakkal, Tamil Nadu 638207 */}
        <section
          aria-label="Current weather in Namakkal, Tamil Nadu"
          className="flex flex-col items-start justify-center min-w-0 pl-[clamp(0.25rem,2vw,2.5rem)]"
        >
          <div className={`flex items-center gap-[clamp(0.4rem,1vw,0.85rem)] ${primaryText}`}>
            <span className="font-display font-medium tracking-tight text-[clamp(1.35rem,3.4vw,3.1rem)] truncate">
              {LOCATION_LABEL}
            </span>
            <Navigation
              className="w-[clamp(1rem,2.3vw,2.1rem)] h-[clamp(1rem,2.3vw,2.1rem)] shrink-0"
              fill="currentColor"
              strokeWidth={1.6}
            />
          </div>

          <div
            className={`font-display font-normal tabular-nums leading-[0.95] tracking-[-0.04em] mt-[clamp(0.2rem,1vh,0.75rem)] ${primaryText}`}
          >
            <span className="text-[clamp(4.4rem,14.5vw,14rem)]">
              {weather ? `${weather.temperature}°` : loading ? '--°' : '—°'}
            </span>
          </div>

          <div className="mt-[clamp(1rem,3vh,2.75rem)] flex flex-col items-start gap-[clamp(0.25rem,0.9vh,0.7rem)]">
            <WeatherGlyph
              kind={info.kind}
              className={`w-[clamp(1.5rem,3.4vw,3rem)] h-[clamp(1.5rem,3.4vw,3rem)] ${primaryText}`}
            />
            <p className={`font-display font-medium text-[clamp(1.15rem,2.5vw,2.35rem)] leading-tight ${primaryText}`}>
              {weather ? info.label : loading ? 'Loading...' : 'Unavailable'}
            </p>
            <p className={`font-display font-normal tabular-nums text-[clamp(1rem,2.2vw,2rem)] tracking-wide ${mutedText}`}>
              {weather ? `H:${weather.high}°  L:${weather.low}°` : 'Namakkal · 638207'}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

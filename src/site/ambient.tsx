import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { daylightAt, DEFAULT_SUN, weatherFromCode, type Ambient, type Daylight, type Weather } from '../engine/ambient';

/**
 * Where the site's ambient comes from. By default the visitor's clock
 * (daylight) and a clear sky. "Use my weather" asks the browser for a rough
 * location once, rounds it to about 10 km, and asks Open-Meteo (free, no key,
 * no account) for the current weather and today's sunrise and sunset. Nothing
 * is stored. A preview picked in the header overrides both until cleared.
 */

export type AmbientSource = 'clock' | 'local' | 'preview';
export type LocalStatus = 'idle' | 'asking' | 'ok' | 'denied' | 'failed';

type SiteAmbient = {
  ambient: Ambient;
  source: AmbientSource;
  status: LocalStatus;
  preview: (next: Partial<Ambient>) => void;
  followClock: () => void;
  locate: () => void;
};

const AmbientContext = createContext<SiteAmbient | null>(null);

/** How often the clock is read again. */
const TICK_MS = 60_000;
/** Location rounded to this many decimals (one decimal is about 11 km). */
const COORD_DECIMALS = 1;
const LOCATE_TIMEOUT_MS = 10_000;
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';

const hourOf = (d: Date) => d.getHours() + d.getMinutes() / 60;
/** "2026-12-12T07:41" (local time at the place) to hours. */
const hourOfIso = (iso: string | undefined): number | null => {
  const m = iso?.match(/T(\d{2}):(\d{2})/);
  return m ? Number(m[1]) + Number(m[2]) / 60 : null;
};

type Forecast = { current?: { weather_code?: number }; daily?: { sunrise?: string[]; sunset?: string[] } };

const fetchLocal = async (lat: number, lon: number): Promise<{ weather: Weather; sun: { rise: number; set: number } }> => {
  const round = (n: number) => n.toFixed(COORD_DECIMALS);
  const q = `latitude=${round(lat)}&longitude=${round(lon)}&current=weather_code&daily=sunrise,sunset&timezone=auto&forecast_days=1`;
  const res = await fetch(`${WEATHER_URL}?${q}`);
  if (!res.ok) throw new Error(`weather ${res.status}`);
  const data = (await res.json()) as Forecast;
  const code = data.current?.weather_code;
  if (typeof code !== 'number') throw new Error('no weather code');
  const rise = hourOfIso(data.daily?.sunrise?.[0]);
  const set = hourOfIso(data.daily?.sunset?.[0]);
  return { weather: weatherFromCode(code), sun: rise !== null && set !== null ? { rise, set } : DEFAULT_SUN };
};

export const AmbientProvider = ({ children }: { children: ReactNode }) => {
  const [now, setNow] = useState(() => new Date());
  const [sun, setSun] = useState<{ rise: number; set: number }>(DEFAULT_SUN);
  const [weather, setWeather] = useState<Weather>('clear');
  const [override, setOverride] = useState<Partial<Ambient> | null>(null);
  const [status, setStatus] = useState<LocalStatus>('idle');

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), TICK_MS);
    return () => clearInterval(t);
  }, []);

  const locate = useCallback(() => {
    const geo = Platform.OS === 'web' && typeof navigator !== 'undefined' ? navigator.geolocation : undefined;
    if (!geo) {
      setStatus('failed');
      return;
    }
    setStatus('asking');
    geo.getCurrentPosition(
      (pos) => {
        fetchLocal(pos.coords.latitude, pos.coords.longitude)
          .then((r) => {
            setWeather(r.weather);
            setSun(r.sun);
            setOverride(null);
            setStatus('ok');
          })
          .catch(() => setStatus('failed'));
      },
      () => setStatus('denied'),
      { enableHighAccuracy: false, timeout: LOCATE_TIMEOUT_MS, maximumAge: TICK_MS * 30 },
    );
  }, []);

  const preview = useCallback((next: Partial<Ambient>) => setOverride((o) => ({ ...o, ...next })), []);
  const followClock = useCallback(() => setOverride(null), []);

  // Memoised on the values, not the clock: the minute tick re-renders nothing unless the daylight changes.
  const daylight: Daylight = override?.daylight ?? daylightAt(hourOf(now), sun);
  const sky: Weather = override?.weather ?? weather;
  const ambient = useMemo<Ambient>(() => ({ daylight, weather: sky }), [daylight, sky]);
  const source: AmbientSource = override ? 'preview' : status === 'ok' ? 'local' : 'clock';
  const value = useMemo<SiteAmbient>(() => ({ ambient, source, status, preview, followClock, locate }), [ambient, source, status, preview, followClock, locate]);

  return <AmbientContext.Provider value={value}>{children}</AmbientContext.Provider>;
};

/** The site's ambient. Identity changes only when the ambient, its source or the location status does. */
export const useSiteAmbient = (): SiteAmbient => {
  const v = useContext(AmbientContext);
  if (!v) throw new Error('useSiteAmbient must be used inside <AmbientProvider>');
  return v;
};

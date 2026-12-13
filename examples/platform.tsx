import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { Field, PLATFORM_LABEL, PLATFORMS, platformOf, type DesignPlatform } from '../src/ui';

/**
 * Which platform an example app is designed for: iOS, Android or the web.
 * Picking another one redraws the whole app for it (navigation, bars, type,
 * shapes, motion) while its data and your place stay put, because the choice
 * sits above AppgenomeProvider. On the web it lives in the URL (`?os=`), so a
 * link opens the app as that platform; the default is the device's own.
 */

const web = Platform.OS === 'web' && typeof window !== 'undefined';
const isPlatform = (x: string | null): x is DesignPlatform => (PLATFORMS as readonly string[]).includes(x ?? '');

const initial = (): DesignPlatform => {
  const asked = web ? new URLSearchParams(window.location.search).get('os') : null;
  return isPlatform(asked) ? asked : platformOf(Platform.OS);
};

type Choice = { platform: DesignPlatform; setPlatform: (p: DesignPlatform) => void };
const PlatformChoiceContext = createContext<Choice | null>(null);

/** Holds the choice; read it with usePlatformChoice and pass `platform` to AppgenomeProvider. */
export const PlatformChoiceProvider = ({ children }: { children: ReactNode }) => {
  const [platform, set] = useState<DesignPlatform>(initial);
  const setPlatform = useCallback((p: DesignPlatform) => {
    set(p);
    if (!web) return;
    const q = new URLSearchParams(window.location.search);
    q.set('os', p);
    window.history.replaceState(null, '', `${window.location.pathname}?${q}`);
  }, []);
  const value = useMemo(() => ({ platform, setPlatform }), [platform, setPlatform]);
  return <PlatformChoiceContext.Provider value={value}>{children}</PlatformChoiceContext.Provider>;
};

export const usePlatformChoice = (): Choice => {
  const c = useContext(PlatformChoiceContext);
  if (!c) throw new Error('usePlatformChoice must be used inside <PlatformChoiceProvider>');
  return c;
};

const OPTIONS = PLATFORMS.map((p) => ({ value: p, label: PLATFORM_LABEL[p] }));

/** The setting: "Design for iOS / Android / Web". */
export const PlatformField = () => {
  const { platform, setPlatform } = usePlatformChoice();
  return <Field ask="pick" label="Design for" hint="The whole app is drawn again for that platform. Your data stays." options={OPTIONS} value={platform} onChange={setPlatform} />;
};

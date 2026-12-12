import { useMemo, type ReactNode } from 'react';
import type { ImageSourcePropType } from 'react-native';
import { fitnessCatalog } from '../domain/fitness/catalog';
import { findFont } from '../engine/catalog';
import type { AppSpec } from '../engine/spec';
import { personalise } from '../engine/personalise';
import { ambientise, type Ambient } from '../engine/ambient';
import { skeletonBrand } from '../library/brand-json';
import { AppContext } from './app-context';
import { copyFor } from './copy';
import { useFaces } from './fonts';
import { useReduceMotion } from './a11y';
import { ThemeProvider, themeFrom } from './theme';

/** The hero's stand-in when no photo was given: an empty source draws the hero's own surface colour. */
const NO_IMAGE: ImageSourcePropType = { uri: '' };

/**
 * Puts a brand's design under every appgenome component below it: theme,
 * fonts (loaded before first paint, with a timeout) and the logo and photo
 * the brandmark and hero use. Follows the system's reduce-motion setting. Without a brand it shows the skeleton: neutral
 * grey, so it is clear no design has been chosen yet.
 */
export const AppgenomeProvider = ({ brand: given, ambient, logo, photo, fallback = null, children }: {
  /** From createBrand() or brandFromJson(). Leave out for the grey skeleton. */
  brand?: AppSpec;
  /** Dress the brand for the hour and the weather (see ambientise). Leave out to keep the brand as it is. */
  ambient?: Ambient;
  /** Leave out to show a monogram (the name's initial on the accent) in the brandmark. */
  logo?: ImageSourcePropType;
  photo?: ImageSourcePropType;
  /** Rendered while the brand's fonts load. */
  fallback?: ReactNode;
  children: ReactNode;
}) => {
  const brand = useMemo(() => given ?? skeletonBrand(), [given]);
  // The system's reduce-motion setting wins over the brand's motion.
  const reduceMotion = useReduceMotion();
  const theme = useMemo(() => themeFrom(personalise(ambient ? ambientise(brand, ambient) : brand, { reduceMotion }), fitnessCatalog), [brand, ambient, reduceMotion]);
  const app = useMemo(() => ({ spec: brand, copy: copyFor(brand.copy.tone, null), logo, photo: photo ?? NO_IMAGE }), [brand, logo, photo]);
  const pairing = findFont(fitnessCatalog, brand.tokens.font);
  const ready = useFaces(pairing ? [pairing.display.family, pairing.body.family] : ['inter']);
  if (!ready) return <>{fallback}</>;
  return (
    <AppContext.Provider value={app}>
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    </AppContext.Provider>
  );
};

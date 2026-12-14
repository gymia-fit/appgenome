import { useEffect, useState } from 'react';
import { Platform, StyleSheet, type StyleProp, type TextStyle } from 'react-native';
import { Asset } from 'expo-asset';
import * as Font from 'expo-font';
import { FACES, findFace, nearestWeight } from '../engine/fonts';
import { FONT_FILES } from './font-files';

/**
 * Loads only the faces (and weights) one app uses, before it renders.
 *
 * Web: one @font-face per weight under a single family name, so plain
 * `fontWeight` picks the right file and the browser never fakes bold.
 * Native: one family name per weight ("ag-inter-700"); the theme resolves
 * family + weight to it once per type role, because native ignores fontWeight
 * for custom fonts.
 */

const PREFIX = 'ag-';
const loaded = new Set<string>();

/** The fontFamily value the theme puts in styles. */
export const familyFor = (faceId: string): string => {
  const face = findFace(faceId) ?? FACES.inter!;
  return Platform.OS === 'web' ? `"${PREFIX}${face.id}", ${face.fallback}` : `${PREFIX}${face.id}`;
};

const injectWeb = (faceId: string, weight: number, mod: number) => {
  const uri = Asset.fromModule(mod).uri;
  const style = document.createElement('style');
  style.textContent = `@font-face{font-family:"${PREFIX}${faceId}";src:url("${uri}") format("truetype");font-weight:${weight};font-style:normal;font-display:swap;}`;
  document.head.appendChild(style);
  return document.fonts?.load(`${weight} 16px "${PREFIX}${faceId}"`).then(() => undefined) ?? Promise.resolve();
};

const loadFace = async (faceId: string): Promise<void> => {
  const files = FONT_FILES[faceId] ?? {};
  const jobs = Object.entries(files).map(([w, mod]) => {
    const key = `${faceId}-${w}`;
    if (loaded.has(key) || mod === undefined) return Promise.resolve();
    loaded.add(key);
    return Platform.OS === 'web' ? injectWeb(faceId, Number(w), mod) : Font.loadAsync({ [`${PREFIX}${key}`]: mod });
  });
  await Promise.all(jobs);
};

/** True once the faces are in (or after `timeoutMs`: then fallbacks render and swap in later). */
export const useFaces = (faceIds: readonly string[], timeoutMs = 2500): boolean => {
  const key = [...new Set(faceIds)].sort().join(',');
  const [ready, setReady] = useState(() => key.split(',').every((id) => Object.keys(FONT_FILES[id] ?? {}).every((w) => loaded.has(`${id}-${w}`))));
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => live && setReady(true), timeoutMs);
    Promise.all(key.split(',').map(loadFace))
      .catch(() => undefined)
      .finally(() => {
        clearTimeout(timer);
        if (live) setReady(true);
      });
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key, timeoutMs]);
  return ready;
};

const WEIGHTED = /-\d{3}$/;
const families = new Map<string, string>();
const numericWeight = (w: TextStyle['fontWeight']): number => (w === 'bold' ? 700 : w === 'normal' || !w ? 400 : Number(w));

/** Native: the registered family for a family and weight ("ag-inter" + 700 → "ag-inter-700"), cached. */
const nativeFamily = (family: string, weight: TextStyle['fontWeight']): string => {
  const key = `${family}|${String(weight)}`;
  const hit = families.get(key);
  if (hit) return hit;
  const face = family.startsWith(PREFIX) ? findFace(family.slice(PREFIX.length).replace(WEIGHTED, '')) : undefined;
  const out = face ? `${PREFIX}${face.id}-${nearestWeight(face, numericWeight(weight))}` : family;
  families.set(key, out);
  return out;
};

/**
 * A text style with family and weight already resolved. Web: unchanged (one
 * family, the browser picks the weight file). Native: family per weight, no
 * fontWeight. The theme runs this once per type role, so text never resolves
 * fonts while rendering.
 */
export const resolveText = <S extends TextStyle>(style: S): S => {
  if (Platform.OS === 'web' || !style.fontFamily?.startsWith(PREFIX)) return style;
  return { ...style, fontFamily: nativeFamily(style.fontFamily, style.fontWeight), fontWeight: undefined };
};

/**
 * Native: when a caller's style changes the weight (or family) of an already
 * resolved role, the family that weight needs; null when nothing changes.
 * Only the caller's own small style is flattened.
 */
export const weightFix = (role: TextStyle, override: StyleProp<TextStyle>): TextStyle | null => {
  if (Platform.OS === 'web' || !override) return null;
  const flat = StyleSheet.flatten(override);
  if (!flat || (flat.fontWeight === undefined && flat.fontFamily === undefined)) return null;
  const family = flat.fontFamily ?? role.fontFamily;
  if (!family?.startsWith(PREFIX)) return null;
  return { fontFamily: nativeFamily(family, flat.fontWeight ?? (WEIGHTED.test(family) ? family.slice(-3) as TextStyle['fontWeight'] : undefined)), fontWeight: undefined };
};

/** Native: swap "ag-inter" + fontWeight 700 for the registered "ag-inter-700". Web: unchanged. Prefer Txt, which does this without flattening. */
export const fontStyle = (style: StyleProp<TextStyle>): StyleProp<TextStyle> => {
  if (Platform.OS === 'web') return style;
  const flat = StyleSheet.flatten(style) ?? {};
  return flat.fontFamily?.startsWith(PREFIX) ? resolveText(flat) : style;
};

/** The platform's monospaced face, for code and ids (not a brand choice: every brand shows code the same way). */
export const MONO_FAMILY = Platform.select({ web: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', ios: 'Menlo', default: 'monospace' });

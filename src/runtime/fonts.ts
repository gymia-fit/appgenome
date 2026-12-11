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
 * Native: one family name per weight ("ag-inter-700"); `fontStyle()` maps
 * family + weight to it, because native ignores fontWeight for custom fonts.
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

/** Native only: swap "ag-inter" + fontWeight 700 for the registered "ag-inter-700". Web: unchanged. */
export const fontStyle = (style: StyleProp<TextStyle>): StyleProp<TextStyle> => {
  if (Platform.OS === 'web') return style;
  const flat = StyleSheet.flatten(style) ?? {};
  const family = flat.fontFamily;
  if (!family?.startsWith(PREFIX)) return style;
  const face = findFace(family.slice(PREFIX.length));
  if (!face) return style;
  const w = nearestWeight(face, Number(flat.fontWeight === 'bold' ? 700 : flat.fontWeight === 'normal' || !flat.fontWeight ? 400 : flat.fontWeight));
  return { ...flat, fontFamily: `${PREFIX}${face.id}-${w}`, fontWeight: undefined };
};

import { useEffect, useState, type RefObject } from 'react';
import { Platform, type View } from 'react-native';

/**
 * Picking and dropping an image on the web, straight on the DOM (no library
 * offers it). Native builds skip all of it: the flow says so and goes on.
 */

export const canPickFiles = Platform.OS === 'web' && typeof document !== 'undefined';

const isImage = (f: File | undefined): f is File => !!f && f.type.startsWith('image/');

/** Opens the system file chooser for one image; gives back an object URL. */
export const chooseImage = (onImage: (uri: string, name: string) => void): void => {
  if (!canPickFiles) return;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.style.display = 'none';
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (isImage(file)) onImage(URL.createObjectURL(file), file.name);
    input.remove();
  });
  document.body.appendChild(input);
  input.click();
};

/**
 * Makes a View a drop target for one image (react-native-web renders a View
 * as a div, so its ref is the element). Returns whether a file is over it.
 */
export const useDropZone = (ref: RefObject<View | null>, onImage: (uri: string, name: string) => void): boolean => {
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!canPickFiles) return undefined;
    const node = ref.current as unknown as HTMLElement | null;
    if (!node || typeof node.addEventListener !== 'function') return undefined;
    const enter = (e: DragEvent) => {
      e.preventDefault();
      setOver(true);
    };
    const leave = () => setOver(false);
    const drop = (e: DragEvent) => {
      e.preventDefault();
      setOver(false);
      const file = e.dataTransfer?.files?.[0];
      if (isImage(file)) onImage(URL.createObjectURL(file), file.name);
    };
    node.addEventListener('dragenter', enter);
    node.addEventListener('dragover', enter);
    node.addEventListener('dragleave', leave);
    node.addEventListener('drop', drop);
    return () => {
      node.removeEventListener('dragenter', enter);
      node.removeEventListener('dragover', enter);
      node.removeEventListener('dragleave', leave);
      node.removeEventListener('drop', drop);
    };
  }, [ref, onImage]);
  return over;
};

/** Copies text on the web; false when the browser refuses. */
export const copyText = async (text: string): Promise<boolean> => {
  try {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

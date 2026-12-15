import { useMemo, type ReactNode } from 'react';
import { Platform, View } from 'react-native';

/**
 * On the web, marks a brand's part of the page with its colour roles, so the
 * design check knows which palette each element belongs to (a page can show
 * other brands in preview phones). The mark is a hidden last sibling of the
 * children: it adds nothing around them and takes no part in layout.
 * AppgenomeProvider places one; so should anything that switches the theme.
 */
export const PaletteMark = ({ colors, children }: { colors: object; children?: ReactNode }) => {
  const json = useMemo(() => JSON.stringify(colors), [colors]);
  if (Platform.OS !== 'web') return <>{children}</>;
  return (
    <>
      {children}
      <View {...({ dataSet: { agColours: json } } as object)} style={{ display: 'none' }} />
    </>
  );
};

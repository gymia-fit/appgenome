import { Text, type TextProps } from 'react-native';
import { useVariant } from '../platform/variant';
import { colors, typeScale, type TextRole } from '../theme/theme';

type Props = TextProps & {
  type?: TextRole;
  color?: string;
  muted?: boolean;
  center?: boolean;
};

/** Text set in the brand fonts at the current platform's type scale. */
export function T({ type = 'body', color, muted, center, style, ...rest }: Props) {
  const variant = useVariant();
  return (
    <Text
      {...rest}
      style={[
        typeScale[variant][type],
        { color: color ?? (muted ? colors.onSurfaceMuted : colors.onSurface) },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}

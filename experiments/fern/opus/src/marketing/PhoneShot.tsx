import { View } from 'react-native';
import { DEVICES, DeviceFrame, Scaled, type DeviceVariant } from '../shell/DeviceFrame';
import { AppShell, type InitialRoute } from '../shell/Shell';

type Props = {
  variant: DeviceVariant;
  /** Rendered width of the whole phone, bezel included. */
  width: number;
  initial?: InitialRoute;
  /** Interactive demos stay live; screenshots and decorative uses are hidden from assistive tech. */
  interactive?: boolean;
};

/** A real, running instance of the app inside a phone frame, scaled to `width`. */
export function PhoneShot({ variant, width, initial, interactive = false }: Props) {
  const d = DEVICES[variant];
  const frameW = d.width + d.bezel * 2;
  const frameH = d.height + d.bezel * 2;
  return (
    <View
      pointerEvents={interactive ? 'auto' : 'none'}
      accessibilityElementsHidden={!interactive}
      importantForAccessibility={interactive ? 'auto' : 'no-hide-descendants'}
      aria-hidden={!interactive}
    >
      <Scaled width={frameW} height={frameH} scale={width / frameW}>
        <DeviceFrame variant={variant}>
          <AppShell variant={variant} width={d.width} height={d.height} insets={d.insets} initial={initial} />
        </DeviceFrame>
      </Scaled>
    </View>
  );
}

export function phoneHeight(variant: DeviceVariant, width: number): number {
  const d = DEVICES[variant];
  return ((d.height + d.bezel * 2) / (d.width + d.bezel * 2)) * width;
}

import { Pressable, View } from 'react-native';
import { formatAmount, KIND_PAST, KIND_VERB } from '../data/format';
import type { CareKind, Plant, WaterUnit } from '../data/types';
import { useEnv } from '../platform/variant';
import { colors, fonts } from '../theme/theme';
import { focusRing, interaction } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { T } from '../ui/T';

export function careDetail(plant: Plant, kind: CareKind, unit: WaterUnit, withRoom = true): string {
  const parts = [kind === 'water' ? `${KIND_VERB.water} ${formatAmount(plant.waterAmountMl, unit)}` : 'Feed'];
  if (withRoom) parts.push(plant.room);
  return parts.join(' · ');
}

type DoneProps = { plant: Plant; kind: CareKind; done: boolean; onToggle: () => void };

/**
 * The control that marks a care task done:
 * iOS round check (like Reminders), Android checkbox, web text button.
 */
export function DoneControl({ plant, kind, done, onToggle }: DoneProps) {
  const { variant, width } = useEnv();
  const compact = width < 480;
  const label = done
    ? `${KIND_PAST[kind]} ${plant.name}. Undo`
    : `Mark ${plant.name} as ${KIND_PAST[kind].toLowerCase()}`;

  if (variant === 'web') {
    return (
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={(state) => {
          const s = interaction(state);
          return [
            {
              minHeight: 44,
              paddingHorizontal: 14,
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              borderWidth: 1,
              borderColor: done ? colors.outline : colors.brand,
              backgroundColor: done ? (s.hovered ? colors.surfaceSunken : colors.surface) : s.hovered ? colors.onBrandContainer : colors.brand,
            },
            focusRing(s.focused, 10),
          ];
        }}
      >
        <Icon name={done ? 'undo' : 'check'} size={16} color={done ? colors.onSurface : colors.onBrand} />
        <T type="label" color={done ? colors.onSurface : colors.onBrand} style={{ fontFamily: fonts.semibold }}>
          {done ? 'Undo' : compact ? 'Done' : kind === 'water' ? 'Mark watered' : 'Mark fed'}
        </T>
      </Pressable>
    );
  }

  const isIOS = variant === 'ios';
  const size = isIOS ? 26 : 18;
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityLabel={`${KIND_VERB[kind]} ${plant.name}`}
      accessibilityHint={done ? 'Marks it as not done' : 'Marks it as done'}
      accessibilityState={{ checked: done }}
      android_ripple={{ color: colors.brandTint, borderless: true, radius: 22 }}
      hitSlop={4}
      style={({ pressed }) => ({ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: pressed && isIOS ? 0.5 : 1 })}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: isIOS ? size / 2 : 2,
          borderWidth: done ? 0 : 2,
          borderColor: isIOS ? colors.outlineStrong : colors.onSurfaceMuted,
          backgroundColor: done ? colors.brand : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {done && <Icon name="check" size={isIOS ? 16 : 14} color={colors.white} strokeWidth={3} />}
      </View>
    </Pressable>
  );
}

/** Row lead-in icon for a kind of care. */
export const KIND_ICON = { water: 'droplet', feed: 'sprout' } as const;

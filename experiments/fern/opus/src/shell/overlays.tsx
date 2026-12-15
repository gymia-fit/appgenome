import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Platform, Pressable, ScrollView, View } from 'react-native';
import { useEnv } from '../platform/variant';
import { colors, fonts } from '../theme/theme';
import { Button, focusRing, IconButton, interaction } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { T } from '../ui/T';
import type { ToastMessage } from './nav';

const native = Platform.OS !== 'web';

function useEnter(duration = 260) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration, useNativeDriver: native }).start();
  }, [v, duration]);
  return v;
}

function Scrim({ onPress, opacity, label = 'Dismiss' }: { onPress: () => void; opacity: Animated.Value; label?: string }) {
  return (
    <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(4,6,5,0.42)', opacity }}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ flex: 1 }} />
    </Animated.View>
  );
}

type SheetProps = {
  title: string;
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel: string;
  confirmDisabled?: boolean;
  children: ReactNode;
};

/**
 * A form presented modally: an iOS page sheet (Cancel / title / Save),
 * an Android full-screen dialog (close / title / Save), or a web dialog.
 */
export function FormSheet({ title, onCancel, onConfirm, confirmLabel, confirmDisabled, children }: SheetProps) {
  const { variant, insets, width, height } = useEnv();
  const t = useEnter(variant === 'ios' ? 320 : 220);

  if (variant === 'ios') {
    const top = insets.top + 10;
    return (
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} accessibilityViewIsModal>
        <Scrim onPress={onCancel} opacity={t} label="Cancel" />
        <Animated.View
          style={{
            position: 'absolute',
            top,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: colors.bg,
            borderTopLeftRadius: 12,
            borderTopRightRadius: 12,
            overflow: 'hidden',
            transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }],
          }}
        >
          <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, borderBottomWidth: 0.5, borderBottomColor: colors.separator }}>
            <View style={{ flex: 1, alignItems: 'flex-start' }}>
              <Pressable onPress={onCancel} accessibilityRole="button" accessibilityLabel="Cancel" style={({ pressed }) => ({ minHeight: 44, minWidth: 44, justifyContent: 'center', paddingHorizontal: 8, opacity: pressed ? 0.5 : 1 })}>
                <T color={colors.brandText}>Cancel</T>
              </Pressable>
            </View>
            <T type="headline" accessibilityRole="header">
              {title}
            </T>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <Pressable
                onPress={onConfirm}
                disabled={confirmDisabled}
                accessibilityRole="button"
                accessibilityLabel={confirmLabel}
                accessibilityState={{ disabled: !!confirmDisabled }}
                style={({ pressed }) => ({ minHeight: 44, minWidth: 44, justifyContent: 'center', paddingHorizontal: 8, opacity: pressed ? 0.5 : 1 })}
              >
                <T type="headline" color={confirmDisabled ? colors.outlineStrong : colors.brandText}>
                  {confirmLabel}
                </T>
              </Pressable>
            </View>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 20, paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    );
  }

  if (variant === 'android') {
    return (
      <Animated.View
        accessibilityViewIsModal
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: colors.bg,
          opacity: t,
          transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
        }}
      >
        <View style={{ paddingTop: insets.top }}>
          <View style={{ height: 64, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, gap: 4 }}>
            <IconButton icon="close" label="Close without saving" onPress={onCancel} />
            <T type="title" accessibilityRole="header" style={{ flex: 1 }} numberOfLines={1}>
              {title}
            </T>
            <View>
              <Button label={confirmLabel} kind="text" onPress={onConfirm} disabled={confirmDisabled} />
            </View>
            <View style={{ width: 4 }} />
          </View>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 8, paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </Animated.View>
    );
  }

  const narrow = width < 600;
  return (
    <View
      accessibilityViewIsModal
      role="dialog"
      aria-modal
      aria-label={title}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: narrow ? 0 : 24 }}
    >
      <Scrim onPress={onCancel} opacity={t} label="Close dialog" />
      <Animated.View
        style={{
          width: '100%',
          maxWidth: narrow ? undefined : 560,
          height: narrow ? '100%' : undefined,
          maxHeight: narrow ? undefined : height - 48,
          backgroundColor: colors.surface,
          borderRadius: narrow ? 0 : 16,
          overflow: 'hidden',
          opacity: t,
          transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) }],
          shadowColor: '#000',
          shadowOpacity: 0.2,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 12 },
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 24, paddingRight: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.outline }}>
          <T type="title" accessibilityRole="header">
            {title}
          </T>
          <IconButton icon="close" label="Close dialog" onPress={onCancel} />
        </View>
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ padding: 24, gap: 4 }} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12, padding: 16, borderTopWidth: 1, borderTopColor: colors.outline }}>
          <Button label="Cancel" kind="outline" onPress={onCancel} />
          <Button label={confirmLabel} onPress={onConfirm} disabled={confirmDisabled} />
        </View>
      </Animated.View>
    </View>
  );
}

type ConfirmProps = {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Destructive confirmation: iOS action sheet, Material alert dialog, or web dialog. */
export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }: ConfirmProps) {
  const { variant, insets, width } = useEnv();
  const t = useEnter(220);

  if (variant === 'ios') {
    return (
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' }} accessibilityViewIsModal>
        <Scrim onPress={onCancel} opacity={t} label="Cancel" />
        <Animated.View style={{ padding: 8, paddingBottom: insets.bottom + 8, gap: 8, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [300, 0] }) }] }}>
          <View style={{ backgroundColor: 'rgba(250,253,251,0.97)', borderRadius: 14, overflow: 'hidden' }}>
            <View style={{ paddingHorizontal: 16, paddingVertical: 14, alignItems: 'center', gap: 2 }}>
              <T type="footnote" muted center style={{ fontFamily: fonts.semibold }}>
                {title}
              </T>
              <T type="footnote" muted center>
                {message}
              </T>
            </View>
            <View style={{ height: 0.5, backgroundColor: colors.separator }} />
            <Pressable onPress={onConfirm} accessibilityRole="button" accessibilityLabel={confirmLabel} style={({ pressed }) => ({ height: 57, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.surfaceSunken : 'transparent' })}>
              <T style={{ fontFamily: fonts.body, fontSize: 20, lineHeight: 25, color: colors.danger }}>{confirmLabel}</T>
            </Pressable>
          </View>
          <Pressable onPress={onCancel} accessibilityRole="button" accessibilityLabel="Cancel" style={({ pressed }) => ({ height: 57, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.surfaceSunken : colors.surface })}>
            <T style={{ fontFamily: fonts.semibold, fontSize: 20, lineHeight: 25, color: colors.brandText }}>Cancel</T>
          </Pressable>
        </Animated.View>
      </View>
    );
  }

  const isAndroid = variant === 'android';
  return (
    <View
      accessibilityViewIsModal
      role="alertdialog"
      aria-modal
      aria-label={title}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 24 }}
    >
      <Scrim onPress={onCancel} opacity={t} label="Cancel" />
      <Animated.View
        style={{
          width: '100%',
          maxWidth: isAndroid ? Math.min(width - 48, 360) : 440,
          backgroundColor: isAndroid ? colors.surfaceContainer : colors.surface,
          borderRadius: isAndroid ? 28 : 16,
          padding: 24,
          gap: 16,
          opacity: t,
          transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
        }}
      >
        {isAndroid && (
          <View style={{ alignItems: 'center' }}>
            <Icon name="trash" size={24} color={colors.danger} />
          </View>
        )}
        <T style={isAndroid ? { fontFamily: fonts.display, fontSize: 24, lineHeight: 32, textAlign: 'center' } : undefined} type={isAndroid ? undefined : 'title'} accessibilityRole="header">
          {title}
        </T>
        <T type={isAndroid ? 'subhead' : 'body'} muted>
          {message}
        </T>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
          <Button label="Cancel" kind={isAndroid ? 'text' : 'outline'} onPress={onCancel} />
          {isAndroid ? (
            <Pressable onPress={onConfirm} accessibilityRole="button" accessibilityLabel={confirmLabel} android_ripple={{ color: colors.dangerContainer }} style={{ minHeight: 48, paddingHorizontal: 12, justifyContent: 'center' }}>
              <T type="button" color={colors.danger}>
                {confirmLabel}
              </T>
            </Pressable>
          ) : (
            <Button label={confirmLabel} kind="danger" onPress={onConfirm} />
          )}
        </View>
      </Animated.View>
    </View>
  );
}

type PickerProps<V extends string | number> = {
  title: string;
  options: { value: V; label: string }[];
  value: V;
  onSelect: (value: V) => void;
  onClose: () => void;
};

/** Single choice from a list: iOS sheet with checkmarks, Android radio dialog, web listbox dialog. */
export function OptionPicker<V extends string | number>({ title, options, value, onSelect, onClose }: PickerProps<V>) {
  const { variant, insets, height } = useEnv();
  const t = useEnter(240);
  const isIOS = variant === 'ios';
  const isAndroid = variant === 'android';
  const list = (
    <ScrollView style={{ maxHeight: Math.min(height * 0.5, 420) }} accessibilityRole="radiogroup">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onSelect(o.value)}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            accessibilityState={{ checked: selected, selected }}
            android_ripple={{ color: colors.surfaceSunken }}
            style={(state) => {
              const s = interaction(state);
              return [
                {
                  minHeight: isAndroid ? 56 : 44,
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: isAndroid ? 24 : 16,
                  gap: 16,
                  backgroundColor: s.pressed && isIOS ? colors.surfaceSunken : s.hovered ? colors.brandTint : 'transparent',
                  borderBottomWidth: isIOS ? 0.5 : 0,
                  borderBottomColor: colors.separator,
                },
                focusRing(s.focused, 6),
              ];
            }}
          >
            {isAndroid && (
              <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: selected ? colors.brand : colors.onSurfaceMuted, alignItems: 'center', justifyContent: 'center' }}>
                {selected && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand }} />}
              </View>
            )}
            <T style={{ flex: 1, fontFamily: selected && !isAndroid ? fonts.semibold : undefined }} type={isAndroid ? 'body' : 'body'}>
              {o.label}
            </T>
            {!isAndroid && selected && <Icon name="check" size={20} color={colors.brand} strokeWidth={2.5} />}
          </Pressable>
        );
      })}
    </ScrollView>
  );

  if (isIOS) {
    return (
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' }} accessibilityViewIsModal>
        <Scrim onPress={onClose} opacity={t} />
        <Animated.View
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 14,
            borderTopRightRadius: 14,
            paddingBottom: insets.bottom,
            transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [500, 0] }) }],
          }}
        >
          <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderBottomWidth: 0.5, borderBottomColor: colors.separator }}>
            <T type="headline" accessibilityRole="header">
              {title}
            </T>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Done" style={{ position: 'absolute', right: 8, minHeight: 44, minWidth: 44, justifyContent: 'center', paddingHorizontal: 8 }}>
              <T type="headline" color={colors.brandText}>
                Done
              </T>
            </Pressable>
          </View>
          {list}
        </Animated.View>
      </View>
    );
  }

  return (
    <View accessibilityViewIsModal role="dialog" aria-modal aria-label={title} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <Scrim onPress={onClose} opacity={t} />
      <Animated.View
        style={{
          width: '100%',
          maxWidth: isAndroid ? 320 : 400,
          backgroundColor: isAndroid ? colors.surfaceContainer : colors.surface,
          borderRadius: isAndroid ? 28 : 16,
          paddingTop: 24,
          paddingBottom: 8,
          opacity: t,
          transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
        }}
      >
        <T type={isAndroid ? undefined : 'title'} style={isAndroid ? { fontFamily: fonts.display, fontSize: 24, lineHeight: 32, paddingHorizontal: 24, paddingBottom: 16 } : { paddingHorizontal: 16, paddingBottom: 12 }} accessibilityRole="header">
          {title}
        </T>
        <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.outline }}>{list}</View>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 12, paddingTop: 8 }}>
          <Button label={isAndroid ? 'Cancel' : 'Close'} kind="text" onPress={onClose} />
        </View>
      </Animated.View>
    </View>
  );
}

/** Snackbar (Android), floating banner (iOS) or toast (web), with an optional action. */
export function Toast({ message, bottom, onDismiss }: { message: ToastMessage; bottom: number; onDismiss: () => void }) {
  const { variant, width } = useEnv();
  const t = useEnter(200);
  useEffect(() => {
    const timer = setTimeout(onDismiss, 4500);
    return () => clearTimeout(timer);
  }, [message.id, onDismiss]);
  const isIOS = variant === 'ios';
  const isWeb = variant === 'web';
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      role="status"
      style={{
        position: 'absolute',
        left: isWeb && width >= 600 ? 24 : 12,
        right: isWeb && width >= 600 ? undefined : 12,
        bottom: bottom + 12,
        maxWidth: isWeb ? 440 : undefined,
        minHeight: 48,
        borderRadius: isIOS ? 16 : isWeb ? 10 : 4,
        backgroundColor: isIOS ? 'rgba(16,24,20,0.92)' : '#2b322e',
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 16,
        paddingRight: message.actionLabel ? 4 : 16,
        gap: 8,
        opacity: t,
        transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
      }}
    >
      {isIOS && <Icon name="check" size={18} color={colors.brandContainer} />}
      <T type={isIOS ? 'subhead' : 'subhead'} color={colors.white} style={{ flex: 1, paddingVertical: 12 }}>
        {message.text}
      </T>
      {message.actionLabel && message.onAction && (
        <Pressable
          onPress={() => {
            message.onAction?.();
            onDismiss();
          }}
          accessibilityRole="button"
          accessibilityLabel={message.actionLabel}
          style={(state) => [{ minHeight: 44, minWidth: 44, paddingHorizontal: 12, justifyContent: 'center' }, focusRing(interaction(state).focused, 6)]}
        >
          <T type="label" color={colors.brandContainer} style={{ fontFamily: fonts.semibold }}>
            {message.actionLabel}
          </T>
        </Pressable>
      )}
    </Animated.View>
  );
}

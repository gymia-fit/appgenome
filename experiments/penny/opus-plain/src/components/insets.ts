import { Platform, StatusBar } from 'react-native';

/**
 * Approximate safe-area insets. react-native-safe-area-context is not installed
 * (and RN's own SafeAreaView is deprecated), so we reserve room for the status
 * bar / notch at the top and the home indicator / gesture bar at the bottom.
 */
export const insets = {
  top: Platform.select({ ios: 54, android: StatusBar.currentHeight ?? 24, default: 0 }) ?? 0,
  bottom: Platform.select({ ios: 28, android: 16, default: 0 }) ?? 0,
};

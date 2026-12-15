// Import single weights so the build ships only the fonts in use.
import { Fraunces_400Regular_Italic } from '@expo-google-fonts/fraunces/400Regular_Italic';
import { Fraunces_500Medium } from '@expo-google-fonts/fraunces/500Medium';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View, useWindowDimensions } from 'react-native';
import { LandingPage } from './src/marketing/Landing';
import { PromoPage } from './src/marketing/promo/PromoPage';
import { detectVariant, hasQueryParam, nativeInsets, queryParam } from './src/platform/variant';
import { ReviewStage } from './src/shell/ReviewStage';
import { AppShell } from './src/shell/Shell';
import { colors } from './src/theme/theme';

const NO_INSETS = { top: 0, bottom: 0 };

export default function App() {
  const [loaded] = useFonts({
    Fraunces_400Regular_Italic,
    Fraunces_500Medium,
    Fraunces_600SemiBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const page = queryParam('page');
  const promo = hasQueryParam('promo');

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.title = page === 'landing' ? 'Fern: houseplant care, on time' : promo ? 'Fern promo images' : 'Fern';
    const meta = document.querySelector('meta[name="description"]') ?? document.head.appendChild(document.createElement('meta'));
    meta.setAttribute('name', 'description');
    meta.setAttribute('content', 'Fern tells you which houseplants need water or feed today, keeps every schedule and care history, and plans your week.');
  }, [page, promo]);

  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  if (page === 'landing') return <LandingPage />;
  if (promo) return <PromoPage id={queryParam('promo')} />;
  return <AppEntry />;
}

function AppEntry() {
  const variant = detectVariant();
  const { width, height } = useWindowDimensions();

  if (Platform.OS !== 'web') {
    return (
      <>
        <StatusBar style="dark" />
        <AppShell variant={variant} width={width} height={height} insets={nativeInsets()} />
      </>
    );
  }
  if (variant === 'web') return <AppShell variant="web" width={width} height={height} insets={NO_INSETS} />;
  // Reviewing the iOS or Android version in a browser: show it in a device frame
  // on wide screens, full-bleed on a phone.
  if (width >= 560 && height >= 560) return <ReviewStage variant={variant} />;
  return <AppShell variant={variant} width={width} height={height} insets={NO_INSETS} />;
}

import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { AppgenomeProvider } from 'appgenome';
import { fernDesign, fernLogo } from './src/brand';
import { dayKey } from './src/data/dates';
import { seedData } from './src/data/seed';
import { StoreProvider } from './src/data/store';
import { Landing } from './src/marketing/Landing';
import { PromoSet } from './src/promo/Promo';
import { routeFromUrl } from './src/route';
import { Shell } from './src/Shell';

export default function App() {
  const [route] = useState(routeFromUrl);
  const [initial] = useState(() => seedData(dayKey()));
  return (
    <AppgenomeProvider brand={fernDesign} logo={fernLogo} platform={route.platform}>
      {route.page === 'landing' ? <Landing /> : null}
      {route.page === 'promo' ? (
        <StoreProvider initial={initial}>
          <PromoSet />
        </StoreProvider>
      ) : null}
      {route.page === 'app' ? (
        <StoreProvider initial={initial}>
          <Shell />
        </StoreProvider>
      ) : null}
      <StatusBar style="auto" />
    </AppgenomeProvider>
  );
}

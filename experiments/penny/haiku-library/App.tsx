import { AppgenomeProvider } from 'appgenome';
import { penny, logo } from './src/brand';
import { Penny } from './src/Penny';
import { StoreProvider } from './src/store/StoreProvider';

export default function App() {
  return (
    <AppgenomeProvider brand={penny} logo={logo} frame="phone">
      <StoreProvider>
        <Penny />
      </StoreProvider>
    </AppgenomeProvider>
  );
}

import type { ReactNode } from 'react';
import { Brandmark, Page, Snackbar, TopBar } from 'appgenome';
import { useUi } from '../state/store';

/** One section's frame: the brandmark bar with the section's trailing action, the page, and the confirmation snackbar. */
export const Screen = ({ children, trailing, floating }: { children: ReactNode; trailing?: ReactNode; floating?: ReactNode }) => {
  const { snackbar } = useUi();
  return (
    <>
      <TopBar leading={<Brandmark />} trailing={trailing} />
      <Page fab={floating} snackbar={snackbar.message ? <Snackbar {...snackbar} /> : undefined}>
        {children}
      </Page>
    </>
  );
};

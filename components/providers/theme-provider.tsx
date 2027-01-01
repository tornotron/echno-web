'use client';

import {
  createContext,
  useContext,
  useState,
  type ComponentProps,
} from 'react';
import { ThemeProvider as NextThemesProvider } from 'next-themes';
import { PALETTE_COOKIE, type Palette } from '@/lib/appearance';

const PaletteContext = createContext<{
  palette: Palette;
  setPalette: (palette: Palette) => void;
} | null>(null);

export function ThemeProvider({
  children,
  initialPalette,
  ...props
}: ComponentProps<typeof NextThemesProvider> & { initialPalette: Palette }) {
  const [palette, setPalette] = useState(initialPalette);

  function selectPalette(nextPalette: Palette) {
    document.documentElement.dataset.palette = nextPalette;
    // Use a synchronous cookie write so a reload sees the selection on first paint, including browsers without Cookie Store.
    // eslint-disable-next-line unicorn/no-document-cookie
    document.cookie = `${PALETTE_COOKIE}=${nextPalette}; Path=/; Max-Age=31536000; SameSite=Lax`;
    setPalette(nextPalette);
  }

  return (
    <NextThemesProvider {...props}>
      <PaletteContext.Provider value={{ palette, setPalette: selectPalette }}>
        {children}
      </PaletteContext.Provider>
    </NextThemesProvider>
  );
}

export function usePalette() {
  const context = useContext(PaletteContext);
  if (!context) throw new Error('usePalette requires ThemeProvider');
  return context;
}

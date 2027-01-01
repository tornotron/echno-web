import './globals.css';
import { cookies, headers } from 'next/headers';
import { Providers } from '@/components/providers/auth-provider';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { Toaster } from '@/components/shadcn/sonner';
import { getAuthProvider } from '@/lib/auth/provider';
import { getInitialSession } from '@/lib/auth/server';
import { PALETTE_COOKIE, resolvePalette } from '@/lib/appearance';

// Auth validation handled by the sign-in provider at runtime
// Missing/invalid env vars will produce descriptive errors when authentication is attempted

// Render every route per request so the CSP nonce set in proxy.ts reaches the
// scripts. Statically prerendered pages are served from cache with build-time HTML
// whose scripts carry no nonce, so the enforced nonce policy would block them. The
// app tree (/users/dashboard/*) is already dynamic; this brings the public and
// error pages along, trading their static caching for a working script nonce.
export const dynamic = 'force-dynamic';

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // The CSP nonce set in proxy.ts; passed to next-themes so its pre-hydration
  // theme script is nonced (otherwise the enforced policy blocks that inline script).
  const [headersList, cookieStore] = await Promise.all([headers(), cookies()]);
  const palette = resolvePalette(cookieStore.get(PALETTE_COOKIE)?.value);
  const nonce = headersList.get('x-nonce') ?? undefined;
  // Read per request on the server, because client components cannot read a
  // server variable and a NEXT_PUBLIC_ one would be frozen in at build.
  const authProvider = getAuthProvider();
  // Read here so the first draw already knows who is signed in (see getInitialSession).
  const initialSession = await getInitialSession();

  return (
    <html lang="en" data-palette={palette} suppressHydrationWarning>
      <body className={`antialiased`} suppressHydrationWarning>
        <ThemeProvider
          initialPalette={palette}
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
          nonce={nonce}
        >
          <Providers
            authProvider={authProvider}
            initialSession={initialSession}
          >
            {children}
          </Providers>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

export { defaultMetadata as metadata } from '@/lib/metadata';

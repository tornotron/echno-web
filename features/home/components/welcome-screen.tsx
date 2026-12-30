'use client';

import Image from 'next/image';
import Link from 'next/link';
import { startSignIn } from '@/lib/auth/client';
import { StarsBackground } from '@/components/shadcn/star';
import { AuthErrorNotice } from './auth-error-notice';

interface WelcomeScreenProps {
  /** The `?error=` code the page was sent back with, if any. */
  errorCode?: string;
  /** Whether a usable session already exists; only consulted when `errorCode` is set. */
  hasSession: boolean;
}

export function WelcomeScreen({ errorCode, hasSession }: WelcomeScreenProps) {
  return (
    <StarsBackground className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-6 px-4">
        <Image
          src="/echno-logo.svg"
          alt="Echno"
          width={160}
          height={62}
          priority
          className="invert"
        />

        <h1 className="text-2xl font-bold tracking-tight text-white">
          Welcome..! Echno Console
        </h1>

        {errorCode && (
          <AuthErrorNotice code={errorCode} hasSession={hasSession} />
        )}

        <div className="flex gap-4">
          <button
            onClick={() => void startSignIn(globalThis.location.search)}
            className="rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500"
          >
            Login
          </button>
        </div>

        <Link
          href="/journey"
          className="rounded text-sm text-zinc-300 underline underline-offset-4 transition hover:text-white focus-visible:outline-2 focus-visible:outline-amber-500"
        >
          Take the Echno rover journey
        </Link>
      </div>
    </StarsBackground>
  );
}

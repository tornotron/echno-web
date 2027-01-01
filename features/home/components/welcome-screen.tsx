'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { startSignIn } from '@/lib/auth/client';
import { Button } from '@/components/shadcn/button';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { AuthErrorNotice } from './auth-error-notice';

interface WelcomeScreenProps {
  errorCode?: string;
  hasSession: boolean;
}

export function WelcomeScreen({ errorCode, hasSession }: WelcomeScreenProps) {
  return (
    <main className="bg-background grid min-h-dvh grid-rows-[auto_1fr]">
      <header className="bg-card z-10 flex items-center justify-between px-5 py-3 shadow-sm sm:px-8">
        <Image
          src="/echno-logo.svg"
          alt="Echno"
          width={106}
          height={42}
          priority
          className="h-auto dark:invert"
        />
        <ThemeToggle />
      </header>

      <div className="grid items-center gap-12 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_1fr] lg:gap-0 lg:p-0">
        <section className="mx-auto w-full max-w-md lg:px-6 lg:py-12">
          <h1 className="max-w-[13ch] text-4xl leading-[1.04] font-semibold tracking-tight text-balance sm:text-5xl">
            Sign in to Echno
          </h1>
          <p className="text-muted-foreground mt-4 max-w-sm text-base leading-relaxed text-pretty">
            Open your workspace to manage projects, teams, and site operations.
          </p>

          {errorCode && (
            <div className="mt-6">
              <AuthErrorNotice code={errorCode} hasSession={hasSession} />
            </div>
          )}

          <Button
            size="lg"
            className="mt-7 w-full justify-between sm:w-auto"
            onClick={() => void startSignIn(globalThis.location.search)}
          >
            Login
            <ArrowRight aria-hidden="true" />
          </Button>

          <Link
            href="/journey"
            className="text-muted-foreground decoration-border hover:text-foreground focus-visible:outline-ring mt-6 block w-fit rounded-sm text-sm underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            Take the Echno rover journey
          </Link>
        </section>

        <div
          aria-hidden="true"
          className="dark on-deep bg-deep hidden h-full min-h-96 place-items-center overflow-hidden lg:grid"
        >
          <div className="relative h-80 w-96">
            <div className="bg-signal absolute top-0 right-0 size-56 rounded-3xl shadow-lg" />
            <div className="absolute bottom-0 left-0 size-56 rounded-3xl bg-[var(--action-600)] shadow-lg" />
            <div className="bg-card absolute top-1/2 left-1/2 grid size-48 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-3xl shadow-lg">
              <Image
                src="/echno-mark.svg"
                alt=""
                width={96}
                height={96}
                className="invert"
              />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

'use client';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto hidden py-4 lg:block">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-muted-foreground text-center text-sm">
          © {currentYear} Echno. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

"use client";

import { Button } from "@/shared/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 text-center bg-background text-foreground">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary mb-3">
        Something went wrong
      </p>
      <h1 className="text-3xl md:text-4xl font-display font-bold mb-6">
        Luxee needs a moment.
      </h1>
      <Button onClick={() => reset()}>Try again</Button>
    </main>
  );
}

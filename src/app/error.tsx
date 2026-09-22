"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="shell">
      <p className="eyebrow">Something went wrong</p>
      <h1>Luxee needs a moment.</h1>
      <button className="action-button" onClick={() => reset()}>Try again</button>
    </main>
  );
}

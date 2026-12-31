"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="wrap page narrow"><h1>Something went wrong</h1><p>Your saved work is safe.</p><button type="button" onClick={reset}>Try again</button></main>;
}

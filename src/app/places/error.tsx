"use client";
export default function ErrorState({ reset }: { reset: () => void }) {
  return (
    <main className="wrap panel">
      <h2>Couldn’t load this guide</h2>
      <button className="pill" onClick={reset}>
        Try again
      </button>
    </main>
  );
}

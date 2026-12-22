"use client";
export default function Failed({ reset }: { reset: () => void }) {
  return (
    <div className="panel">
      <h2>Couldn’t load settings</h2>
      <button className="pill" onClick={reset}>
        Retry
      </button>
    </div>
  );
}

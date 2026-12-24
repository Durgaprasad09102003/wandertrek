"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="p-10 text-white">
      TrekKit could not open this tool.{" "}
      <button onClick={reset}>Try again</button>
    </main>
  );
}

"use client";
export default function ServiceUnavailable({ dashboard = false }: { dashboard?: boolean }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-slate-950 px-6 text-center text-white">
      <section className="max-w-md" role="alert">
        <p className="font-semibold text-emerald-400">WanderTrek</p>
        <h1 className="mt-4 text-3xl font-bold">
          {dashboard ? "Dashboard temporarily unavailable" : "We couldn’t load this page"}
        </h1>
        <p className="mt-3 text-slate-300">
          {dashboard
            ? "We couldn’t reach the database to check your session. Please try again in a few seconds."
            : "Please try again in a few seconds."}
        </p>
        <button
          type="button"
          className="mt-6 rounded-full bg-emerald-400 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-300"
          onClick={() => window.location.reload()}
        >
          Try again
        </button>
      </section>
    </main>
  );
}

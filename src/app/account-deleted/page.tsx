import Link from "next/link";
export default function Deleted() {
  return (
    <main className="mx-auto max-w-md px-6 py-28 text-white">
      <h1 className="mb-4 text-3xl font-bold">Your account has been deleted</h1>
      <p className="mb-8">Your sessions have ended and your personal account data has been removed.</p>
      <Link href="/" className="text-emerald-300">
        Return to WanderTrek
      </Link>
    </main>
  );
}

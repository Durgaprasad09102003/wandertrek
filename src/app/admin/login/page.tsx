import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth/access";
import { login } from "../actions";

export default async function AdminLogin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await isAdmin()) redirect("/admin/places");
  const { error } = await searchParams;
  return (
    <main className="grid min-h-screen place-items-center bg-[#081310] p-5 text-white">
      <form
        action={login}
        className="grid w-full max-w-sm gap-5 rounded-3xl border border-white/10 bg-[#10231a] p-8"
      >
        <p className="font-semibold text-emerald-400">WanderTrek / Travista</p>
        <h1 className="text-3xl font-bold">Admin sign in</h1>
        {error && (
          <p role="alert" className="text-red-300">
            Invalid admin credentials.
          </p>
        )}
        <label>
          Email or username
          <input
            required
            name="username"
            autoComplete="username"
            className="mt-2 w-full rounded-lg border border-white/20 p-3"
          />
        </label>
        <label>
          Password
          <input
            required
            type="password"
            name="password"
            autoComplete="current-password"
            maxLength={128}
            className="mt-2 w-full rounded-lg border border-white/20 p-3"
          />
        </label>
        <button className="cursor-pointer rounded-full bg-emerald-400 py-3 font-semibold text-black">
          Sign in
        </button>
      </form>
    </main>
  );
}

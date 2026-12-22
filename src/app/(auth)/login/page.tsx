import LoginForm from "@/components/auth/LoginForm";
import { googleMessage } from "@/lib/auth/google/errors";
import { pendingGoogleLink } from "@/lib/auth/google/accounts";
import connectDB from "@/lib/mongodb";
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  let linkEmail = "";
  if (error === "link_google") {
    await connectDB();
    linkEmail = (await pendingGoogleLink())?.email || "";
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 p-5">
      <LoginForm
        linkEmail={linkEmail}
        message={googleMessage(error === "link_google" && !linkEmail ? "google_state" : error)}
      />
    </main>
  );
}

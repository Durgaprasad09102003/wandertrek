
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import LogoutButton from "@/components/auth/LogoutButton";

export default async function DashboardPage() {
  // Step 1: Check whether the user is logged in
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/login");
  }

  // Step 2: Connect to MongoDB
  await connectDB();

  // Step 3: Get the user and include the password field
  const user = await User.findById(currentUser._id)
    .select("+password");

  if (!user) {
    redirect("/login");
  }

  // Step 4: If password is missing, redirect to password page
  if (!user.password) {
    redirect("/set-password");
  }

  // Step 5: Show dashboard
  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-4xl rounded-2xl bg-white p-8 shadow">
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome, {user.name}!
        </h1>

        <p className="mt-3 text-gray-600">
          You have successfully logged in.
        </p>

        <div className="mt-8 rounded-xl bg-indigo-50 p-5">
          <p className="font-semibold text-indigo-900">
            Account Information
          </p>

          <p className="mt-3 text-gray-700">
            Name: {user.name}
          </p>

          <p className="mt-2 text-gray-700">
            Email: {user.email}
          </p>

          <p className="mt-2 text-green-700">
            Email verified
          </p>
        </div>

        <div className="mt-6">
          <LogoutButton />
        </div>
      </div>
    </main>
  );
}

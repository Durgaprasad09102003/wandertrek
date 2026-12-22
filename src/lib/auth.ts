
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("authToken")?.value;

    if (!token) return null;

    const decoded = verifyToken(token) as {
      userId: string;
    };

    await connectDB();

    const user = await User.findOne({
      _id: decoded.userId,
      isVerified: true,
    }).select("-password");

    return user;
  } catch {
    return null;
  }
}

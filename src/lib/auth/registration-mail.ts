import { mail } from "./mail";
export async function sendOTPEmail(email: string, otp: string) {
  await mail(
    email,
    "traveller",
    "Verify your email",
    "Your registration code is " + otp + ". It expires in 10 minutes.",
  );
}

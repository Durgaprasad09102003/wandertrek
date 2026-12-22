
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export async function sendOTPEmail(
  email: string,
  otp: string
) {
  await transporter.sendMail({
    from: `"Next Auth" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Your Email Verification Code",
    html: `
      <div style="font-family:Arial;padding:30px;max-width:500px;margin:auto">
        <h2>Email Verification</h2>
        <p>Use the following OTP to verify your email address.</p>
        <h1 style="letter-spacing:10px;color:#4f46e5">
          ${otp}
        </h1>
        <p>This OTP expires in 10 minutes.</p>
        <p>If you did not request this, please ignore this email.</p>
      </div>
    `,
  });
}

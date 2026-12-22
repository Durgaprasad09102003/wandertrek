import nodemailer from "nodemailer";
export class Issue extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function ensure(condition: unknown, message: string, status = 400): asserts condition {
  if (!condition) throw new Issue(message, status);
}
function escape(s: string) {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
export async function mail(to: string, name: string, subject: string, content: string) {
  const local = process.env.SETTINGS_SMTP_PORT;
  const sender = process.env.EMAIL_USER;
  ensure(sender && (local || process.env.EMAIL_PASS), "Email delivery is not configured.", 503);
  const transport = nodemailer.createTransport(
    local
      ? { host: "127.0.0.1", port: Number(local), secure: false, ignoreTLS: true }
      : {
          service: "gmail",
          auth: { user: sender, pass: process.env.EMAIL_PASS },
          connectionTimeout: 8000,
        },
  );
  const support = process.env.SUPPORT_EMAIL || sender;
  const message =
    "Hello " +
    (name || "traveller") +
    ",\n\n" +
    content +
    "\n\nIf you didn’t request this, contact " +
    support +
    " immediately. Never share a verification code.";
  try {
    await transport.sendMail({
      from: '"WanderTrek" <' + sender + ">",
      to,
      subject: "WanderTrek · " + subject,
      text: message,
      html:
        '<div style="max-width:540px;margin:auto;padding:24px;font:16px/1.6 Arial;color:#153831"><strong style="color:#087855">WanderTrek</strong><h2>' +
        escape(subject) +
        "</h2><p>" +
        escape(message).replaceAll("\n", "<br>") +
        "</p><hr><small>WanderTrek · Account security</small></div>",
    });
  } catch {
    throw new Issue("Email delivery failed. Please try again later.", 503);
  }
}
export async function notify(email: string, name: string, title: string, message: string) {
  try {
    await mail(email, name, title, message);
    return true;
  } catch {
    console.warn("WanderTrek security notification unavailable");
    return false;
  }
}

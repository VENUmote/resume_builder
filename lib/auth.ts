import type { NextAuthOptions } from "next-auth";
import type { EmailConfig, SendVerificationRequestParams } from "next-auth/providers/email";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

const providers: NextAuthOptions["providers"] = [];

async function sendMagicLink({ identifier, url }: SendVerificationRequestParams) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) throw new Error("Email sign-in requires RESEND_API_KEY and EMAIL_FROM.");

  const safeUrl = url.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from,
      to: [identifier],
      subject: "Your NARSAWA sign-in link",
      text: `Use this link to sign in to NARSAWA: ${url}\n\nIf you did not request this email, you can ignore it.`,
      html: `<p>Use this link to sign in to NARSAWA:</p><p><a href="${safeUrl}">Sign in to NARSAWA</a></p><p>If you did not request this email, you can ignore it.</p>`
    })
  });
  if (!response.ok) {
    console.error("Magic-link delivery failed", { status: response.status });
    throw new Error("Could not send the sign-in email.");
  }
}

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(GoogleProvider({
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET
  }));
}

if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) {
  const emailProvider: EmailConfig = {
    id: "email",
    type: "email",
    name: "Email",
    server: "resend-api",
    from: process.env.EMAIL_FROM,
    maxAge: 24 * 60 * 60,
    sendVerificationRequest: sendMagicLink,
    options: {
      type: "email",
      server: "resend-api",
      from: process.env.EMAIL_FROM,
      maxAge: 24 * 60 * 60,
      sendVerificationRequest: sendMagicLink
    }
  };
  providers.push(emailProvider);
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers,
  session: { strategy: "database" },
  pages: { signIn: "/signin" }
};

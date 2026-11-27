import type { NextAuthOptions } from "next-auth";
import type { EmailConfig, SendVerificationRequestParams } from "next-auth/providers/email";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";

const providers: NextAuthOptions["providers"] = [];

providers.push(CredentialsProvider({
  name: "Email and password",
  credentials: {
    email: { label: "Email address", type: "email" },
    password: { label: "Password", type: "password" }
  },
  async authorize(credentials) {
    const email = credentials?.email?.trim().toLowerCase();
    const password = credentials?.password;
    if (!email || !password) return null;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user?.passwordHash || !(await verifyPassword(password, user.passwordHash))) return null;
    return { id: user.id, name: user.name, email: user.email, image: user.image };
  }
}));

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
  session: { strategy: "jwt" },
  pages: { signIn: "/signin" },
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.sub = user.id;
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub;
      return session;
    }
  }
};

import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

const emailSchema = z.object({ email: z.string().trim().email().max(254) });
const resetSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/i),
  password: z.string().min(12).max(128)
});

function tokenDigest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = emailSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    return NextResponse.json({ error: "Password reset email is not configured. Contact the site administrator." }, { status: 503 });
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
    select: { id: true, email: true }
  });
  if (user) {
    const token = randomBytes(32).toString("hex");
    const tokenHash = tokenDigest(token);
    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
      prisma.passwordResetToken.create({
        data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 30 * 60 * 1000) }
      })
    ]);

    const baseUrl = process.env.NEXTAUTH_URL || new URL(request.url).origin;
    const resetUrl = new URL(`/reset-password/${token}`, baseUrl).toString();
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [user.email],
        subject: "Reset your NARSAWA password",
        text: `Use this link within 30 minutes to reset your NARSAWA password: ${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
        html: `<p>Use this link within 30 minutes to reset your NARSAWA password:</p><p><a href="${resetUrl}">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`
      })
    });

    if (!response.ok) {
      await prisma.passwordResetToken.deleteMany({ where: { tokenHash } });
      console.error("Password-reset email delivery failed", { status: response.status });
      return NextResponse.json({ error: "Could not send the password reset email. Please try again later." }, { status: 502 });
    }
  }

  return NextResponse.json({ message: "If an account exists for this address, password reset instructions have been sent." });
}

export async function PUT(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Use a valid reset link and a password of at least 12 characters." }, { status: 400 });
  }

  const tokenHash = tokenDigest(parsed.data.token);
  const passwordHash = await hashPassword(parsed.data.password);
  const now = new Date();
  const changed = await prisma.$transaction(async (transaction) => {
    const token = await transaction.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { userId: true, expiresAt: true }
    });
    if (!token || token.expiresAt <= now) return false;

    const consumed = await transaction.passwordResetToken.deleteMany({
      where: { tokenHash, expiresAt: { gt: now } }
    });
    if (consumed.count !== 1) return false;

    await transaction.user.update({ where: { id: token.userId }, data: { passwordHash } });
    await transaction.passwordResetToken.deleteMany({ where: { userId: token.userId } });
    return true;
  });

  if (!changed) return NextResponse.json({ error: "This password reset link is invalid or expired. Request a new one." }, { status: 400 });
  return NextResponse.json({ message: "Your password has been updated. You can now sign in." });
}

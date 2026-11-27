import { expect, jest, describe, it, beforeEach } from "@jest/globals";
import { verifyPassword } from "@/lib/password";

type CreateArgs = { data: { passwordHash?: string | null } };
const mockFindUnique = jest.fn<(args: unknown) => Promise<unknown>>();
const mockCreate = jest.fn<(args: CreateArgs) => Promise<unknown>>();

jest.unstable_mockModule("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: mockFindUnique,
      create: mockCreate
    }
  }
}));

const { POST } = await import("@/app/api/auth/register/route");

describe("POST /api/auth/register", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("rejects a password shorter than the minimum", async () => {
    const response = await POST(new Request("http://localhost/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Jordan Lee", email: "jordan@example.com", password: "short", termsAccepted: true })
    }));

    expect(response.status).toBe(400);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("normalizes the email and stores only a password hash", async () => {
    mockFindUnique.mockResolvedValue(null);
    mockCreate.mockResolvedValue({ id: "user-1", name: "Jordan Lee", email: "jordan@example.com" });

    const password = "Narsawa-test-password-2026";
    const response = await POST(new Request("http://localhost/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Jordan Lee", email: " Jordan@Example.com ", password, termsAccepted: true })
    }));
    const storedHash = mockCreate.mock.calls[0]?.[0]?.data.passwordHash;

    expect(response.status).toBe(201);
    expect(mockFindUnique).toHaveBeenCalledWith({ where: { email: "jordan@example.com" }, select: { id: true } });
    if (typeof storedHash !== "string") throw new Error("A password hash was not saved.");
    expect(storedHash).not.toContain(password);
    await expect(verifyPassword(password, storedHash)).resolves.toBe(true);
  });
});

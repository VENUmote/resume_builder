import { hashPassword, verifyPassword } from "@/lib/password";

describe("password helpers", () => {
  it("verifies the original password without storing it in the encoded hash", async () => {
    const password = "Narsawa-test-password-2026";
    const encoded = await hashPassword(password);

    expect(encoded).not.toContain(password);
    expect(await verifyPassword(password, encoded)).toBe(true);
    expect(await verifyPassword("a-different-password", encoded)).toBe(false);
  });

  it("rejects malformed or unsupported password hashes", async () => {
    await expect(verifyPassword("password", "plain-text")).resolves.toBe(false);
    await expect(verifyPassword("password", "bcrypt$bad$hash")).resolves.toBe(false);
  });
});

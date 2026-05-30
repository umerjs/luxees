const encoder = new TextEncoder();

/** SHA-256 hex digest of a 6-digit OTP (stored at rest; never log the plaintext). */
export async function hashOtp(code: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", encoder.encode(code));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Constant-time compare of a user-entered OTP against a stored hash. */
export async function verifyOtp(
  input: string,
  storedHash: string,
): Promise<boolean> {
  const inputHash = await hashOtp(input);
  if (inputHash.length !== storedHash.length) return false;
  let result = 0;
  for (let i = 0; i < inputHash.length; i++) {
    result |= inputHash.charCodeAt(i) ^ storedHash.charCodeAt(i);
  }
  return result === 0;
}

/** Cryptographically secure 6-digit numeric OTP for email/SMS. */
export function generateNumericOtp(): string {
  const randomBytes = new Uint8Array(3);
  crypto.getRandomValues(randomBytes);
  return Array.from(randomBytes)
    .map((b) => b.toString(10).padStart(2, "0"))
    .join("")
    .substring(0, 6);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isGmailAddress(email: string): boolean {
  const normalized = normalizeEmail(email);

  // Accept both common Gmail domains.
  return (
    normalized.endsWith('@gmail.com') || normalized.endsWith('@googlemail.com')
  );
}

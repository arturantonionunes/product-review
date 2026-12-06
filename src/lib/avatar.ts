// Seeded with the opaque account id, never name or e-mail, so no personal data
// is sent to the third-party avatar service. Safe to use on client and server.
export function avatarUrl(accountId: string): string {
  return `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(accountId)}&backgroundColor=e3eef0`;
}

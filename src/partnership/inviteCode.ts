// Invite codes, the same way the database makes and reads them (see the partnerships
// migration): eight characters in two groups of four, without look-alikes such as 0/O, 1/I.

export const INVITE_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Accepts what people type: any case, with a space, a dash or nothing between the groups. */
export function normaliseInviteCode(typed: string): string {
  const cleaned = typed.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return cleaned.length === 8 ? `${cleaned.slice(0, 4)}-${cleaned.slice(4)}` : cleaned;
}

/** Who the user is paired with, if anyone. */
export type Partnership =
  | { status: 'none' }
  /** The user made an invite code and is waiting for their partner to enter it. */
  | { status: 'inviting'; code: string; expiresAt: Date }
  | { status: 'partnered'; partner: Partner; since: Date };

export type Partner = { id: string; name: string };

export interface PartnershipRepository {
  getMine(): Promise<Partnership>;
  /**
   * Makes a new invite code, cancelling any earlier one. Codes work once and last 7 days.
   * Refused with `already_partnered` when the user has a partner.
   */
  createInvite(): Promise<Partnership>;
  /**
   * Joins the partnership of whoever made the code, cancelling the user's own invite. Accepts
   * any case, and a space or nothing in place of the dash. Refused with `code_not_found` (wrong,
   * used, replaced or expired), `own_code`, or `already_partnered`.
   */
  join(code: string): Promise<Partnership>;
  /** Ends the partnership or cancels the invite. Each user keeps all their own items. */
  leave(): Promise<void>;
}

export type PartnershipErrorKind = 'code_not_found' | 'own_code' | 'already_partnered';

export class PartnershipError extends Error {
  constructor(
    readonly kind: PartnershipErrorKind,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'PartnershipError';
  }
}

export const INVITE_DAYS = 7;

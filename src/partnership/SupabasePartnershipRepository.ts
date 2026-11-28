import { type PostgrestError, type SupabaseClient } from '@supabase/supabase-js';

import {
  type Partnership,
  PartnershipError,
  type PartnershipErrorKind,
  type PartnershipRepository,
} from './Partnership';

type PartnershipRow = {
  user_a: string;
  user_b: string | null;
  invite_code: string | null;
  invite_expires_at: string | null;
  joined_at: string | null;
};

// The error codes the partnership functions raise (see the partnerships migration).
const kindByCode: Record<string, PartnershipErrorKind> = {
  P0002: 'code_not_found',
  BL001: 'own_code',
  BL002: 'already_partnered',
};

function toError(action: string, error: PostgrestError): Error {
  const kind = kindByCode[error.code];
  if (kind) return new PartnershipError(kind, error.message, { cause: error });
  return new Error(`Could not ${action}: ${error.message}`, { cause: error });
}

/**
 * PartnershipRepository backed by `partnerships` and its functions. Row Level Security shows a
 * user only their own partnership, and their partner's profile once joined.
 */
export class SupabasePartnershipRepository implements PartnershipRepository {
  constructor(private readonly client: SupabaseClient) {}

  async getMine(): Promise<Partnership> {
    const { data, error } = await this.client
      .from('partnerships')
      .select('user_a, user_b, invite_code, invite_expires_at, joined_at')
      .maybeSingle<PartnershipRow>();
    if (error) throw toError('load your partnership', error);
    if (!data) return { status: 'none' };
    if (data.user_b === null) {
      return {
        status: 'inviting',
        code: data.invite_code!,
        expiresAt: new Date(data.invite_expires_at!),
      };
    }
    const partnerId = data.user_a === (await this.userId()) ? data.user_b : data.user_a;
    const partner = await this.client
      .from('profiles')
      .select('name')
      .eq('id', partnerId)
      .single<{ name: string }>();
    if (partner.error) throw toError('load your partner', partner.error);
    return {
      status: 'partnered',
      partner: { id: partnerId, name: partner.data.name },
      since: new Date(data.joined_at!),
    };
  }

  async createInvite(): Promise<Partnership> {
    const { error } = await this.client.rpc('create_invite');
    if (error) throw toError('make an invite code', error);
    return this.getMine();
  }

  async join(code: string): Promise<Partnership> {
    const { error } = await this.client.rpc('join_partnership', { code });
    if (error) throw toError('join', error);
    return this.getMine();
  }

  async leave(): Promise<void> {
    const { error } = await this.client.rpc('leave_partnership');
    if (error) throw toError('leave the partnership', error);
  }

  private async userId(): Promise<string> {
    const { data } = await this.client.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw new Error('Not signed in');
    return id;
  }
}

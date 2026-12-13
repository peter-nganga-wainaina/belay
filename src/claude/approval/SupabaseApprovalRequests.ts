import { type SupabaseClient } from '@supabase/supabase-js';

import { toAuthError } from '@/auth/toAuthError';

import { type ApprovalRequest, type ApprovalRequests } from './ApprovalFlow';

/** ApprovalRequests backed by Supabase's sign-in (OAuth) server. */
export class SupabaseApprovalRequests implements ApprovalRequests {
  constructor(private readonly client: SupabaseClient) {}

  async load(requestId: string): Promise<ApprovalRequest | null> {
    const { data, error } = await this.client.auth.oauth.getAuthorizationDetails(requestId);
    // Unknown, used and expired requests are all refused as bad requests.
    if (error?.status === 400 || error?.status === 404) return null;
    if (error) throw toAuthError(error);
    if (!('authorization_id' in data)) return { status: 'approved', url: data.redirect_url };
    return {
      status: 'waiting',
      appName: data.client.name,
      returnsTo: new URL(data.redirect_uri).host,
    };
  }

  async approve(requestId: string): Promise<string> {
    // The page moves on itself, so the library mustn't.
    const { data, error } = await this.client.auth.oauth.approveAuthorization(requestId, {
      skipBrowserRedirect: true,
    });
    if (error) throw toAuthError(error);
    return data.redirect_url;
  }

  async deny(requestId: string): Promise<string> {
    const { data, error } = await this.client.auth.oauth.denyAuthorization(requestId, {
      skipBrowserRedirect: true,
    });
    if (error) throw toAuthError(error);
    return data.redirect_url;
  }
}

import { checkPhonePushToken, type PhonePushToken, type PushTokenRepository } from './PushTokens';

/** Everyone's registered phones in memory, with the database's rules. */
export class FakePushTokenStore {
  private readonly owners = new Map<string, string>();

  /** Who a token belongs to, as the push sender sees it. */
  ownersOf(token: string): string[] {
    const owner = this.owners.get(token);
    return owner ? [owner] : [];
  }

  repositoryFor(userId: string): PushTokenRepository {
    return {
      register: async (phone: PhonePushToken) => {
        checkPhonePushToken(phone);
        // One owner per token: a phone signed in by someone new is theirs alone.
        this.owners.set(phone.token, userId);
      },
      unregister: async (token: string) => {
        if (this.owners.get(token) === userId) this.owners.delete(token);
      },
    };
  }
}

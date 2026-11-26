// Stores values too large for one keychain entry by splitting them across several.
// The Supabase session (tokens plus user JSON) is a few KB, while iOS Keychain and Android
// Keystore entries can fail above about 2 KB. Splitting keeps every byte in secure storage,
// with no custom encryption to get wrong.

/** The subset of a key-value secret store this needs; expo-secure-store fits it. */
export interface SecretStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export class ChunkedSecureStorage {
  constructor(
    private readonly store: SecretStore,
    private readonly chunkLength: number,
  ) {}

  async getItem(key: string): Promise<string | null> {
    const count = await this.chunkCount(key);
    if (count === 0) return null;
    const chunks: string[] = [];
    for (let index = 0; index < count; index++) {
      const chunk = await this.store.getItem(chunkKey(key, index));
      // A partial value is worse than none: the caller would parse a broken session.
      if (chunk === null) return null;
      chunks.push(chunk);
    }
    return chunks.join('');
  }

  async setItem(key: string, value: string): Promise<void> {
    const previousCount = await this.chunkCount(key);
    const chunks = split(value, this.chunkLength);
    for (const [index, chunk] of chunks.entries()) {
      await this.store.setItem(chunkKey(key, index), chunk);
    }
    await this.store.setItem(countKey(key), String(chunks.length));
    for (let index = chunks.length; index < previousCount; index++) {
      await this.store.removeItem(chunkKey(key, index));
    }
  }

  async removeItem(key: string): Promise<void> {
    const count = await this.chunkCount(key);
    for (let index = 0; index < count; index++) {
      await this.store.removeItem(chunkKey(key, index));
    }
    await this.store.removeItem(countKey(key));
  }

  private async chunkCount(key: string): Promise<number> {
    const stored = await this.store.getItem(countKey(key));
    const count = Number(stored);
    return stored !== null && Number.isInteger(count) && count > 0 ? count : 0;
  }
}

const countKey = (key: string) => `${key}.count`;
const chunkKey = (key: string, index: number) => `${key}.${index}`;

function split(value: string, length: number): string[] {
  const chunks: string[] = [];
  for (let start = 0; start < value.length; start += length) {
    chunks.push(value.slice(start, start + length));
  }
  return chunks.length > 0 ? chunks : [''];
}

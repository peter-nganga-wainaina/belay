import { ChunkedSecureStorage, type SecretStore } from '../ChunkedSecureStorage';

// Behaves like the device keychain: keys must be simple, and each value has a size cap.
class FakeKeychain implements SecretStore {
  readonly values = new Map<string, string>();

  constructor(private readonly maxValueLength: number) {}

  async getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  async setItem(key: string, value: string) {
    if (!/^[\w.-]+$/.test(key)) throw new Error(`Invalid key ${key}`);
    if (value.length > this.maxValueLength) throw new Error('Value too large for the keychain');
    this.values.set(key, value);
  }

  async removeItem(key: string) {
    this.values.delete(key);
  }
}

const MAX = 100;

function setup() {
  const keychain = new FakeKeychain(MAX);
  return { keychain, storage: new ChunkedSecureStorage(keychain, MAX) };
}

describe('ChunkedSecureStorage', () => {
  test('a value larger than the keychain allows round-trips intact', async () => {
    const { storage } = setup();
    const session = JSON.stringify({ access_token: 'a'.repeat(450), user: { id: 'x' } });

    await storage.setItem('sb-auth-token', session);

    expect(await storage.getItem('sb-auth-token')).toBe(session);
  });

  test('a key that was never set reads as null', async () => {
    const { storage } = setup();

    expect(await storage.getItem('sb-auth-token')).toBeNull();
  });

  test('overwriting with a shorter value leaves nothing of the old one behind', async () => {
    const { keychain, storage } = setup();
    await storage.setItem('k', 'x'.repeat(MAX * 5));

    await storage.setItem('k', 'short');

    expect(await storage.getItem('k')).toBe('short');
    expect(keychain.values.size).toBe(2); // one chunk plus its count
  });

  test('removing a value deletes every chunk', async () => {
    const { keychain, storage } = setup();
    await storage.setItem('k', 'x'.repeat(MAX * 3));

    await storage.removeItem('k');

    expect(await storage.getItem('k')).toBeNull();
    expect(keychain.values.size).toBe(0);
  });

  test('a value with a missing chunk reads as null rather than corrupt data', async () => {
    const { keychain, storage } = setup();
    await storage.setItem('k', 'x'.repeat(MAX * 3));

    keychain.values.delete('k.1');

    expect(await storage.getItem('k')).toBeNull();
  });

  test('values for different keys stay separate', async () => {
    const { storage } = setup();

    await storage.setItem('a', 'first');
    await storage.setItem('b', 'second');

    expect(await storage.getItem('a')).toBe('first');
    expect(await storage.getItem('b')).toBe('second');
  });
});

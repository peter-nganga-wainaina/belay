import { type ClaudeConnectionRepository } from '../ClaudeConnection';

type User = {
  repository: ClaudeConnectionRepository;
  /** Connects Claude, as approving it on the approval page does. */
  connect(): Promise<void>;
};

/** What every ClaudeConnectionRepository does; run against the fake and the real one. */
export function describeClaudeConnectionContract(
  name: string,
  { newUser }: { newUser: () => Promise<User> },
) {
  describe(name, () => {
    it('starts disconnected and read-only', async () => {
      const { repository } = await newUser();
      expect(await repository.getMine()).toEqual({ isConnected: false, access: 'readOnly' });
    });

    it('is connected, still read-only, once Claude is approved', async () => {
      const { repository, connect } = await newUser();
      await connect();
      expect(await repository.getMine()).toEqual({ isConnected: true, access: 'readOnly' });
    });

    it('switches between full access and read-only', async () => {
      const { repository } = await newUser();
      await repository.setAccess('full');
      expect((await repository.getMine()).access).toBe('full');
      await repository.setAccess('readOnly');
      expect((await repository.getMine()).access).toBe('readOnly');
    });

    it('disconnecting also puts the choice back to read-only', async () => {
      const { repository, connect } = await newUser();
      await connect();
      await repository.setAccess('full');
      await repository.disconnect();
      expect(await repository.getMine()).toEqual({ isConnected: false, access: 'readOnly' });
    });

    it('disconnecting when not connected does nothing', async () => {
      const { repository } = await newUser();
      await repository.disconnect();
      expect(await repository.getMine()).toEqual({ isConnected: false, access: 'readOnly' });
    });
  });
}

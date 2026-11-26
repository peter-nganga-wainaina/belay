import { type Profile, type ProfileRepository } from './Profile';

/** One user's profile in memory, with the same defaults the database gives at sign-up. */
export class FakeProfileRepository implements ProfileRepository {
  private readonly profile: Profile;

  constructor(signUp: { name: string; timeZone: string }) {
    this.profile = { ...signUp, restDaysPerWeek: 1 };
  }

  async getMine(): Promise<Profile> {
    return { ...this.profile };
  }
}

import { type Profile, type ProfileChanges, type ProfileRepository } from './Profile';
import { checkProfileChanges } from './profileRules';

/** One user's profile in memory, with the same defaults and limits as the database. */
export class FakeProfileRepository implements ProfileRepository {
  private profile: Profile;

  constructor(signUp: { name: string; timeZone: string }) {
    this.profile = { ...signUp, restDaysPerWeek: 1 };
  }

  async getMine(): Promise<Profile> {
    return { ...this.profile };
  }

  async updateMine(changes: ProfileChanges): Promise<Profile> {
    this.profile = { ...this.profile, ...checkProfileChanges(changes) };
    return { ...this.profile };
  }
}

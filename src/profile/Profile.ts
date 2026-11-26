export type Profile = {
  name: string;
  /** IANA zone. Days, streaks and reminders are computed in it. */
  timeZone: string;
  restDaysPerWeek: number;
};

export interface ProfileRepository {
  /** The signed-in user's profile, created for them at sign-up. */
  getMine(): Promise<Profile>;
  /**
   * Changes any of the user's settings and returns the profile as saved. Refuses a blank or
   * over-long name, an unknown time zone, or rest days outside 0 to 3.
   */
  updateMine(changes: ProfileChanges): Promise<Profile>;
}

export type ProfileChanges = Partial<Profile>;

export const MAX_NAME_LENGTH = 50;
export const MAX_REST_DAYS_PER_WEEK = 3;

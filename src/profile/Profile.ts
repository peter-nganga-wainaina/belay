export type Profile = {
  name: string;
  /** IANA zone. Days, streaks and reminders are computed in it. */
  timeZone: string;
  restDaysPerWeek: number;
};

export interface ProfileRepository {
  /** The signed-in user's profile, created for them at sign-up. */
  getMine(): Promise<Profile>;
}

// Tells the app when data it shows may have changed elsewhere: the partner's progress, or the
// user's own changes from another device. Screens depend on this, never on Supabase Realtime.

export interface LiveUpdates {
  /**
   * Calls `onChange` whenever data the user may see has changed, and after each (re)connection,
   * when changes may have been missed. Returns a function that stops listening.
   */
  subscribe(onChange: () => void): () => void;
}

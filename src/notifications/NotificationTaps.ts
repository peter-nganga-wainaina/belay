/** Taps on Belay's notifications. Screens and hooks never call expo-notifications directly. */
export interface NotificationTaps {
  /**
   * Calls `onTap` with each tapped notification's data, including the tap that opened the app.
   * Returns a function that stops listening.
   */
  subscribe(onTap: (data: unknown) => void): () => void;
}

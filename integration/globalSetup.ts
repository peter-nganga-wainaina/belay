import { waitForCodeEmails } from './localSupabase';

export default async function globalSetup() {
  await waitForCodeEmails();
}

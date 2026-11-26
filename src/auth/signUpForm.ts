// Checks the sign-up form before it is sent, so users see every problem at once instead of
// one server error at a time. The limits match the database and Auth config.

export const MINIMUM_PASSWORD_LENGTH = 10;
export const MAXIMUM_NAME_LENGTH = 50;

export type SignUpForm = { name: string; email: string; password: string };
export type SignUpProblems = Partial<Record<keyof SignUpForm, string>>;

const looksLikeEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

/** Why this email can't be used, or undefined if it looks fine. */
export function emailProblem(email: string): string | undefined {
  return looksLikeEmail(email) ? undefined : 'Enter an email address like name@example.com.';
}

/** Why this password can't be used, or undefined if it is long enough. */
export function passwordProblem(password: string): string | undefined {
  return password.length < MINIMUM_PASSWORD_LENGTH
    ? `Use at least ${MINIMUM_PASSWORD_LENGTH} characters.`
    : undefined;
}

export function validateSignUp({ name, email, password }: SignUpForm): SignUpProblems {
  const problems: SignUpProblems = {};
  const trimmedName = name.trim();
  if (trimmedName.length === 0) problems.name = 'Add the name your partner will see.';
  else if (trimmedName.length > MAXIMUM_NAME_LENGTH) {
    problems.name = `Keep it to ${MAXIMUM_NAME_LENGTH} characters.`;
  }
  const badEmail = emailProblem(email);
  if (badEmail) problems.email = badEmail;
  const badPassword = passwordProblem(password);
  if (badPassword) problems.password = badPassword;
  return problems;
}

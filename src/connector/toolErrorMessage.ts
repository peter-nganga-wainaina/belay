// Database error codes the tools can meet. BL005 is raised by gate.check_claude_request.
const READ_ONLY = 'BL005';
/** The API found no such row (or Row Level Security hid it), and Postgres a malformed id. */
const NOT_FOUND = ['PGRST116', '22P02'];

/** What to tell Claude when a tool fails, so it can tell the user what to do next. */
export function toolErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) return 'Something went wrong in Belay.';
  const code = (error.cause as { code?: string } | undefined)?.code;
  if (code === READ_ONLY) {
    return (
      'Nothing was changed: the user has set Belay to read-only for Claude. ' +
      'They can allow changes in the Belay app, in Settings › Claude.'
    );
  }
  if (code && NOT_FOUND.includes(code)) {
    return "Nothing was changed: that isn't one of the user's own items. List them again for current ids.";
  }
  return error.message;
}

import { toolErrorMessage } from '../toolErrorMessage';

const failedWith = (code: string) =>
  new Error('Could not add the task: details', { cause: { code, message: 'details' } });

describe('what Claude is told when something fails', () => {
  it('says how to allow changes when the user chose read-only', () => {
    expect(toolErrorMessage(failedWith('BL005'))).toBe(
      'Nothing was changed: the user has set Belay to read-only for Claude. ' +
        'They can allow changes in the Belay app, in Settings › Claude.',
    );
  });

  it.each(['PGRST116', '22P02'])('says the item was not found (%s)', (code) => {
    expect(toolErrorMessage(failedWith(code))).toBe(
      "Nothing was changed: that isn't one of the user's own items. List them again for current ids.",
    );
  });

  it('passes other messages on', () => {
    expect(toolErrorMessage(new Error('Only the current camp can be completed'))).toBe(
      'Only the current camp can be completed',
    );
  });
});

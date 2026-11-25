import { fireEvent, render, screen } from '@testing-library/react-native';

import { PressButton } from '../PressButton';

describe('<PressButton />', () => {
  test('is announced as a button with its label', async () => {
    await render(<PressButton label="Done" onPress={() => {}} />);

    expect(screen.getByRole('button', { name: 'Done' })).toBeOnTheScreen();
  });

  test('calls onPress when tapped', async () => {
    const onPress = jest.fn();
    await render(<PressButton label="Done" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));

    expect(onPress).toHaveBeenCalled();
  });

  test('ignores taps and is announced as disabled when disabled', async () => {
    const onPress = jest.fn();
    await render(<PressButton label="Done" onPress={onPress} disabled />);

    const button = screen.getByRole('button', { name: 'Done' });
    await fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });
});

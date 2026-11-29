import { type GestureResponderEvent } from 'react-native';

import { pointOf } from '../Celebration';

test('is where on the screen the press landed', () => {
  const event = { nativeEvent: { pageX: 120, pageY: 340 } } as GestureResponderEvent;

  expect(pointOf(event)).toEqual({ x: 120, y: 340 });
});

test('is unknown when the press came without a position', () => {
  expect(pointOf(undefined)).toBeUndefined();
});

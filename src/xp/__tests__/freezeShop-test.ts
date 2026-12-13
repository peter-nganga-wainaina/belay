import { canBuyFreeze, freezeShopMessage } from '../freezeShop';
import { formatXp } from '../Xp';

const wallet = (balance: number, freezesHeld = 0) => ({
  earned: balance,
  spent: 0,
  balance,
  freezesHeld,
});

test('a freeze can be bought with 200 XP and room to hold it', () => {
  expect(canBuyFreeze(wallet(200))).toBe(true);
  expect(canBuyFreeze(wallet(199))).toBe(false);
  expect(canBuyFreeze(wallet(1000, 2))).toBe(false);
});

test('the shop says what to do next', () => {
  expect(freezeShopMessage(wallet(500), null)).toMatch(/^A freeze saves your streak/);
  expect(freezeShopMessage(wallet(50), null)).toBe(
    'You need 200 XP. Each habit, to-do and camp earns 10.',
  );
  expect(freezeShopMessage(wallet(300, 1), 'bought')).toBe('Freeze added. You hold 1 of 2.');
  expect(freezeShopMessage(wallet(300, 2), 'bought')).toBe(
    'Freeze added. You hold the most you can (2). Use one before buying more.',
  );
  expect(freezeShopMessage(wallet(300, 2), 'full')).toBe(
    'You hold the most you can (2). Use one before buying more.',
  );
});

test('XP is written with thousands separated', () => {
  expect(formatXp(0)).toBe('0');
  expect(formatXp(999)).toBe('999');
  expect(formatXp(1240)).toBe('1,240');
  expect(formatXp(1234567)).toBe('1,234,567');
});

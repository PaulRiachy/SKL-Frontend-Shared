// C26: card form checks and the gateway stub (#31).
import Config from 'react-native-config';
import { CardGatewayError, isCardGatewayReady, TEST_CARDS, tokenizeCard } from '../../services/cardGateway';
import { cardBrand, formatCardNumber, formatExpiry, isCardNumber, isCvc, isExpired, parseExpiry } from '../card';

it('brand and grouping', () => {
  expect(formatCardNumber('4242424242')).toBe('4242 4242 42');
  expect(formatCardNumber('378282246310005')).toBe('3782 822463 10005');
  expect(['4242', '5555', '2223', '2720', '3782', '6011'].map(cardBrand)).toEqual(['visa', 'mastercard', 'mastercard', 'mastercard', 'amex', 'card']);
});

it('expiry: types itself, can be deleted, and lasts until the end of the month', () => {
  expect(['8', '08', '082', '0828', '1', '12'].map(formatExpiry)).toEqual(['08', '08', '08/2', '08/28', '1', '12']);
  expect(parseExpiry('08/28')).toEqual({ month: 8, year: 2028 });
  expect(['13/28', '00/28', '08/2', ''].map(parseExpiry)).toEqual([null, null, null, null]);
  expect(isExpired(11, 2026, '2026-11-30')).toBe(false);
  expect(isExpired(10, 2026, '2026-11-01')).toBe(true);
});

it('number (Luhn) and CVC', () => {
  expect(Object.values(TEST_CARDS).every(isCardNumber)).toBe(true);
  expect(['4242 4242 4242 4241', '4242', ''].some(isCardNumber)).toBe(false);
  expect(isCvc('123', '4242')).toBe(true);
  expect(isCvc('123', '3782')).toBe(false);
  expect(isCvc('1234', '3782')).toBe(true);
});

describe('cardGateway stub', () => {
  const env = Config as { API_MODE?: string };
  const mode = env.API_MODE;
  afterEach(() => {
    env.API_MODE = mode;
  });
  const card = { number: TEST_CARDS.works, expiry: '08/28', cvc: '123' };

  it('gives a token without the number or the CVC', async () => {
    env.API_MODE = 'mock';
    await expect(tokenizeCard(card)).resolves.toBe('tok_mock_visa_4242_202808');
  });

  it.each(['live', 'hybrid'])('refuses in %s mode: no real gateway yet', async m => {
    env.API_MODE = m;
    expect(isCardGatewayReady()).toBe(false);
    await expect(tokenizeCard(card)).rejects.toBeInstanceOf(CardGatewayError);
  });
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { formatNumber } from '../src/utils/formatNumber.ts';

test('formatNumber uses a comma as the decimal separator', () => {
    assert.equal(formatNumber(19.87), '19,87');
    assert.equal(formatNumber(0.5), '0,50');
});

test('formatNumber groups thousands with a dot', () => {
    assert.equal(formatNumber(8862), '8.862,00');
    assert.equal(formatNumber(1234567.891), '1.234.567,89');
});

test('formatNumber honors the requested fraction digits', () => {
    assert.equal(formatNumber(78.33, 1), '78,3');
    assert.equal(formatNumber(24, 3), '24,000');
    assert.equal(formatNumber(1200, 0), '1.200');
});

test('formatNumber keeps the sign of negative values', () => {
    assert.equal(formatNumber(-12.5), '-12,50');
});

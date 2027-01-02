import assert from 'node:assert/strict';
import test from 'node:test';
import {
    formatNumberInputValue,
    shouldSuppressMouseUpAfterFocus,
} from '../src/utils/numberInputDisplay.ts';

test('formatNumberInputValue renders unset values as an empty field', () => {
    assert.equal(formatNumberInputValue(NaN), '');
    assert.equal(formatNumberInputValue(Infinity), '');
    assert.equal(formatNumberInputValue(-Infinity), '');
});

test('formatNumberInputValue keeps real values, including zero', () => {
    assert.equal(formatNumberInputValue(0), '0');
    assert.equal(formatNumberInputValue(80), '80');
    assert.equal(formatNumberInputValue(4.5), '4,5');
    assert.equal(formatNumberInputValue(0.43), '0,43');
});

test('mouse-up right after focus is suppressed, later clicks are not', () => {
    assert.equal(shouldSuppressMouseUpAfterFocus(1000, 1050), true);
    assert.equal(shouldSuppressMouseUpAfterFocus(1000, 1499), true);
    assert.equal(shouldSuppressMouseUpAfterFocus(1000, 1500), false);
    assert.equal(shouldSuppressMouseUpAfterFocus(1000, 5000), false);
    assert.equal(shouldSuppressMouseUpAfterFocus(0, 1050), false);
});

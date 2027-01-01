import assert from 'node:assert/strict';
import test from 'node:test';
import {
    parseDecimalInput,
    parseDecimalInputOrNaN,
} from '../src/utils/parseNumberInput.ts';

test('parseDecimalInput accepts comma and dot decimals', () => {
    assert.equal(parseDecimalInput('4,5'), 4.5);
    assert.equal(parseDecimalInput('4.5'), 4.5);
    assert.equal(parseDecimalInput('12'), 12);
    assert.equal(parseDecimalInput('0,43'), 0.43);
    assert.equal(parseDecimalInput(',5'), 0.5);
    assert.equal(parseDecimalInput('4,'), 4);
});

test('parseDecimalInput trims spaces and keeps the sign', () => {
    assert.equal(parseDecimalInput('  4,5  '), 4.5);
    assert.equal(parseDecimalInput('-2,5'), -2.5);
    assert.equal(parseDecimalInput('+3'), 3);
});

test('parseDecimalInput rejects empty and non-numeric text', () => {
    assert.equal(parseDecimalInput(''), null);
    assert.equal(parseDecimalInput('   '), null);
    assert.equal(parseDecimalInput('abc'), null);
    assert.equal(parseDecimalInput('4a'), null);
    assert.equal(parseDecimalInput('--4'), null);
});

test('parseDecimalInput rejects ambiguous thousands separators', () => {
    assert.equal(parseDecimalInput('1.234,56'), null);
    assert.equal(parseDecimalInput('1,234.56'), null);
    assert.equal(parseDecimalInput('1.2.3'), null);
    assert.equal(parseDecimalInput('1,2,3'), null);
});

test('parseDecimalInputOrNaN maps empty/invalid to NaN, never zero', () => {
    assert.ok(Number.isNaN(parseDecimalInputOrNaN('')));
    assert.ok(Number.isNaN(parseDecimalInputOrNaN('abc')));
    assert.equal(parseDecimalInputOrNaN('4,5'), 4.5);
});

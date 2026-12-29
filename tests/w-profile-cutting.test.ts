import assert from 'node:assert/strict';
import test from 'node:test';
import {
    calculateWProfileOrder,
    searchWProfiles,
    W_PROFILE_CATALOG,
} from '../src/components/calculators/calculatorWProfile/wProfileCutting.ts';
import type { WProfileOrderLine } from '../src/components/calculators/calculatorWProfile/wProfileCutting.ts';

let nextId = 1;
function line(
    profileCode: string,
    quantity: number,
    lengthMeters: number,
): WProfileOrderLine {
    const id = `line-${nextId}`;
    nextId += 1;
    return { id, profileCode, quantity, lengthMeters };
}

function closeTo(actual: number, expected: number): void {
    assert.ok(
        Math.abs(actual - expected) < 0.005,
        `expected ${actual} to be close to ${expected}`,
    );
}

test('catalog contains all 69 profiles from the company system', () => {
    assert.equal(W_PROFILE_CATALOG.length, 69);
    assert.equal(new Set(W_PROFILE_CATALOG.map((p) => p.code)).size, 69);
    assert.deepEqual(
        W_PROFILE_CATALOG.find((profile) => profile.code === '139'),
        {
            code: '139',
            shape: 'I',
            designation: 'W200',
            weightKgPerMeter: 26.6,
            grade: 'A572GR50',
        },
    );
});

test('catalog search accepts code, designation and comma decimals', () => {
    assert.deepEqual(
        searchWProfiles('139').map((profile) => profile.code),
        ['139'],
    );
    assert.ok(
        searchWProfiles('w200 26,6').some(
            (profile) => profile.code === '139',
        ),
    );
    assert.ok(searchWProfiles('PF H W360').length >= 3);
});

test('one 4.50 m piece in automatic mode uses one 6 m bar', () => {
    const result = calculateWProfileOrder(
        [line('139', 1, 4.5)],
        'automatic',
    );
    assert.equal(result.sixMeterBarCount, 1);
    assert.equal(result.twelveMeterBarCount, 0);
    assert.equal(result.billedMm, 6000);
    assert.deepEqual(result.profiles[0].remnants, [
        { lengthMm: 1500, quantity: 1 },
    ]);
});

test('fifteen 4.50 m pieces mix seven 12 m bars and one 6 m bar', () => {
    const result = calculateWProfileOrder(
        [line('139', 15, 4.5)],
        'automatic',
    );
    assert.equal(result.twelveMeterBarCount, 7);
    assert.equal(result.sixMeterBarCount, 1);
    assert.equal(result.billedMm, 90000);
    assert.equal(result.remnantMm, 22500);
});

test('fifteen 4.50 m pieces in twelve-meters-only mode bill 96 m', () => {
    const result = calculateWProfileOrder(
        [line('139', 15, 4.5)],
        'twelveMetersOnly',
    );
    assert.equal(result.twelveMeterBarCount, 8);
    assert.equal(result.sixMeterBarCount, 0);
    assert.equal(result.billedMm, 96000);
});

test('six-meters-only mode reports pieces longer than 6 m', () => {
    const result = calculateWProfileOrder(
        [line('10785', 5, 6.3)],
        'sixMetersOnly',
    );
    assert.equal(result.profiles.length, 0);
    assert.equal(result.unplaced.length, 1);
    assert.equal(result.unplaced[0].quantity, 5);
    assert.match(result.unplaced[0].reason, /Só 6 m/);
});

test('same profile with mixed lengths shares bars', () => {
    const result = calculateWProfileOrder(
        [line('139', 2, 4.8), line('139', 2, 3.2), line('139', 2, 5.75)],
        'automatic',
    );
    assert.equal(result.profiles.length, 1);
    // Optimum: 5.75 + 5.75 in 12 m, 4.80 + 3.20 + 3.20 in 12 m and
    // the remaining 4.80 in 6 m, billing 30 m in total.
    assert.equal(result.requestedMm, 27500);
    assert.equal(result.billedMm, 30000);
    assert.equal(result.twelveMeterBarCount, 2);
    assert.equal(result.sixMeterBarCount, 1);
    assert.equal(result.pieceCount, 6);
    for (const bar of result.profiles[0].bars) {
        const used = bar.pieceLengthsMm.reduce((sum, n) => sum + n, 0);
        assert.equal(used + bar.remnantMm, bar.stockLengthMm);
    }
});

test('mixed lengths can reach an exact fit with no remnant', () => {
    const result = calculateWProfileOrder(
        [line('139', 1, 4.8), line('139', 1, 1.2), line('139', 2, 3)],
        'automatic',
    );
    assert.equal(result.billedMm, 12000);
    assert.equal(result.remnantMm, 0);
    assert.deepEqual(result.profiles[0].remnants, []);
});

test('billed-length tie prefers fewer bars (W250 sample line)', () => {
    const result = calculateWProfileOrder(
        [line('10185', 4, 5.75)],
        'automatic',
    );
    assert.equal(result.billedMm, 24000);
    assert.equal(result.twelveMeterBarCount, 2);
    assert.equal(result.sixMeterBarCount, 0);
    assert.deepEqual(result.profiles[0].remnants, [
        { lengthMm: 500, quantity: 2 },
    ]);
});

test('sample client order matches the expected automatic totals', () => {
    const result = calculateWProfileOrder(
        [
            line('139', 7, 4.8),
            line('10592', 3, 12),
            line('10785', 5, 6.3),
            line('10185', 4, 5.75),
            line('10194', 9, 3.2),
            line('10774', 2, 10.5),
        ],
        'automatic',
    );

    assert.equal(result.unplaced.length, 0);
    assert.equal(result.profiles.length, 6);
    assert.equal(result.pieceCount, 30);
    assert.equal(result.billedMm, 222000);
    assert.equal(result.requestedMm, 173900);
    assert.equal(result.remnantMm, 48100);
    closeTo(result.utilizationPct, 78.3333333333);
    closeTo(result.billedWeightKg, 8862);
    closeTo(result.requestedWeightKg, 7061.16);
    closeTo(result.remnantWeightKg, 1800.84);

    const byCode = new Map(
        result.profiles.map((profile) => [profile.profile.code, profile]),
    );
    // 7 x 4.80 m bills 42 m either as seven 6 m bars or as
    // three 12 m bars plus one 6 m bar; fewer bars wins the tie.
    assert.equal(byCode.get('139')?.twelveMeterBarCount, 3);
    assert.equal(byCode.get('139')?.sixMeterBarCount, 1);
    assert.equal(byCode.get('10592')?.twelveMeterBarCount, 3);
    assert.equal(byCode.get('10785')?.twelveMeterBarCount, 5);
    assert.equal(byCode.get('10185')?.twelveMeterBarCount, 2);
    assert.equal(byCode.get('10194')?.twelveMeterBarCount, 3);
    assert.equal(byCode.get('10774')?.twelveMeterBarCount, 2);
});

test('pieces longer than 12 m are reported as unplaced', () => {
    const result = calculateWProfileOrder(
        [line('139', 1, 12.5)],
        'automatic',
    );
    assert.equal(result.unplaced.length, 1);
    assert.equal(result.billedMm, 0);
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
    calculateNesting,
    DEFAULT_NESTING_OPTIONS,
    findThicknessPreset,
    resolveThicknessSelection,
    SHEET_SIZES,
    suggestProcess,
    thicknessPresetsForMaterial,
    weightPerM2,
} from '../src/components/calculators/calculatorSpecialCuts/nesting.ts';
import type {
    NestingOptions,
    PieceInput,
    PlacedPiece,
} from '../src/components/calculators/calculatorSpecialCuts/nesting.ts';
import {
    identifiedPieceTypes,
    PIECE_COLORS,
    pieceLabelLayout,
    REMNANT_FILL,
    REMNANT_STROKE,
    remnantIdentifier,
    remnantShowsDimensions,
} from '../src/components/calculators/calculatorSpecialCuts/sheetPlanPresentation.ts';

let nextId = 0;
function piece(partial: Partial<PieceInput>): PieceInput {
    nextId += 1;
    return {
        id: `p${nextId}`,
        name: `Piece ${nextId}`,
        widthMm: 100,
        lengthMm: 100,
        quantity: 1,
        hasHoles: false,
        ...partial,
    };
}

const sheet2000 = SHEET_SIZES[0];
const options: NestingOptions = { ...DEFAULT_NESTING_OPTIONS };

function assertNoOverlap(result: ReturnType<typeof calculateNesting>) {
    for (const plan of result.sheets) {
        for (const placement of plan.placements) {
            assert.ok(placement.xMm >= 0 && placement.yMm >= 0);
            assert.ok(
                placement.xMm + placement.widthMm <= plan.sheetWidthMm + 1e-9,
            );
            assert.ok(
                placement.yMm + placement.lengthMm <= plan.sheetLengthMm + 1e-9,
            );
        }
        for (let i = 0; i < plan.placements.length; i += 1) {
            for (let j = i + 1; j < plan.placements.length; j += 1) {
                const a = plan.placements[i];
                const b = plan.placements[j];
                const overlap =
                    a.xMm < b.xMm + b.widthMm &&
                    b.xMm < a.xMm + a.widthMm &&
                    a.yMm < b.yMm + b.lengthMm &&
                    b.yMm < a.yMm + a.lengthMm;
                assert.equal(overlap, false, 'overlapping pieces in plan');
            }
        }
    }
}

describe('real rectangular examples', () => {
    it('380x200 mm plate with holes fits one 1200x2000 sheet', () => {
        const result = calculateNesting(
            [
                piece({
                    name: 'Plate',
                    widthMm: 380,
                    lengthMm: 200,
                    quantity: 6,
                    hasHoles: true,
                    holeCount: 4,
                    holeDiameterMm: 16,
                }),
            ],
            sheet2000,
            options,
        );
        assert.equal(result.sheetCount, 1);
        assert.equal(result.unplaced.length, 0);
        assert.ok(Math.abs(result.piecesAreaM2 - 6 * 0.38 * 0.2) < 1e-9);
        assertNoOverlap(result);
    });

    it('200x300 mm plates (6) and 150x250 mm plates (8)', () => {
        const a = calculateNesting(
            [
                piece({
                    widthMm: 200,
                    lengthMm: 300,
                    quantity: 6,
                    hasHoles: true,
                }),
            ],
            sheet2000,
            options,
        );
        const b = calculateNesting(
            [
                piece({
                    widthMm: 150,
                    lengthMm: 250,
                    quantity: 8,
                    hasHoles: true,
                }),
            ],
            sheet2000,
            options,
        );
        assert.equal(a.sheetCount, 1);
        assert.equal(b.sheetCount, 1);
        assertNoOverlap(a);
        assertNoOverlap(b);
    });

    it('300x400 mm plates, 18 pieces, automatic sheet choice', () => {
        const result = calculateNesting(
            [piece({ widthMm: 300, lengthMm: 400, quantity: 18 })],
            'auto',
            options,
        );
        assert.equal(result.unplaced.length, 0);
        // Piece area is 2.16 m2. One 1200x2000 sheet (2.4 m2) holds
        // 4 columns x 5 rows = 20 pieces, so it is the smallest total area.
        assert.equal(result.sheetSize.lengthMm, 2000);
        assert.equal(result.sheetCount, 1);
        assert.ok(Math.abs(result.utilizationPct - 90) < 1e-9);
        assertNoOverlap(result);
    });

    it('mixed rectangular plates share sheets without overlap', () => {
        const result = calculateNesting(
            [
                piece({
                    name: 'Base plate',
                    widthMm: 380,
                    lengthMm: 200,
                    quantity: 12,
                    hasHoles: true,
                }),
                piece({
                    name: 'Plate',
                    widthMm: 300,
                    lengthMm: 400,
                    quantity: 6,
                }),
                piece({
                    name: 'Strip',
                    widthMm: 150,
                    lengthMm: 250,
                    quantity: 8,
                }),
            ],
            'auto',
            options,
        );
        assert.equal(result.unplaced.length, 0);
        const placed = result.sheets.reduce(
            (sum, plan) => sum + plan.placements.length,
            0,
        );
        assert.equal(placed, 26);
        assert.ok(result.totalSheetAreaM2 >= result.piecesAreaM2);
        assertNoOverlap(result);
    });
});

describe('packing rules', () => {
    it('rotation allows a piece wider than the sheet', () => {
        const pieces = [piece({ widthMm: 1500, lengthMm: 1000, quantity: 1 })];
        const rotated = calculateNesting(pieces, sheet2000, options);
        assert.equal(rotated.sheetCount, 1);
        assert.equal(rotated.sheets[0].placements[0].rotated, true);

        const fixed = calculateNesting(pieces, sheet2000, {
            ...options,
            allowRotation: false,
        });
        assert.equal(fixed.sheetCount, 0);
        assert.equal(fixed.unplaced[0].quantity, 1);
        assert.ok(fixed.warnings.some((warning) => warning.includes('girada')));
    });

    it('kerf can require an extra sheet', () => {
        const pieces = [piece({ widthMm: 600, lengthMm: 2000, quantity: 2 })];
        const noKerf = calculateNesting(pieces, sheet2000, {
            ...options,
            allowRotation: false,
        });
        assert.equal(noKerf.sheetCount, 1);

        const withKerf = calculateNesting(pieces, sheet2000, {
            ...options,
            allowRotation: false,
            kerfMm: 5,
        });
        assert.equal(withKerf.sheetCount, 2);
    });

    it('edge margin blocks a piece the exact size of the sheet', () => {
        const pieces = [piece({ widthMm: 1200, lengthMm: 2000, quantity: 1 })];
        assert.equal(
            calculateNesting(pieces, sheet2000, options).sheetCount,
            1,
        );
        const withMargin = calculateNesting(pieces, sheet2000, {
            ...options,
            edgeMarginMm: 10,
        });
        assert.equal(withMargin.sheetCount, 0);
        assert.equal(withMargin.unplaced.length, 1);
    });

    it('multiple sheets at full utilization', () => {
        const result = calculateNesting(
            [piece({ widthMm: 1200, lengthMm: 2000, quantity: 3 })],
            sheet2000,
            options,
        );
        assert.equal(result.sheetCount, 3);
        assert.ok(Math.abs(result.utilizationPct - 100) < 1e-9);
        assert.ok(Math.abs(result.wasteAreaM2) < 1e-9);
    });

    it('piece larger than every sheet comes back unplaced', () => {
        const result = calculateNesting(
            [piece({ widthMm: 1300, lengthMm: 7000, quantity: 2 })],
            'auto',
            options,
        );
        assert.equal(result.sheetCount, 0);
        assert.equal(result.unplaced[0].quantity, 2);
    });

    it('reusable remnants respect the minimum size', () => {
        const result = calculateNesting(
            [piece({ widthMm: 800, lengthMm: 800, quantity: 1 })],
            sheet2000,
            options,
        );
        assert.ok(result.sheets[0].remnants.length >= 1);
        assert.ok(
            result.sheets[0].remnants.every(
                (remnant) =>
                    (remnant.widthMm >= 300 && remnant.lengthMm >= 300) ||
                    (remnant.widthMm >= 300 && remnant.lengthMm >= 300),
            ),
        );
        assert.ok(result.reusableRemnantAreaM2 > 0);
        assert.ok(result.reusableRemnantAreaM2 <= result.wasteAreaM2 + 1e-9);
    });

    it('automatic mode picks the smallest total sheet area', () => {
        const many = calculateNesting(
            [piece({ widthMm: 380, lengthMm: 200, quantity: 60 })],
            'auto',
            options,
        );
        // 30 pieces per 1200x2000 sheet: 2 sheets (4.8 m2) beat
        // 1 sheet of 1200x6000 (7.2 m2).
        assert.equal(many.sheetSize.lengthMm, 2000);
        assert.equal(many.sheetCount, 2);

        const long = calculateNesting(
            [piece({ widthMm: 1100, lengthMm: 2900, quantity: 1 })],
            'auto',
            options,
        );
        assert.equal(long.sheetSize.lengthMm, 3000);
        assert.equal(long.sheetCount, 1);
    });

    it('is deterministic', () => {
        const pieces = [
            piece({ widthMm: 340, lengthMm: 800, quantity: 7 }),
            piece({ widthMm: 500, lengthMm: 500, quantity: 3 }),
        ];
        assert.deepEqual(
            calculateNesting(pieces, 'auto', options),
            calculateNesting(pieces, 'auto', options),
        );
    });
});

describe('process and weight', () => {
    it('holes go to plasma', () => {
        assert.equal(suggestProcess(9.525, true).process, 'plasma');
    });

    it('no holes between 2 and 19 mm goes to the guillotine', () => {
        assert.equal(suggestProcess(2, false).process, 'guilhotina');
        assert.equal(suggestProcess(19, false).process, 'guilhotina');
    });

    it('outside the confirmed range asks for PCP validation', () => {
        assert.equal(suggestProcess(1.5, false).process, 'validar-pcp');
        assert.equal(suggestProcess(25, false).process, 'validar-pcp');
    });

    it('weight uses the company table when thickness matches', () => {
        assert.deepEqual(weightPerM2('preta', 12.5), {
            kgPerM2: 101.6,
            source: 'tabela',
        });
        assert.deepEqual(weightPerM2('preta', 9.525), {
            kgPerM2: 76,
            source: 'tabela',
        });
        assert.deepEqual(weightPerM2('grossa', 19), {
            kgPerM2: 152,
            source: 'tabela',
        });
    });

    it('off-table weight is a labeled estimate', () => {
        const xadrez = weightPerM2('xadrez', 3);
        assert.equal(xadrez.source, 'estimativa');
        assert.ok(Math.abs(xadrez.kgPerM2 - 23.55) < 1e-9);
        assert.equal(weightPerM2('preta', 10).source, 'estimativa');
    });
});


describe('thickness dropdown presets', () => {
    it('exposes designations with the existing table values', () => {
        assert.deepEqual(findThicknessPreset('preta', 9.5), {
            designation: '3/8"',
            thicknessMm: 9.5,
            kgPerM2: 76,
        });
        assert.deepEqual(findThicknessPreset('grossa', 19), {
            designation: '3/4"',
            thicknessMm: 19,
            kgPerM2: 152,
        });
        assert.equal(thicknessPresetsForMaterial('preta').length, 11);
        assert.equal(thicknessPresetsForMaterial('grossa').length, 10);
    });

    it('does not invent presets for checker plate', () => {
        assert.deepEqual(thicknessPresetsForMaterial('xadrez'), []);
        assert.equal(resolveThicknessSelection('xadrez', 3), 'custom');
    });

    it('infers legacy history without snapping nearby custom values', () => {
        assert.equal(resolveThicknessSelection('preta', 9.5), 'preset');
        assert.equal(resolveThicknessSelection('preta', 9.525), 'custom');
        assert.equal(resolveThicknessSelection('preta', 10), 'custom');
    });

    it('keeps an explicit custom choice custom', () => {
        assert.equal(
            resolveThicknessSelection('preta', 9.5, 'custom'),
            'custom',
        );
    });

    it('preserves preset state only when the new material has it', () => {
        assert.equal(
            resolveThicknessSelection('grossa', 9.5, 'preset'),
            'preset',
        );
        assert.equal(
            resolveThicknessSelection('grossa', 2, 'preset'),
            'custom',
        );
        assert.equal(
            resolveThicknessSelection('xadrez', 9.5, 'preset'),
            'custom',
        );
    });
});

describe('sheet plan presentation', () => {
    function placed(partial: Partial<PlacedPiece>): PlacedPiece {
        return {
            pieceId: 'placed-piece',
            name: 'Placa complementar',
            xMm: 0,
            yMm: 0,
            widthMm: 200,
            lengthMm: 200,
            rotated: false,
            hasHoles: true,
            ...partial,
        };
    }

    it('reserves green exclusively for reusable remnants', () => {
        assert.equal(PIECE_COLORS.includes(REMNANT_FILL as never), false);
        assert.equal(PIECE_COLORS.includes(REMNANT_STROKE as never), false);
        assert.equal(PIECE_COLORS.includes('#86efac' as never), false);
        assert.equal(PIECE_COLORS.includes('#6ee7b7' as never), false);
    });

    it('labels a 200x200 mm piece with a wrapped name and dimensions', () => {
        const layout = pieceLabelLayout(placed({}));
        assert.equal(layout.useIdentifier, false);
        assert.deepEqual(layout.lines, [
            'Placa',
            'complementar',
            '(furos)',
        ]);
        assert.equal(layout.showDimensions, true);
    });

    it('uses a short identifier only for pieces too small to label', () => {
        const small = placed({
            pieceId: 'small-piece',
            name: 'Reforço pequeno',
            widthMm: 80,
            lengthMm: 60,
            hasHoles: false,
        });
        assert.equal(pieceLabelLayout(small).useIdentifier, true);
        assert.deepEqual(identifiedPieceTypes([small, { ...small }]), [
            {
                identifier: 'P1',
                pieceId: 'small-piece',
                name: 'Reforço pequeno',
                hasHoles: false,
                widthMm: 80,
                lengthMm: 60,
                quantity: 2,
            },
        ]);
    });

    it('identifies every remnant even when dimensions do not fit inside', () => {
        assert.equal(remnantIdentifier(0), 'S1');
        assert.equal(remnantIdentifier(1), 'S2');
        assert.equal(
            remnantShowsDimensions({
                xMm: 0,
                yMm: 0,
                widthMm: 120,
                lengthMm: 90,
                areaM2: 0.0108,
            }),
            false,
        );
        assert.equal(
            remnantShowsDimensions({
                xMm: 0,
                yMm: 0,
                widthMm: 300,
                lengthMm: 300,
                areaM2: 0.09,
            }),
            true,
        );
    });
});

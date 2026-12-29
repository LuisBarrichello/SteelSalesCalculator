/**
 * Special cuts — rectangular 2D nesting (pure logic, no UI).
 *
 * Algorithm: guillotine bin packing over free rectangles. Each piece is
 * placed in the corner of a free rectangle and the remainder is split by
 * one straight edge-to-edge cut, so the resulting plan is compatible with
 * guillotine cutting (a recursive sequence of straight cuts exists).
 * The same rectangular plan is valid for plasma, but holes and irregular
 * outlines are not modeled in this MVP: a piece enters by its bounding
 * rectangle.
 *
 * This is a deterministic heuristic: it tries a few piece orderings and
 * keeps the best plan found. It does not guarantee the mathematical optimum.
 */

export type MaterialType = 'preta' | 'grossa' | 'xadrez';

export const MATERIAL_LABELS: Record<MaterialType, string> = {
    preta: 'Chapa preta',
    grossa: 'Chapa grossa',
    xadrez: 'Chapa xadrez',
};

export interface ThicknessWeight {
    /** Company table designation, such as a gauge or fractional inch. */
    designation: string;
    thicknessMm: number;
    kgPerM2: number;
}

/** Company-provided weight tables (kg/m2 by thickness). */
export const THICKNESS_TABLES: Record<'preta' | 'grossa', ThicknessWeight[]> = {
    preta: [
        { designation: '#14', thicknessMm: 2.0, kgPerM2: 16.0 },
        { designation: '#13', thicknessMm: 2.25, kgPerM2: 18.0 },
        { designation: '#12', thicknessMm: 2.65, kgPerM2: 21.2 },
        { designation: '1/8"', thicknessMm: 3.0, kgPerM2: 24.0 },
        { designation: '#09', thicknessMm: 3.75, kgPerM2: 30.0 },
        { designation: '#08', thicknessMm: 4.25, kgPerM2: 34.0 },
        { designation: '3/16"', thicknessMm: 4.76, kgPerM2: 38.0 },
        { designation: '1/4"', thicknessMm: 6.35, kgPerM2: 50.8 },
        { designation: '5/16"', thicknessMm: 7.94, kgPerM2: 64.0 },
        { designation: '3/8"', thicknessMm: 9.5, kgPerM2: 76.0 },
        { designation: '1/2"', thicknessMm: 12.5, kgPerM2: 101.6 },
    ],
    grossa: [
        { designation: '5/16"', thicknessMm: 7.94, kgPerM2: 64.0 },
        { designation: '3/8"', thicknessMm: 9.5, kgPerM2: 76.0 },
        { designation: '1/2"', thicknessMm: 12.5, kgPerM2: 101.6 },
        { designation: '5/8"', thicknessMm: 16.0, kgPerM2: 128.0 },
        { designation: '3/4"', thicknessMm: 19.0, kgPerM2: 152.0 },
        { designation: '7/8"', thicknessMm: 22.22, kgPerM2: 175.84 },
        { designation: '1"', thicknessMm: 25.0, kgPerM2: 203.2 },
        { designation: '1.1/4"', thicknessMm: 31.5, kgPerM2: 254.0 },
        { designation: '1.1/2"', thicknessMm: 37.5, kgPerM2: 299.0 },
        { designation: '2"', thicknessMm: 50.0, kgPerM2: 406.4 },
    ],
};

export type ThicknessSelection = 'preset' | 'custom';

/**
 * Thickness presets confirmed in the company tables. Checker plate has no
 * confirmed table yet, so it intentionally returns no presets instead of
 * borrowing values from another material.
 */
export function thicknessPresetsForMaterial(
    material: MaterialType,
): readonly ThicknessWeight[] {
    return material === 'xadrez' ? [] : THICKNESS_TABLES[material];
}

/** Finds an exact table preset without snapping nearby custom values. */
export function findThicknessPreset(
    material: MaterialType,
    thicknessMm: number,
): ThicknessWeight | undefined {
    return thicknessPresetsForMaterial(material).find(
        (entry) => Math.abs(entry.thicknessMm - thicknessMm) <= 1e-9,
    );
}

/**
 * Resolves how the thickness control should present a value. An explicit
 * custom choice stays custom even if it equals a preset; legacy history
 * without a stored choice is inferred from an exact preset match.
 */
export function resolveThicknessSelection(
    material: MaterialType,
    thicknessMm: number,
    selection?: ThicknessSelection,
): ThicknessSelection {
    if (selection === 'custom') {
        return 'custom';
    }
    return findThicknessPreset(material, thicknessMm) ? 'preset' : 'custom';
}

export interface WeightPerM2 {
    kgPerM2: number;
    /** 'tabela' = company-provided value; 'estimativa' = formula. */
    source: 'tabela' | 'estimativa';
}

/**
 * Weight per m2. Uses the company table when the thickness matches
 * (0.06 mm tolerance, e.g. 3/8" = 9.525 mm matches the 9.50 mm row).
 * Off-table thicknesses — and checker plate always, since no table was
 * provided for it — fall back to steel density (7.85 kg/m2 per mm of
 * thickness), ignoring the checker pattern relief.
 */
export function weightPerM2(
    material: MaterialType,
    thicknessMm: number,
): WeightPerM2 {
    if (material !== 'xadrez' && thicknessMm > 0) {
        const entry = THICKNESS_TABLES[material].find(
            (item) => Math.abs(item.thicknessMm - thicknessMm) <= 0.06,
        );
        if (entry) {
            return { kgPerM2: entry.kgPerM2, source: 'tabela' };
        }
    }
    return { kgPerM2: 7.85 * thicknessMm, source: 'estimativa' };
}

export type CuttingProcess = 'guilhotina' | 'plasma' | 'validar-pcp';

export interface ProcessSuggestion {
    process: CuttingProcess;
    label: string;
    reason: string;
}

/** Confirmed guillotine thickness range (mm). */
export const GUILLOTINE_MIN_THICKNESS_MM = 2.0;
export const GUILLOTINE_MAX_THICKNESS_MM = 19.0;

/**
 * Suggested process from what production confirmed: pieces with holes go
 * to plasma; without holes, the guillotine cuts 2.00 to 19.00 mm. Outside
 * that range no limit is confirmed, so the result asks for PCP validation
 * instead of inventing a machine capacity.
 */
export function suggestProcess(
    thicknessMm: number,
    hasHoles: boolean,
): ProcessSuggestion {
    if (hasHoles) {
        const outsideGuillotineRange =
            thicknessMm < GUILLOTINE_MIN_THICKNESS_MM ||
            thicknessMm > GUILLOTINE_MAX_THICKNESS_MM;
        return {
            process: 'plasma',
            label: 'Plasma',
            reason: outsideGuillotineRange
                ? 'Peça com furos vai para o plasma. A espessura está fora da faixa confirmada da guilhotina (2,00–19,00 mm); confirmar a capacidade do plasma com o PCP.'
                : 'Peça com furos vai para o plasma.',
        };
    }
    if (
        thicknessMm >= GUILLOTINE_MIN_THICKNESS_MM &&
        thicknessMm <= GUILLOTINE_MAX_THICKNESS_MM
    ) {
        return {
            process: 'guilhotina',
            label: 'Guilhotina',
            reason: 'Espessura dentro da faixa confirmada da guilhotina (2,00–19,00 mm) e peça sem furos.',
        };
    }
    return {
        process: 'validar-pcp',
        label: 'Validar com o PCP',
        reason: 'Espessura fora da faixa confirmada da guilhotina (2,00–19,00 mm). Não há limite de plasma confirmado; validar o processo com o PCP/produção antes de fechar o pedido.',
    };
}

export interface SheetSize {
    widthMm: number;
    lengthMm: number;
    label: string;
}

/** Company-provided sheet sizes. */
export const SHEET_SIZES: SheetSize[] = [
    { widthMm: 1200, lengthMm: 2000, label: '1200 × 2000 mm' },
    { widthMm: 1200, lengthMm: 3000, label: '1200 × 3000 mm' },
    { widthMm: 1200, lengthMm: 6000, label: '1200 × 6000 mm' },
];

export interface PieceInput {
    id: string;
    name: string;
    widthMm: number;
    lengthMm: number;
    quantity: number;
    hasHoles: boolean;
    holeCount?: number;
    holeDiameterMm?: number;
}

/**
 * Assumptions NOT yet confirmed with PCP/production. They are editable in
 * the UI (advanced options) and printed in the report, never hidden.
 */
export interface NestingOptions {
    /** Cutting loss between pieces (mm). Guillotine is about 0; plasma > 0. */
    kerfMm: number;
    /** Margin trimmed from each sheet edge (mm). */
    edgeMarginMm: number;
    /** Allow rotating a piece 90 degrees on the sheet. */
    allowRotation: boolean;
    /** A remnant only counts as reusable above these dimensions (mm). */
    minRemnantWidthMm: number;
    minRemnantLengthMm: number;
}

export const DEFAULT_NESTING_OPTIONS: NestingOptions = {
    kerfMm: 0,
    edgeMarginMm: 0,
    allowRotation: true,
    minRemnantWidthMm: 300,
    minRemnantLengthMm: 300,
};

export interface PlacedPiece {
    pieceId: string;
    name: string;
    xMm: number;
    yMm: number;
    widthMm: number;
    lengthMm: number;
    rotated: boolean;
    hasHoles: boolean;
}

export interface Remnant {
    xMm: number;
    yMm: number;
    widthMm: number;
    lengthMm: number;
    areaM2: number;
}

export interface SheetPlan {
    sheetIndex: number;
    sheetWidthMm: number;
    sheetLengthMm: number;
    placements: PlacedPiece[];
    remnants: Remnant[];
    piecesAreaM2: number;
    utilizationPct: number;
}

export interface UnplacedPiece {
    name: string;
    quantity: number;
    reason: string;
}

export interface NestingResult {
    sheetSize: SheetSize;
    sheets: SheetPlan[];
    sheetCount: number;
    totalSheetAreaM2: number;
    piecesAreaM2: number;
    /** Total sheet area minus placed piece area. */
    wasteAreaM2: number;
    /** Share of the waste that is reusable remnant (above the minimum). */
    reusableRemnantAreaM2: number;
    utilizationPct: number;
    unplaced: UnplacedPiece[];
    warnings: string[];
}

interface ExpandedPiece {
    pieceId: string;
    name: string;
    widthMm: number;
    lengthMm: number;
    hasHoles: boolean;
}

interface FreeRect {
    x: number;
    y: number;
    width: number;
    length: number;
}

const EPS = 1e-9;

function expandPieces(pieces: PieceInput[]): ExpandedPiece[] {
    const expanded: ExpandedPiece[] = [];
    for (const piece of pieces) {
        const quantity = Math.floor(piece.quantity);
        for (let i = 0; i < quantity; i += 1) {
            expanded.push({
                pieceId: piece.id,
                name: piece.name,
                widthMm: piece.widthMm,
                lengthMm: piece.lengthMm,
                hasHoles: piece.hasHoles,
            });
        }
    }
    return expanded;
}

function orientations(
    piece: ExpandedPiece,
    allowRotation: boolean,
): { width: number; length: number; rotated: boolean }[] {
    const list = [
        { width: piece.widthMm, length: piece.lengthMm, rotated: false },
    ];
    if (allowRotation && piece.widthMm !== piece.lengthMm) {
        list.push({
            width: piece.lengthMm,
            length: piece.widthMm,
            rotated: true,
        });
    }
    return list;
}

function fitsIn(width: number, length: number, rect: FreeRect): boolean {
    return width <= rect.width + EPS && length <= rect.length + EPS;
}

/**
 * Splits the free rectangle after placing a piece in its lower-left corner.
 * Kerf is consumed to the right of and above the piece when there is room;
 * it is not required at the rectangle edge. The split kept is the one that
 * preserves the largest remaining free rectangle (edge-to-edge cut).
 */
function splitFreeRect(
    rect: FreeRect,
    placedWidth: number,
    placedLength: number,
    kerfMm: number,
): FreeRect[] {
    const occupiedWidth =
        placedWidth + kerfMm <= rect.width + EPS
            ? placedWidth + kerfMm
            : placedWidth;
    const occupiedLength =
        placedLength + kerfMm <= rect.length + EPS
            ? placedLength + kerfMm
            : placedLength;

    const rightWidth = rect.width - occupiedWidth;
    const topLength = rect.length - occupiedLength;

    // Option A: right strip only as tall as the piece; full top strip.
    const optionA: FreeRect[] = [
        {
            x: rect.x + occupiedWidth,
            y: rect.y,
            width: rightWidth,
            length: placedLength,
        },
        {
            x: rect.x,
            y: rect.y + occupiedLength,
            width: rect.width,
            length: topLength,
        },
    ];
    // Option B: full right strip; top strip only as wide as the piece.
    const optionB: FreeRect[] = [
        {
            x: rect.x + occupiedWidth,
            y: rect.y,
            width: rightWidth,
            length: rect.length,
        },
        {
            x: rect.x,
            y: rect.y + occupiedLength,
            width: placedWidth,
            length: topLength,
        },
    ];

    const largestArea = (rects: FreeRect[]) =>
        Math.max(
            ...rects.map((r) => Math.max(0, r.width) * Math.max(0, r.length)),
        );
    const chosen =
        largestArea(optionA) >= largestArea(optionB) ? optionA : optionB;
    return chosen.filter((r) => r.width > EPS && r.length > EPS);
}

interface PackingOutcome {
    sheets: { placements: PlacedPiece[]; freeRects: FreeRect[] }[];
    unplaced: ExpandedPiece[];
}

function packInOrder(
    orderedPieces: ExpandedPiece[],
    sheet: SheetSize,
    options: NestingOptions,
): PackingOutcome {
    const margin = Math.max(0, options.edgeMarginMm);
    const usable: FreeRect = {
        x: margin,
        y: margin,
        width: sheet.widthMm - 2 * margin,
        length: sheet.lengthMm - 2 * margin,
    };
    const sheets: PackingOutcome['sheets'] = [];
    const unplaced: ExpandedPiece[] = [];

    if (usable.width <= EPS || usable.length <= EPS) {
        return { sheets, unplaced: [...orderedPieces] };
    }

    for (const piece of orderedPieces) {
        const pieceOrientations = orientations(piece, options.allowRotation);
        let best: {
            sheetIndex: number;
            rectIndex: number;
            width: number;
            length: number;
            rotated: boolean;
            score: number;
        } | null = null;

        sheets.forEach((sheetState, sheetIndex) => {
            sheetState.freeRects.forEach((rect, rectIndex) => {
                for (const orientation of pieceOrientations) {
                    if (!fitsIn(orientation.width, orientation.length, rect)) {
                        continue;
                    }
                    // Best area fit: least leftover area in the rectangle.
                    const score =
                        rect.width * rect.length -
                        orientation.width * orientation.length;
                    if (!best || score < best.score - EPS) {
                        best = {
                            sheetIndex,
                            rectIndex,
                            width: orientation.width,
                            length: orientation.length,
                            rotated: orientation.rotated,
                            score,
                        };
                    }
                }
            });
        });

        if (!best) {
            const fitting = pieceOrientations.find((orientation) =>
                fitsIn(orientation.width, orientation.length, usable),
            );
            if (!fitting) {
                unplaced.push(piece);
                continue;
            }
            sheets.push({ placements: [], freeRects: [{ ...usable }] });
            best = {
                sheetIndex: sheets.length - 1,
                rectIndex: 0,
                width: fitting.width,
                length: fitting.length,
                rotated: fitting.rotated,
                score: 0,
            };
        }

        const chosen: NonNullable<typeof best> = best;
        const sheetState = sheets[chosen.sheetIndex];
        const rect = sheetState.freeRects[chosen.rectIndex];
        sheetState.placements.push({
            pieceId: piece.pieceId,
            name: piece.name,
            xMm: rect.x,
            yMm: rect.y,
            widthMm: chosen.width,
            lengthMm: chosen.length,
            rotated: chosen.rotated,
            hasHoles: piece.hasHoles,
        });
        const remaining = splitFreeRect(
            rect,
            chosen.width,
            chosen.length,
            Math.max(0, options.kerfMm),
        );
        sheetState.freeRects.splice(chosen.rectIndex, 1, ...remaining);
    }

    return { sheets, unplaced };
}

function orderings(pieces: ExpandedPiece[]): ExpandedPiece[][] {
    const byArea = [...pieces].sort(
        (a, b) => b.widthMm * b.lengthMm - a.widthMm * a.lengthMm,
    );
    const byLongestSide = [...pieces].sort(
        (a, b) =>
            Math.max(b.widthMm, b.lengthMm) - Math.max(a.widthMm, a.lengthMm),
    );
    const byWidth = [...pieces].sort((a, b) => b.widthMm - a.widthMm);
    const byLength = [...pieces].sort((a, b) => b.lengthMm - a.lengthMm);
    return [byArea, byLongestSide, byWidth, byLength];
}

function isReusableRemnant(rect: FreeRect, options: NestingOptions): boolean {
    const minW = Math.max(0, options.minRemnantWidthMm);
    const minL = Math.max(0, options.minRemnantLengthMm);
    return (
        (rect.width >= minW - EPS && rect.length >= minL - EPS) ||
        (rect.width >= minL - EPS && rect.length >= minW - EPS)
    );
}

function buildResult(
    sheet: SheetSize,
    outcome: PackingOutcome,
    options: NestingOptions,
    warnings: string[],
): NestingResult {
    const sheetAreaM2 = (sheet.widthMm * sheet.lengthMm) / 1_000_000;
    let piecesAreaMm2 = 0;
    let reusableRemnantAreaMm2 = 0;

    const sheets: SheetPlan[] = outcome.sheets.map((sheetState, index) => {
        const sheetPiecesAreaMm2 = sheetState.placements.reduce(
            (sum, placement) => sum + placement.widthMm * placement.lengthMm,
            0,
        );
        piecesAreaMm2 += sheetPiecesAreaMm2;
        const remnants: Remnant[] = sheetState.freeRects
            .filter((rect) => isReusableRemnant(rect, options))
            .map((rect) => ({
                xMm: rect.x,
                yMm: rect.y,
                widthMm: rect.width,
                lengthMm: rect.length,
                areaM2: (rect.width * rect.length) / 1_000_000,
            }))
            .sort((a, b) => b.areaM2 - a.areaM2);
        reusableRemnantAreaMm2 += remnants.reduce(
            (sum, remnant) => sum + remnant.widthMm * remnant.lengthMm,
            0,
        );
        return {
            sheetIndex: index + 1,
            sheetWidthMm: sheet.widthMm,
            sheetLengthMm: sheet.lengthMm,
            placements: sheetState.placements,
            remnants,
            piecesAreaM2: sheetPiecesAreaMm2 / 1_000_000,
            utilizationPct:
                sheetAreaM2 > 0
                    ? (sheetPiecesAreaMm2 / 1_000_000 / sheetAreaM2) * 100
                    : 0,
        };
    });

    const totalSheetAreaM2 = sheets.length * sheetAreaM2;
    const piecesAreaM2 = piecesAreaMm2 / 1_000_000;

    const unplacedByName = new Map<string, UnplacedPiece>();
    for (const piece of outcome.unplaced) {
        const current = unplacedByName.get(piece.name);
        if (current) {
            current.quantity += 1;
        } else {
            unplacedByName.set(piece.name, {
                name: piece.name,
                quantity: 1,
                reason: `Não cabe na chapa ${sheet.label} com a margem/rotação configuradas.`,
            });
        }
    }

    return {
        sheetSize: sheet,
        sheets,
        sheetCount: sheets.length,
        totalSheetAreaM2,
        piecesAreaM2,
        wasteAreaM2: totalSheetAreaM2 - piecesAreaM2,
        reusableRemnantAreaM2: reusableRemnantAreaMm2 / 1_000_000,
        utilizationPct:
            totalSheetAreaM2 > 0 ? (piecesAreaM2 / totalSheetAreaM2) * 100 : 0,
        unplaced: [...unplacedByName.values()],
        warnings,
    };
}

function isBetterScore(score: number[], bestScore: number[] | null): boolean {
    if (!bestScore) return true;
    for (let i = 0; i < score.length; i += 1) {
        if (score[i] < bestScore[i] - EPS) return true;
        if (score[i] > bestScore[i] + EPS) return false;
    }
    return false;
}

function packBest(
    pieces: ExpandedPiece[],
    sheet: SheetSize,
    options: NestingOptions,
    warnings: string[],
): NestingResult {
    let bestResult: NestingResult | null = null;
    let bestScore: number[] | null = null;

    for (const ordered of orderings(pieces)) {
        const outcome = packInOrder(ordered, sheet, options);
        const result = buildResult(sheet, outcome, options, warnings);
        const largestRemnant = Math.max(
            0,
            ...result.sheets.flatMap((plan) =>
                plan.remnants.map((remnant) => remnant.areaM2),
            ),
        );
        // Fewest unplaced pieces, fewest sheets, largest reusable remnant.
        const score = [
            outcome.unplaced.length,
            result.sheetCount,
            -largestRemnant,
        ];
        if (isBetterScore(score, bestScore)) {
            bestResult = result;
            bestScore = score;
        }
    }

    return bestResult as NestingResult;
}

/**
 * Computes the cutting plan. `sheet` is a fixed size or 'auto', in which
 * case all three sizes are tried and the smallest total sheet area wins
 * (ties: fewer sheets, then more reusable remnant area).
 * Pieces that fit no tried size come back in `unplaced`.
 */
export function calculateNesting(
    pieces: PieceInput[],
    sheet: SheetSize | 'auto',
    options: NestingOptions,
): NestingResult {
    const warnings: string[] = [];
    const validPieces = pieces.filter((piece) => {
        const valid =
            piece.widthMm > 0 &&
            piece.lengthMm > 0 &&
            Math.floor(piece.quantity) > 0;
        if (!valid) {
            warnings.push(
                `Peça "${piece.name || 'sem nome'}" ignorada: largura, comprimento e quantidade precisam ser maiores que zero.`,
            );
        }
        return valid;
    });

    const expanded = expandPieces(validPieces);
    const candidates = sheet === 'auto' ? SHEET_SIZES : [sheet];

    let bestResult: NestingResult | null = null;
    let bestScore: number[] | null = null;
    for (const candidate of candidates) {
        const result = packBest(expanded, candidate, options, warnings);
        const unplacedCount = result.unplaced.reduce(
            (sum, item) => sum + item.quantity,
            0,
        );
        const score = [
            unplacedCount,
            result.totalSheetAreaM2,
            result.sheetCount,
            -result.reusableRemnantAreaM2,
        ];
        if (isBetterScore(score, bestScore)) {
            bestResult = result;
            bestScore = score;
        }
    }

    const result = bestResult as NestingResult;

    if (!options.allowRotation) {
        const wouldFitRotated = validPieces.some((piece) => {
            const margin = Math.max(0, options.edgeMarginMm);
            const usableWidth = result.sheetSize.widthMm - 2 * margin;
            const usableLength = result.sheetSize.lengthMm - 2 * margin;
            return (
                (piece.widthMm > usableWidth ||
                    piece.lengthMm > usableLength) &&
                piece.lengthMm <= usableWidth &&
                piece.widthMm <= usableLength
            );
        });
        if (wouldFitRotated) {
            warnings.push(
                'Há peça que só cabe girada 90°, mas a rotação está desligada nas premissas.',
            );
        }
    }

    return result;
}

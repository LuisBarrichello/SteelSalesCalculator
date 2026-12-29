/**
 * One-dimensional cutting-stock calculation for W profiles.
 *
 * Commercial bars are 6 m or 12 m long. Automatic mode may mix both sizes
 * and minimizes the billed length first. Every remnant belongs to the
 * client and there is no kerf, so billed length is always requested length
 * plus remnant length.
 */

export type StockMode = 'automatic' | 'sixMetersOnly' | 'twelveMetersOnly';

export interface WProfile {
    code: string;
    shape: 'I' | 'H';
    designation: string;
    weightKgPerMeter: number;
    grade: 'A572GR50';
}

export interface WProfileOrderLine {
    id: string;
    profileCode: string;
    quantity: number;
    lengthMeters: number;
}

export interface BarPlan {
    stockLengthMm: number;
    pieceLengthsMm: number[];
    remnantMm: number;
}

export interface RemnantGroup {
    lengthMm: number;
    quantity: number;
}

export interface UnplacedLine {
    profileCode: string;
    quantity: number;
    lengthMeters: number;
    reason: string;
}

export interface ProfileCuttingResult {
    profile: WProfile;
    lines: WProfileOrderLine[];
    bars: BarPlan[];
    sixMeterBarCount: number;
    twelveMeterBarCount: number;
    pieceCount: number;
    requestedMm: number;
    billedMm: number;
    remnantMm: number;
    remnants: RemnantGroup[];
    utilizationPct: number;
    requestedWeightKg: number;
    remnantWeightKg: number;
    billedWeightKg: number;
}

export interface WProfileOrderResult {
    stockMode: StockMode;
    profiles: ProfileCuttingResult[];
    unplaced: UnplacedLine[];
    pieceCount: number;
    sixMeterBarCount: number;
    twelveMeterBarCount: number;
    requestedMm: number;
    billedMm: number;
    remnantMm: number;
    utilizationPct: number;
    requestedWeightKg: number;
    remnantWeightKg: number;
    billedWeightKg: number;
}

const SIX_METERS_MM = 6000;
const TWELVE_METERS_MM = 12000;

/**
 * Catalog transcribed from the company system screenshots supplied by
 * Luís on 2026-12-29. The second designation number is kg/m.
 */
const CATALOG_ROWS: Array<[string, 'I' | 'H', string, number]> = [
    ['11290', 'I', 'W150', 9.2],
    ['11291', 'I', 'W150', 10.4],
    ['10194', 'I', 'W150', 13.0],
    ['10242', 'I', 'W150', 18.0],
    ['10332', 'I', 'W150', 22.5],
    ['11018', 'H', 'W150', 24.0],
    ['10243', 'I', 'W150', 29.8],
    ['10777', 'H', 'W150', 37.1],
    ['10513', 'I', 'W200', 15.0],
    ['10244', 'I', 'W200', 19.3],
    ['10184', 'I', 'W200', 22.5],
    ['139', 'I', 'W200', 26.6],
    ['10193', 'I', 'W200', 31.3],
    ['10245', 'H', 'W200', 35.9],
    ['10781', 'H', 'W200', 41.7],
    ['10246', 'H', 'W200', 46.1],
    ['10333', 'I', 'W200', 53.0],
    ['10784', 'H', 'W200', 59.0],
    ['10910', 'H', 'W200', 71.0],
    ['10323', 'I', 'W250', 17.9],
    ['10318', 'I', 'W250', 22.3],
    ['10319', 'I', 'W250', 25.3],
    ['10247', 'I', 'W250', 28.4],
    ['10185', 'I', 'W250', 32.7],
    ['387', 'I', 'W250', 38.5],
    ['10902', 'I', 'W250', 44.8],
    ['10320', 'H', 'W250', 62.0],
    ['10317', 'H', 'W250', 73.0],
    ['10382', 'H', 'W250', 85.0],
    ['10338', 'I', 'W310', 21.0],
    ['10866', 'I', 'W310', 23.8],
    ['10796', 'I', 'W310', 28.3],
    ['10917', 'I', 'W310', 32.7],
    ['10642', 'I', 'W310', 38.7],
    ['10186', 'I', 'W310', 44.5],
    ['531', 'I', 'W310', 52.0],
    ['10795', 'H', 'W310', 79.0],
    ['10321', 'H', 'W310', 93.0],
    ['10266', 'I', 'W310', 107.0],
    ['10339', 'I', 'W360', 32.9],
    ['10863', 'I', 'W360', 39.0],
    ['10785', 'I', 'W360', 44.6],
    ['10864', 'I', 'W360', 51.0],
    ['11021', 'I', 'W360', 58.0],
    ['10340', 'I', 'W360', 64.0],
    ['10674', 'I', 'W360', 72.0],
    ['10334', 'I', 'W360', 79.0],
    ['10919', 'H', 'W360', 91.0],
    ['11288', 'H', 'W360', 101.0],
    ['10749', 'H', 'W360', 110.0],
    ['10335', 'I', 'W410', 38.8],
    ['10741', 'I', 'W410', 46.1],
    ['10797', 'I', 'W410', 53.0],
    ['10774', 'I', 'W410', 60.0],
    ['11089', 'I', 'W410', 67.0],
    ['10670', 'I', 'W410', 75.0],
    ['10202', 'I', 'W460', 52.0],
    ['10832', 'I', 'W460', 60.0],
    ['10858', 'I', 'W460', 74.0],
    ['10203', 'I', 'W460', 82.0],
    ['10643', 'I', 'W460', 89.0],
    ['10592', 'I', 'W530', 66.0],
    ['10830', 'I', 'W530', 72.0],
    ['10849', 'I', 'W530', 74.0],
    ['10593', 'I', 'W530', 82.0],
    ['10865', 'I', 'W530', 85.0],
    ['10646', 'I', 'W610', 101.0],
    ['10775', 'I', 'W610', 113.0],
    ['10671', 'I', 'W610', 125.0],
];

export const W_PROFILE_CATALOG: WProfile[] = CATALOG_ROWS.map(
    ([code, shape, designation, weightKgPerMeter]) => ({
        code,
        shape,
        designation,
        weightKgPerMeter,
        grade: 'A572GR50',
    }),
);

export function findWProfile(code: string): WProfile | undefined {
    return W_PROFILE_CATALOG.find((profile) => profile.code === code);
}

function normalizeSearch(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/,/g, '.')
        .replace(/[^a-z0-9.]/g, '');
}

export function searchWProfiles(query: string): WProfile[] {
    const terms = query
        .split(/\s+/)
        .map(normalizeSearch)
        .filter(Boolean);
    if (terms.length === 0) return W_PROFILE_CATALOG;
    return W_PROFILE_CATALOG.filter((profile) => {
        const searchable = normalizeSearch(
            `${profile.code} PF ${profile.shape} ${profile.designation} x ${profile.weightKgPerMeter} ${profile.grade}`,
        );
        return terms.every((term) => searchable.includes(term));
    });
}

interface LengthDemand {
    lengthMm: number;
    quantity: number;
}

interface PlanScore {
    billedMm: number;
    barCount: number;
    remnantPieceCount: number;
    cutCount: number;
    remnantConcentration: number;
}

function scoreBars(bars: BarPlan[]): PlanScore {
    return {
        billedMm: bars.reduce((sum, bar) => sum + bar.stockLengthMm, 0),
        barCount: bars.length,
        remnantPieceCount: bars.filter((bar) => bar.remnantMm > 0).length,
        cutCount: bars.reduce(
            (sum, bar) =>
                sum +
                Math.max(
                    0,
                    bar.pieceLengthsMm.length - (bar.remnantMm > 0 ? 0 : 1),
                ),
            0,
        ),
        // Prefer fewer, larger remnants when every commercial criterion ties.
        remnantConcentration: bars.reduce(
            (sum, bar) => sum + bar.remnantMm * bar.remnantMm,
            0,
        ),
    };
}

/** Negative when `left` is the better commercial plan. */
function compareBars(left: BarPlan[], right: BarPlan[]): number {
    const a = scoreBars(left);
    const b = scoreBars(right);
    return (
        a.billedMm - b.billedMm ||
        a.barCount - b.barCount ||
        a.remnantPieceCount - b.remnantPieceCount ||
        a.cutCount - b.cutCount ||
        b.remnantConcentration - a.remnantConcentration
    );
}

function allowedStockLengths(mode: StockMode): number[] {
    if (mode === 'sixMetersOnly') return [SIX_METERS_MM];
    if (mode === 'twelveMetersOnly') return [TWELVE_METERS_MM];
    return [SIX_METERS_MM, TWELVE_METERS_MM];
}

function expandDemands(demands: LengthDemand[]): number[] {
    return demands.flatMap((demand) =>
        Array.from({ length: demand.quantity }, () => demand.lengthMm),
    );
}

/**
 * Deterministic best-fit fallback for unusually large state spaces. Several
 * opening rules are tried and scored with the same commercial objective as
 * the exact search.
 */
function heuristicBars(demands: LengthDemand[], mode: StockMode): BarPlan[] {
    const pieces = expandDemands(demands).sort((a, b) => b - a);
    const stockLengths = allowedStockLengths(mode);
    const openingRules: Array<(pieceMm: number) => number> =
        mode === 'automatic'
            ? [
                  (pieceMm) =>
                      pieceMm <= SIX_METERS_MM
                          ? SIX_METERS_MM
                          : TWELVE_METERS_MM,
                  () => TWELVE_METERS_MM,
                  (pieceMm) =>
                      pieceMm <= SIX_METERS_MM / 2
                          ? SIX_METERS_MM
                          : TWELVE_METERS_MM,
              ]
            : [() => stockLengths[0]];

    const candidates = openingRules.map((openingRule) => {
        const bars: BarPlan[] = [];
        for (const pieceMm of pieces) {
            let bestBar: BarPlan | undefined;
            for (const bar of bars) {
                if (
                    bar.remnantMm >= pieceMm &&
                    (!bestBar || bar.remnantMm < bestBar.remnantMm)
                ) {
                    bestBar = bar;
                }
            }
            if (bestBar) {
                bestBar.pieceLengthsMm.push(pieceMm);
                bestBar.remnantMm -= pieceMm;
            } else {
                const stockLengthMm = openingRule(pieceMm);
                bars.push({
                    stockLengthMm,
                    pieceLengthsMm: [pieceMm],
                    remnantMm: stockLengthMm - pieceMm,
                });
            }
        }

        // Two 6 m bars whose pieces fit together become one 12 m bar:
        // same billed length, one less bar to handle.
        if (mode === 'automatic') {
            let merged = true;
            while (merged) {
                merged = false;
                outer: for (let i = 0; i < bars.length; i += 1) {
                    if (bars[i].stockLengthMm !== SIX_METERS_MM) continue;
                    for (let j = i + 1; j < bars.length; j += 1) {
                        if (bars[j].stockLengthMm !== SIX_METERS_MM) continue;
                        const usedMm =
                            SIX_METERS_MM -
                            bars[i].remnantMm +
                            (SIX_METERS_MM - bars[j].remnantMm);
                        if (usedMm <= TWELVE_METERS_MM) {
                            bars[i] = {
                                stockLengthMm: TWELVE_METERS_MM,
                                pieceLengthsMm: [
                                    ...bars[i].pieceLengthsMm,
                                    ...bars[j].pieceLengthsMm,
                                ].sort((a, b) => b - a),
                                remnantMm: TWELVE_METERS_MM - usedMm,
                            };
                            bars.splice(j, 1);
                            merged = true;
                            break outer;
                        }
                    }
                }
            }
        }
        return bars;
    });

    return candidates.sort(compareBars)[0] ?? [];
}

class SearchBudgetExceeded extends Error {}

const MAX_EXACT_SEARCH_NODES = 250000;

/**
 * Exact memoized search over remaining quantities. Each branch opens one
 * bar containing at least one piece of the largest remaining length, which
 * removes permutations of the same plan. A node budget protects the browser
 * from pathological orders; those fall back to the deterministic heuristic.
 */
function exactBars(demands: LengthDemand[], mode: StockMode): BarPlan[] {
    const stockLengths = allowedStockLengths(mode);
    const memo = new Map<string, BarPlan[]>();
    let visitedNodes = 0;

    const solve = (remaining: number[]): BarPlan[] => {
        if (remaining.every((quantity) => quantity === 0)) return [];
        const key = remaining.join(',');
        const cached = memo.get(key);
        if (cached) return cached;

        visitedNodes += 1;
        if (visitedNodes > MAX_EXACT_SEARCH_NODES) {
            throw new SearchBudgetExceeded();
        }

        const firstIndex = remaining.findIndex((quantity) => quantity > 0);
        let best: BarPlan[] | undefined;

        for (const stockLengthMm of stockLengths) {
            if (demands[firstIndex].lengthMm > stockLengthMm) continue;

            const pattern = new Array<number>(demands.length).fill(0);
            const generatePattern = (
                index: number,
                capacityLeftMm: number,
            ): void => {
                if (index === demands.length) {
                    if (pattern[firstIndex] === 0) return;
                    const nextRemaining = remaining.map(
                        (quantity, i) => quantity - pattern[i],
                    );
                    const pieceLengthsMm = pattern.flatMap((quantity, i) =>
                        Array.from(
                            { length: quantity },
                            () => demands[i].lengthMm,
                        ),
                    );
                    const usedMm = pieceLengthsMm.reduce(
                        (sum, lengthMm) => sum + lengthMm,
                        0,
                    );
                    const candidate = [
                        {
                            stockLengthMm,
                            pieceLengthsMm,
                            remnantMm: stockLengthMm - usedMm,
                        },
                        ...solve(nextRemaining),
                    ];
                    if (!best || compareBars(candidate, best) < 0) {
                        best = candidate;
                    }
                    return;
                }

                const maxQuantity = Math.min(
                    remaining[index],
                    Math.floor(capacityLeftMm / demands[index].lengthMm),
                );
                const minQuantity = index === firstIndex ? 1 : 0;
                // fuller bars first, so a strong incumbent is found early
                for (
                    let quantity = maxQuantity;
                    quantity >= minQuantity;
                    quantity -= 1
                ) {
                    pattern[index] = quantity;
                    generatePattern(
                        index + 1,
                        capacityLeftMm - quantity * demands[index].lengthMm,
                    );
                }
                pattern[index] = 0;
            };

            generatePattern(
                firstIndex,
                stockLengthMm,
            );
        }

        if (!best) {
            throw new Error('No feasible bar plan for the requested pieces.');
        }
        memo.set(key, best);
        return best;
    };

    return solve(demands.map((demand) => demand.quantity));
}

function optimizeBars(demands: LengthDemand[], mode: StockMode): BarPlan[] {
    const sortedDemands = [...demands].sort(
        (a, b) => b.lengthMm - a.lengthMm,
    );
    let bars: BarPlan[];
    try {
        bars = exactBars(sortedDemands, mode);
    } catch (error) {
        if (!(error instanceof SearchBudgetExceeded)) throw error;
        bars = heuristicBars(sortedDemands, mode);
    }

    return bars
        .map((bar) => ({
            ...bar,
            pieceLengthsMm: [...bar.pieceLengthsMm].sort((a, b) => b - a),
        }))
        .sort(
            (a, b) =>
                b.stockLengthMm - a.stockLengthMm ||
                b.pieceLengthsMm.length - a.pieceLengthsMm.length ||
                a.remnantMm - b.remnantMm,
        );
}

function groupRemnants(bars: BarPlan[]): RemnantGroup[] {
    const groups = new Map<number, number>();
    for (const bar of bars) {
        if (bar.remnantMm > 0) {
            groups.set(bar.remnantMm, (groups.get(bar.remnantMm) ?? 0) + 1);
        }
    }
    return [...groups.entries()]
        .map(([lengthMm, quantity]) => ({ lengthMm, quantity }))
        .sort((a, b) => b.lengthMm - a.lengthMm);
}

export function calculateWProfileOrder(
    lines: WProfileOrderLine[],
    stockMode: StockMode,
): WProfileOrderResult {
    const unplaced: UnplacedLine[] = [];
    const linesByProfile = new Map<string, WProfileOrderLine[]>();

    for (const line of lines) {
        const profile = findWProfile(line.profileCode);
        const quantity = Math.floor(line.quantity);
        const lengthMm = Math.round(line.lengthMeters * 1000);
        if (!profile || quantity <= 0 || lengthMm <= 0) continue;

        if (lengthMm > TWELVE_METERS_MM) {
            unplaced.push({
                profileCode: line.profileCode,
                quantity,
                lengthMeters: line.lengthMeters,
                reason: 'Comprimento maior que a barra de 12 m.',
            });
            continue;
        }
        if (stockMode === 'sixMetersOnly' && lengthMm > SIX_METERS_MM) {
            unplaced.push({
                profileCode: line.profileCode,
                quantity,
                lengthMeters: line.lengthMeters,
                reason: 'Peça maior que 6 m no modo Só 6 m.',
            });
            continue;
        }

        const normalizedLine = { ...line, quantity };
        const existing = linesByProfile.get(line.profileCode);
        if (existing) existing.push(normalizedLine);
        else linesByProfile.set(line.profileCode, [normalizedLine]);
    }

    const profiles: ProfileCuttingResult[] = [];
    for (const [profileCode, profileLines] of linesByProfile) {
        const profile = findWProfile(profileCode);
        if (!profile) continue;

        const demandByLength = new Map<number, number>();
        for (const line of profileLines) {
            const lengthMm = Math.round(line.lengthMeters * 1000);
            demandByLength.set(
                lengthMm,
                (demandByLength.get(lengthMm) ?? 0) + line.quantity,
            );
        }
        const demands = [...demandByLength.entries()].map(
            ([lengthMm, quantity]) => ({ lengthMm, quantity }),
        );
        const bars = optimizeBars(demands, stockMode);
        const requestedMm = demands.reduce(
            (sum, demand) => sum + demand.lengthMm * demand.quantity,
            0,
        );
        const billedMm = bars.reduce(
            (sum, bar) => sum + bar.stockLengthMm,
            0,
        );
        const remnantMm = billedMm - requestedMm;
        const weightFor = (lengthMm: number) =>
            (lengthMm / 1000) * profile.weightKgPerMeter;

        profiles.push({
            profile,
            lines: profileLines,
            bars,
            sixMeterBarCount: bars.filter(
                (bar) => bar.stockLengthMm === SIX_METERS_MM,
            ).length,
            twelveMeterBarCount: bars.filter(
                (bar) => bar.stockLengthMm === TWELVE_METERS_MM,
            ).length,
            pieceCount: profileLines.reduce(
                (sum, line) => sum + line.quantity,
                0,
            ),
            requestedMm,
            billedMm,
            remnantMm,
            remnants: groupRemnants(bars),
            utilizationPct:
                billedMm > 0 ? (requestedMm / billedMm) * 100 : 0,
            requestedWeightKg: weightFor(requestedMm),
            remnantWeightKg: weightFor(remnantMm),
            billedWeightKg: weightFor(billedMm),
        });
    }

    const sum = (pick: (profile: ProfileCuttingResult) => number) =>
        profiles.reduce((total, profile) => total + pick(profile), 0);
    const requestedMm = sum((profile) => profile.requestedMm);
    const billedMm = sum((profile) => profile.billedMm);

    return {
        stockMode,
        profiles,
        unplaced,
        pieceCount: sum((profile) => profile.pieceCount),
        sixMeterBarCount: sum((profile) => profile.sixMeterBarCount),
        twelveMeterBarCount: sum((profile) => profile.twelveMeterBarCount),
        requestedMm,
        billedMm,
        remnantMm: billedMm - requestedMm,
        utilizationPct: billedMm > 0 ? (requestedMm / billedMm) * 100 : 0,
        requestedWeightKg: sum((profile) => profile.requestedWeightKg),
        remnantWeightKg: sum((profile) => profile.remnantWeightKg),
        billedWeightKg: sum((profile) => profile.billedWeightKg),
    };
}

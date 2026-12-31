import type { PlacedPiece, Remnant } from './nesting';

/**
 * Presentation rules for the visual cutting plan.
 *
 * Green is reserved for reusable remnants. Pieces use a restrained
 * slate/blue-gray scale (varying only in lightness) so the plan reads as a
 * professional production drawing and a small solid piece can never be
 * mistaken for a remnant.
 */
export const PIECE_COLORS = [
    '#cbd5e1',
    '#b6c4d6',
    '#a8b8c8',
    '#d3dbe4',
    '#9fb0c3',
    '#c2cdd9',
    '#8fa3b8',
    '#dbe2ea',
    '#b9c7d4',
    '#a3b5c9',
] as const;

export const REMNANT_FILL = '#dcfce7';
export const REMNANT_STROKE = '#16a34a';

export function pieceColor(pieceId: string): string {
    let hash = 0;
    for (let index = 0; index < pieceId.length; index += 1) {
        hash = (hash * 31 + pieceId.charCodeAt(index)) >>> 0;
    }
    return PIECE_COLORS[hash % PIECE_COLORS.length];
}

export interface PieceLabelLayout {
    /** Wrapped name lines, empty when the piece needs a short identifier. */
    lines: string[];
    fontSize: number;
    dimensionFontSize: number;
    showDimensions: boolean;
    /** True when the drawing should show a short P1/P2 identifier instead. */
    useIdentifier: boolean;
}

const LABEL_FONT_SIZES = [38, 34, 30, 26, 22] as const;
const ESTIMATED_CHARACTER_WIDTH = 0.58;

function wrapLabel(label: string, maxCharacters: number): string[] {
    const words = label.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];

    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
        if (word.length > maxCharacters) return [];
        const candidate = currentLine ? `${currentLine} ${word}` : word;
        if (candidate.length <= maxCharacters) {
            currentLine = candidate;
        } else {
            lines.push(currentLine);
            currentLine = word;
        }
    }
    if (currentLine) lines.push(currentLine);
    return lines;
}

/**
 * Chooses the largest readable label that fits inside a placed piece.
 * A 200 x 200 mm piece gets a wrapped name and dimensions; only pieces too
 * small for that fall back to a short identifier explained below the plan.
 */
export function pieceLabelLayout(placement: PlacedPiece): PieceLabelLayout {
    const label = `${placement.name}${placement.hasHoles ? ' (furos)' : ''}`;
    const availableWidth = Math.max(0, placement.widthMm - 16);
    const availableHeight = Math.max(0, placement.lengthMm - 16);
    const dimensionLabel = `${placement.widthMm} × ${placement.lengthMm} mm${placement.rotated ? ' (girada)' : ''}`;

    for (const fontSize of LABEL_FONT_SIZES) {
        const maxCharacters = Math.floor(
            availableWidth / (fontSize * ESTIMATED_CHARACTER_WIDTH),
        );
        if (maxCharacters < 4) continue;

        const lines = wrapLabel(label, maxCharacters);
        if (lines.length === 0 || lines.length > 3) continue;

        const dimensionFontSize = Math.max(20, fontSize * 0.78);
        const showDimensions =
            dimensionLabel.length *
                dimensionFontSize *
                ESTIMATED_CHARACTER_WIDTH <=
            availableWidth;
        const labelHeight =
            lines.length * fontSize * 1.12 +
            (showDimensions ? dimensionFontSize * 1.25 : 0);

        if (labelHeight <= availableHeight) {
            return {
                lines,
                fontSize,
                dimensionFontSize,
                showDimensions,
                useIdentifier: false,
            };
        }
    }

    return {
        lines: [],
        fontSize: 26,
        dimensionFontSize: 20,
        showDimensions: false,
        useIdentifier: true,
    };
}

export interface IdentifiedPieceType {
    identifier: string;
    pieceId: string;
    name: string;
    hasHoles: boolean;
    widthMm: number;
    lengthMm: number;
    quantity: number;
}

/**
 * Assigns P1, P2... only to piece types that have at least one placement too
 * small for an in-piece name. The same identifier is reused for every
 * placement of that type on the sheet.
 */
export function identifiedPieceTypes(
    placements: PlacedPiece[],
): IdentifiedPieceType[] {
    const byPieceId = new Map<string, IdentifiedPieceType>();

    for (const placement of placements) {
        if (!pieceLabelLayout(placement).useIdentifier) continue;
        const existing = byPieceId.get(placement.pieceId);
        if (existing) {
            existing.quantity += 1;
            continue;
        }
        byPieceId.set(placement.pieceId, {
            identifier: `P${byPieceId.size + 1}`,
            pieceId: placement.pieceId,
            name: placement.name,
            hasHoles: placement.hasHoles,
            // The first small placement may be rotated; report the placed
            // dimensions so the legend matches what is drawn.
            widthMm: placement.widthMm,
            lengthMm: placement.lengthMm,
            quantity: 1,
        });
    }

    return [...byPieceId.values()];
}

export function remnantIdentifier(index: number): string {
    return `S${index + 1}`;
}

/** Whether dimensions can be printed inside the remnant, below its S-id. */
export function remnantShowsDimensions(remnant: Remnant): boolean {
    return remnant.widthMm >= 170 && remnant.lengthMm >= 105;
}

import type { ProfileType } from './HandleCalculation.ts';

export interface BendingProfileDimensions {
    thickness: number;
    B?: number;
    A?: number;
    a?: number;
    L1?: number;
    L2?: number;
}

export interface DrawingPoint {
    x: number;
    y: number;
}

export interface DimensionAnnotation {
    id: 'A' | 'B' | 'a' | 'L1' | 'L2';
    valueMm: number;
    orientation: 'horizontal' | 'vertical';
    start: DrawingPoint;
    end: DrawingPoint;
    linePosition: number;
    labelPosition: DrawingPoint;
}

export interface BendingProfileGeometry {
    viewBoxWidth: number;
    viewBoxHeight: number;
    rawPoints: DrawingPoint[];
    points: DrawingPoint[];
    dimensions: DimensionAnnotation[];
    thicknessMm: number;
    thicknessCalloutPoint: DrawingPoint;
    thicknessLabelPosition: DrawingPoint;
    scale: number;
    strokeWidth: number;
}

const VIEW_BOX_WIDTH = 720;
const VIEW_BOX_HEIGHT = 420;
const DRAWING_BOUNDS = {
    left: 112,
    right: 588,
    top: 104,
    bottom: 336,
};
const DIMENSION_OFFSET = 42;
const MIN_STROKE_WIDTH = 3.5;
const MAX_STROKE_WIDTH = 11;

function isPositiveFinite(value: number | undefined): value is number {
    return value !== undefined && Number.isFinite(value) && value > 0;
}

function rawProfilePoints(
    profileType: ProfileType,
    dimensions: BendingProfileDimensions,
): DrawingPoint[] | null {
    const { B, A, a, L1, L2 } = dimensions;

    switch (profileType) {
        case 'udc':
            if (!isPositiveFinite(B) || !isPositiveFinite(A)) return null;
            return [
                { x: 0, y: 0 },
                { x: 0, y: A },
                { x: B, y: A },
                { x: B, y: 0 },
            ];
        case 'enrijecido':
            if (
                !isPositiveFinite(B) ||
                !isPositiveFinite(A) ||
                !isPositiveFinite(a)
            ) {
                return null;
            }
            // The form diagram shows both small flanges turned inward at
            // the top of the channel.
            return [
                { x: a, y: 0 },
                { x: 0, y: 0 },
                { x: 0, y: A },
                { x: B, y: A },
                { x: B, y: 0 },
                { x: B - a, y: 0 },
            ];
        case 'cartola':
            if (
                !isPositiveFinite(B) ||
                !isPositiveFinite(A) ||
                !isPositiveFinite(a)
            ) {
                return null;
            }
            // The form diagram shows a raised top (B), two sides (A), and
            // outward bottom flanges (a).
            return [
                { x: 0, y: A },
                { x: a, y: A },
                { x: a, y: 0 },
                { x: a + B, y: 0 },
                { x: a + B, y: A },
                { x: B + 2 * a, y: A },
            ];
        case 'l':
            if (!isPositiveFinite(L1) || !isPositiveFinite(L2)) return null;
            return [
                { x: 0, y: 0 },
                { x: 0, y: L1 },
                { x: L2, y: L1 },
            ];
        default:
            return null;
    }
}

function midpoint(start: DrawingPoint, end: DrawingPoint): DrawingPoint {
    return {
        x: (start.x + end.x) / 2,
        y: (start.y + end.y) / 2,
    };
}

function horizontalDimension(
    id: DimensionAnnotation['id'],
    valueMm: number,
    start: DrawingPoint,
    end: DrawingPoint,
    linePosition: number,
): DimensionAnnotation {
    return {
        id,
        valueMm,
        orientation: 'horizontal',
        start,
        end,
        linePosition,
        labelPosition: {
            x: (start.x + end.x) / 2,
            y: linePosition,
        },
    };
}

function verticalDimension(
    id: DimensionAnnotation['id'],
    valueMm: number,
    start: DrawingPoint,
    end: DrawingPoint,
    linePosition: number,
): DimensionAnnotation {
    return {
        id,
        valueMm,
        orientation: 'vertical',
        start,
        end,
        linePosition,
        labelPosition: {
            x: linePosition,
            y: (start.y + end.y) / 2,
        },
    };
}

function buildDimensions(
    profileType: ProfileType,
    dimensions: BendingProfileDimensions,
    points: DrawingPoint[],
): DimensionAnnotation[] {
    const minX = Math.min(...points.map((point) => point.x));
    const maxY = Math.max(...points.map((point) => point.y));
    const minY = Math.min(...points.map((point) => point.y));
    const leftDimensionX = minX - DIMENSION_OFFSET;
    const bottomDimensionY = maxY + DIMENSION_OFFSET;
    const topDimensionY = minY - DIMENSION_OFFSET;

    switch (profileType) {
        case 'udc':
            return [
                verticalDimension(
                    'A',
                    dimensions.A as number,
                    points[0],
                    points[1],
                    leftDimensionX,
                ),
                horizontalDimension(
                    'B',
                    dimensions.B as number,
                    points[1],
                    points[2],
                    bottomDimensionY,
                ),
            ];
        case 'enrijecido':
            return [
                horizontalDimension(
                    'a',
                    dimensions.a as number,
                    points[0],
                    points[1],
                    topDimensionY,
                ),
                verticalDimension(
                    'A',
                    dimensions.A as number,
                    points[1],
                    points[2],
                    leftDimensionX,
                ),
                horizontalDimension(
                    'B',
                    dimensions.B as number,
                    points[2],
                    points[3],
                    bottomDimensionY,
                ),
            ];
        case 'cartola':
            return [
                horizontalDimension(
                    'B',
                    dimensions.B as number,
                    points[2],
                    points[3],
                    topDimensionY,
                ),
                verticalDimension(
                    'A',
                    dimensions.A as number,
                    points[2],
                    points[1],
                    leftDimensionX,
                ),
                horizontalDimension(
                    'a',
                    dimensions.a as number,
                    points[0],
                    points[1],
                    bottomDimensionY,
                ),
            ];
        case 'l':
            return [
                verticalDimension(
                    'L1',
                    dimensions.L1 as number,
                    points[0],
                    points[1],
                    leftDimensionX,
                ),
                horizontalDimension(
                    'L2',
                    dimensions.L2 as number,
                    points[1],
                    points[2],
                    bottomDimensionY,
                ),
            ];
        default:
            return [];
    }
}

function thicknessCalloutPoint(
    profileType: ProfileType,
    points: DrawingPoint[],
): DrawingPoint {
    switch (profileType) {
        case 'udc':
            return midpoint(points[2], points[3]);
        case 'enrijecido':
            return midpoint(points[3], points[4]);
        case 'cartola':
            return midpoint(points[3], points[4]);
        case 'l':
            return {
                x: points[1].x + (points[2].x - points[1].x) * 0.72,
                y: points[1].y,
            };
        default:
            return points[0];
    }
}

/**
 * Builds a proportional cross-section drawing from the same dimensions used
 * by the existing weight calculation. The centerline keeps the entered
 * proportions; only the rendered sheet thickness is clamped so very thin or
 * very thick sheets remain legible. The numeric thickness is shown as a
 * callout instead of relying on stroke width alone.
 */
export function buildBendingProfileGeometry(
    profileType: ProfileType,
    dimensions: BendingProfileDimensions,
): BendingProfileGeometry | null {
    if (!isPositiveFinite(dimensions.thickness)) return null;

    const rawPoints = rawProfilePoints(profileType, dimensions);
    if (!rawPoints) return null;

    const rawMinX = Math.min(...rawPoints.map((point) => point.x));
    const rawMaxX = Math.max(...rawPoints.map((point) => point.x));
    const rawMinY = Math.min(...rawPoints.map((point) => point.y));
    const rawMaxY = Math.max(...rawPoints.map((point) => point.y));
    const rawWidth = rawMaxX - rawMinX;
    const rawHeight = rawMaxY - rawMinY;
    if (rawWidth <= 0 || rawHeight <= 0) return null;

    const availableWidth = DRAWING_BOUNDS.right - DRAWING_BOUNDS.left;
    const availableHeight = DRAWING_BOUNDS.bottom - DRAWING_BOUNDS.top;
    const scale = Math.min(
        availableWidth / rawWidth,
        availableHeight / rawHeight,
    );
    const drawnWidth = rawWidth * scale;
    const drawnHeight = rawHeight * scale;
    const originX = DRAWING_BOUNDS.left + (availableWidth - drawnWidth) / 2;
    const originY = DRAWING_BOUNDS.top + (availableHeight - drawnHeight) / 2;

    const points = rawPoints.map((point) => ({
        x: originX + (point.x - rawMinX) * scale,
        y: originY + (point.y - rawMinY) * scale,
    }));
    const calloutPoint = thicknessCalloutPoint(profileType, points);

    return {
        viewBoxWidth: VIEW_BOX_WIDTH,
        viewBoxHeight: VIEW_BOX_HEIGHT,
        rawPoints,
        points,
        dimensions: buildDimensions(profileType, dimensions, points),
        thicknessMm: dimensions.thickness,
        thicknessCalloutPoint: calloutPoint,
        thicknessLabelPosition: {
            x: 652,
            y: Math.min(
                Math.max(calloutPoint.y, 58),
                VIEW_BOX_HEIGHT - 58,
            ),
        },
        scale,
        strokeWidth: Math.min(
            MAX_STROKE_WIDTH,
            Math.max(MIN_STROKE_WIDTH, dimensions.thickness * scale),
        ),
    };
}

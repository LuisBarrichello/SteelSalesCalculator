import assert from 'node:assert/strict';
import test from 'node:test';
import { buildBendingProfileGeometry } from '../src/components/calculators/calculatorDobrasEspeciais/bendingProfileGeometry.ts';

function closeTo(actual: number, expected: number): void {
    assert.ok(
        Math.abs(actual - expected) < 0.001,
        `expected ${actual} to be close to ${expected}`,
    );
}

function segmentLength(
    start: { x: number; y: number },
    end: { x: number; y: number },
): number {
    return Math.hypot(end.x - start.x, end.y - start.y);
}

test('UDC drawing keeps the entered proportions and dimensions', () => {
    const geometry = buildBendingProfileGeometry('udc', {
        thickness: 3,
        B: 50,
        A: 50,
    });

    assert.ok(geometry);
    assert.deepEqual(geometry.rawPoints, [
        { x: 0, y: 0 },
        { x: 0, y: 50 },
        { x: 50, y: 50 },
        { x: 50, y: 0 },
    ]);
    closeTo(
        segmentLength(geometry.points[0], geometry.points[1]),
        segmentLength(geometry.points[1], geometry.points[2]),
    );
    assert.deepEqual(
        geometry.dimensions.map(({ id, valueMm }) => [id, valueMm]),
        [
            ['A', 50],
            ['B', 50],
        ],
    );
    assert.equal(geometry.thicknessMm, 3);
});

test('stiffened profile turns both small flanges inward', () => {
    const geometry = buildBendingProfileGeometry('enrijecido', {
        thickness: 3.75,
        B: 100,
        A: 75,
        a: 20,
    });

    assert.ok(geometry);
    assert.deepEqual(geometry.rawPoints, [
        { x: 20, y: 0 },
        { x: 0, y: 0 },
        { x: 0, y: 75 },
        { x: 100, y: 75 },
        { x: 100, y: 0 },
        { x: 80, y: 0 },
    ]);
    assert.deepEqual(
        geometry.dimensions.map((dimension) => dimension.id),
        ['a', 'A', 'B'],
    );
});

test('hat profile has a raised B top and outward bottom flanges', () => {
    const geometry = buildBendingProfileGeometry('cartola', {
        thickness: 2.65,
        B: 80,
        A: 60,
        a: 25,
    });

    assert.ok(geometry);
    assert.deepEqual(geometry.rawPoints, [
        { x: 0, y: 60 },
        { x: 25, y: 60 },
        { x: 25, y: 0 },
        { x: 105, y: 0 },
        { x: 105, y: 60 },
        { x: 130, y: 60 },
    ]);
    assert.deepEqual(
        geometry.dimensions.map(({ id, valueMm }) => [id, valueMm]),
        [
            ['B', 80],
            ['A', 60],
            ['a', 25],
        ],
    );
});

test('angle profile uses L1 vertically and L2 horizontally', () => {
    const geometry = buildBendingProfileGeometry('l', {
        thickness: 4.75,
        L1: 75,
        L2: 50,
    });

    assert.ok(geometry);
    assert.deepEqual(geometry.rawPoints, [
        { x: 0, y: 0 },
        { x: 0, y: 75 },
        { x: 50, y: 75 },
    ]);
    closeTo(
        segmentLength(geometry.points[0], geometry.points[1]) /
            segmentLength(geometry.points[1], geometry.points[2]),
        1.5,
    );
    assert.deepEqual(
        geometry.dimensions.map((dimension) => dimension.id),
        ['L1', 'L2'],
    );
});

test('extreme proportions stay inside the drawing area', () => {
    const wide = buildBendingProfileGeometry('udc', {
        thickness: 1.5,
        B: 1000,
        A: 10,
    });
    const tall = buildBendingProfileGeometry('udc', {
        thickness: 9.5,
        B: 10,
        A: 1000,
    });

    for (const geometry of [wide, tall]) {
        assert.ok(geometry);
        for (const point of geometry.points) {
            assert.ok(point.x >= 112 && point.x <= 588);
            assert.ok(point.y >= 104 && point.y <= 336);
        }
        for (const dimension of geometry.dimensions) {
            assert.ok(dimension.linePosition >= 0);
            assert.ok(
                dimension.linePosition <=
                    (dimension.orientation === 'horizontal'
                        ? geometry.viewBoxHeight
                        : geometry.viewBoxWidth),
            );
        }
    }

    assert.ok(wide);
    assert.ok(tall);
    assert.equal(wide.strokeWidth, 3.5);
    assert.equal(tall.strokeWidth, 3.5);

    const thickSmallProfile = buildBendingProfileGeometry('udc', {
        thickness: 9.5,
        B: 10,
        A: 10,
    });
    assert.ok(thickSmallProfile);
    assert.equal(thickSmallProfile.strokeWidth, 11);
});

test('incomplete historical results do not produce a drawing', () => {
    assert.equal(
        buildBendingProfileGeometry('udc', { thickness: 3, B: 50 }),
        null,
    );
    assert.equal(
        buildBendingProfileGeometry('cartola', {
            thickness: 3,
            B: 80,
            A: 60,
            a: 0,
        }),
        null,
    );
    assert.equal(
        buildBendingProfileGeometry('l', {
            thickness: Number.NaN,
            L1: 50,
            L2: 50,
        }),
        null,
    );
});

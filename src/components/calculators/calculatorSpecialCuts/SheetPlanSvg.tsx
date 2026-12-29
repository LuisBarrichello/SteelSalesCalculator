import type { SheetPlan } from './nesting';

const PALETTE = [
    '#93c5fd',
    '#fca5a5',
    '#86efac',
    '#fcd34d',
    '#c4b5fd',
    '#67e8f9',
    '#f9a8d4',
    '#fdba74',
    '#a5b4fc',
    '#6ee7b7',
];

function colorFor(pieceId: string): string {
    let hash = 0;
    for (let i = 0; i < pieceId.length; i += 1) {
        hash = (hash * 31 + pieceId.charCodeAt(i)) >>> 0;
    }
    return PALETTE[hash % PALETTE.length];
}

function formatMm(value: number): string {
    return value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}

interface SheetPlanSvgProps {
    plan: SheetPlan;
}

/**
 * Visual cutting plan for one sheet (SVG in millimetres, true scale).
 * Pieces are colored by type; reusable remnants are dashed green.
 */
function SheetPlanSvg({ plan }: SheetPlanSvgProps) {
    const { sheetWidthMm, sheetLengthMm } = plan;
    const labelFont = Math.max(34, sheetWidthMm * 0.032);
    const smallFont = labelFont * 0.72;

    return (
        <figure className="w-full">
            <svg
                viewBox={`0 0 ${sheetWidthMm} ${sheetLengthMm}`}
                className="w-full h-auto max-h-[70vh] bg-white border-2 border-steel-700"
                role="img"
                aria-label={`Plano de corte da chapa ${plan.sheetIndex}, ${formatMm(sheetWidthMm)} por ${formatMm(sheetLengthMm)} milímetros`}
            >
                {/* Reusable remnants */}
                {plan.remnants.map((remnant, index) => (
                    <g key={`remnant-${index}`}>
                        <rect
                            x={remnant.xMm}
                            y={remnant.yMm}
                            width={remnant.widthMm}
                            height={remnant.lengthMm}
                            fill="#dcfce7"
                            stroke="#16a34a"
                            strokeWidth={4}
                            strokeDasharray="18 12"
                        />
                        {remnant.widthMm > 260 && remnant.lengthMm > 120 && (
                            <text
                                x={remnant.xMm + remnant.widthMm / 2}
                                y={remnant.yMm + remnant.lengthMm / 2}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fontSize={smallFont}
                                fill="#166534"
                            >
                                Sobra {formatMm(remnant.widthMm)} ×{' '}
                                {formatMm(remnant.lengthMm)}
                            </text>
                        )}
                    </g>
                ))}

                {/* Pieces */}
                {plan.placements.map((placement, index) => {
                    const centerX = placement.xMm + placement.widthMm / 2;
                    const centerY = placement.yMm + placement.lengthMm / 2;
                    const showName =
                        placement.widthMm > 200 && placement.lengthMm > 90;
                    const showDims =
                        placement.widthMm > 200 && placement.lengthMm > 170;
                    return (
                        <g key={`placement-${index}`}>
                            <rect
                                x={placement.xMm}
                                y={placement.yMm}
                                width={placement.widthMm}
                                height={placement.lengthMm}
                                fill={colorFor(placement.pieceId)}
                                stroke="#1e293b"
                                strokeWidth={3}
                            />
                            {showName && (
                                <text
                                    x={centerX}
                                    y={
                                        showDims
                                            ? centerY - labelFont * 0.55
                                            : centerY
                                    }
                                    textAnchor="middle"
                                    dominantBaseline="middle"
                                    fontSize={labelFont}
                                    fontWeight={600}
                                    fill="#0f172a"
                                >
                                    {placement.name}
                                    {placement.hasHoles ? ' (furos)' : ''}
                                </text>
                            )}
                            {showDims && (
                                <text
                                    x={centerX}
                                    y={centerY + labelFont * 0.65}
                                    textAnchor="middle"
                                    dominantBaseline="middle"
                                    fontSize={smallFont}
                                    fill="#334155"
                                >
                                    {formatMm(placement.widthMm)} ×{' '}
                                    {formatMm(placement.lengthMm)} mm
                                    {placement.rotated ? ' (girada)' : ''}
                                </text>
                            )}
                        </g>
                    );
                })}
            </svg>
            <figcaption className="mt-2 text-sm text-steel-600 text-center">
                Chapa {plan.sheetIndex} — {formatMm(sheetWidthMm)} ×{' '}
                {formatMm(sheetLengthMm)} mm · {plan.placements.length} peça(s)
                · aproveitamento{' '}
                {plan.utilizationPct.toLocaleString('pt-BR', {
                    maximumFractionDigits: 1,
                })}
                %
            </figcaption>
        </figure>
    );
}

export default SheetPlanSvg;

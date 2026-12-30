import { useId } from 'react';
import type { BendingResult } from './HandleCalculation';
import { PROFILE_LABELS } from './HandleCalculation';
import {
    buildBendingProfileGeometry,
    type DimensionAnnotation,
    type DrawingPoint,
} from './bendingProfileGeometry';

interface Props {
    result: BendingResult;
}

function formatMillimeters(value: number): string {
    return new Intl.NumberFormat('pt-BR', {
        maximumFractionDigits: 2,
    }).format(value);
}

function dimensionText(dimension: DimensionAnnotation): string {
    return `${dimension.id} = ${formatMillimeters(dimension.valueMm)} mm`;
}

function DimensionLine({
    dimension,
    markerId,
}: {
    dimension: DimensionAnnotation;
    markerId: string;
}) {
    const isHorizontal = dimension.orientation === 'horizontal';
    const lineStart: DrawingPoint = isHorizontal
        ? { x: dimension.start.x, y: dimension.linePosition }
        : { x: dimension.linePosition, y: dimension.start.y };
    const lineEnd: DrawingPoint = isHorizontal
        ? { x: dimension.end.x, y: dimension.linePosition }
        : { x: dimension.linePosition, y: dimension.end.y };
    const label = dimensionText(dimension);

    return (
        <g className="text-slate-600">
            <line
                x1={dimension.start.x}
                y1={dimension.start.y}
                x2={lineStart.x}
                y2={lineStart.y}
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="4 4"
                opacity="0.55"
            />
            <line
                x1={dimension.end.x}
                y1={dimension.end.y}
                x2={lineEnd.x}
                y2={lineEnd.y}
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="4 4"
                opacity="0.55"
            />
            <line
                x1={lineStart.x}
                y1={lineStart.y}
                x2={lineEnd.x}
                y2={lineEnd.y}
                stroke="currentColor"
                strokeWidth="1.5"
                markerStart={`url(#${markerId})`}
                markerEnd={`url(#${markerId})`}
            />
            <text
                x={dimension.labelPosition.x}
                y={dimension.labelPosition.y}
                textAnchor="middle"
                dominantBaseline="middle"
                transform={
                    isHorizontal
                        ? undefined
                        : `rotate(-90 ${dimension.labelPosition.x} ${dimension.labelPosition.y})`
                }
                className="fill-slate-700 text-[17px] font-semibold"
                style={{
                    paintOrder: 'stroke',
                    stroke: '#ffffff',
                    strokeWidth: 6,
                    strokeLinejoin: 'round',
                }}>
                {label}
            </text>
        </g>
    );
}

export default function BendingProfileDrawing({ result }: Props) {
    const markerId = useId().replace(/:/g, '');
    const profileLabel =
        PROFILE_LABELS[result.profileType] ?? 'Perfil dobrado';
    const geometry = buildBendingProfileGeometry(result.profileType, result);

    if (!geometry) {
        return (
            <div className="rounded-xl border border-dashed border-steel-300 bg-steel-50 px-4 py-6 text-center text-sm text-steel-600">
                Desenho indisponível para este cálculo salvo, porque as
                medidas da seção não estão completas no histórico.
            </div>
        );
    }

    const dimensionSummary = geometry.dimensions
        .map(dimensionText)
        .join(', ');
    const description = `Seção transversal proporcional do perfil ${profileLabel}. Cotas: ${dimensionSummary}. Espessura da chapa: ${formatMillimeters(geometry.thicknessMm)} milímetros.`;
    const polylinePoints = geometry.points
        .map((point) => `${point.x},${point.y}`)
        .join(' ');
    const callout = geometry.thicknessCalloutPoint;
    const calloutLabel = geometry.thicknessLabelPosition;
    const calloutElbowX = Math.min(callout.x + 34, calloutLabel.x - 42);

    return (
        <figure className="break-inside-avoid rounded-xl border border-steel-200 bg-white px-3 py-4 sm:px-6">
            <svg
                viewBox={`0 0 ${geometry.viewBoxWidth} ${geometry.viewBoxHeight}`}
                role="img"
                aria-label={description}
                className="mx-auto block h-auto w-full max-w-3xl print:max-h-[105mm]">
                <title>{`Desenho da dobra — ${profileLabel}`}</title>
                <desc>{description}</desc>
                <defs>
                    <marker
                        id={markerId}
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="6"
                        markerHeight="6"
                        orient="auto-start-reverse">
                        <path d="M 0 0 L 10 5 L 0 10 z" className="fill-slate-600" />
                    </marker>
                </defs>

                <text
                    x={geometry.viewBoxWidth / 2}
                    y="26"
                    textAnchor="middle"
                    className="fill-steel-900 text-[20px] font-bold">
                    {profileLabel}
                </text>
                <text
                    x={geometry.viewBoxWidth / 2}
                    y="48"
                    textAnchor="middle"
                    className="fill-slate-500 text-[14px]">
                    Seção transversal — cotas em mm
                </text>

                {geometry.dimensions.map((dimension) => (
                    <DimensionLine
                        key={dimension.id}
                        dimension={dimension}
                        markerId={markerId}
                    />
                ))}

                <polyline
                    points={polylinePoints}
                    fill="none"
                    className="stroke-indigo-700"
                    strokeWidth={geometry.strokeWidth}
                    strokeLinecap="square"
                    strokeLinejoin="round"
                />

                <g className="text-slate-600">
                    <path
                        d={`M ${callout.x} ${callout.y} L ${calloutElbowX} ${calloutLabel.y} L ${calloutLabel.x - 38} ${calloutLabel.y}`}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                    />
                    <circle
                        cx={callout.x}
                        cy={callout.y}
                        r="3.5"
                        className="fill-white stroke-slate-600"
                        strokeWidth="1.5"
                    />
                    <text
                        x={calloutLabel.x}
                        y={calloutLabel.y - 10}
                        textAnchor="middle"
                        className="fill-slate-500 text-[13px] font-semibold uppercase">
                        Espessura
                    </text>
                    <text
                        x={calloutLabel.x}
                        y={calloutLabel.y + 15}
                        textAnchor="middle"
                        className="fill-slate-800 text-[18px] font-bold">
                        {formatMillimeters(geometry.thicknessMm)} mm
                    </text>
                </g>
            </svg>
            <figcaption className="mt-1 text-center text-xs text-steel-500">
                Desenho proporcional às medidas informadas. Confira as cotas
                antes de formalizar o pedido.
            </figcaption>
        </figure>
    );
}

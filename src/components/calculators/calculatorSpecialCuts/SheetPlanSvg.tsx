import { useMemo, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw, Search, X } from 'lucide-react';
import type { SheetPlan } from './nesting';
import {
    identifiedPieceTypes,
    pieceColor,
    pieceLabelLayout,
    REMNANT_FILL,
    REMNANT_STROKE,
    remnantIdentifier,
    remnantShowsDimensions,
    type IdentifiedPieceType,
} from './sheetPlanPresentation';

function formatMm(value: number): string {
    return value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}

function formatArea(value: number): string {
    return value.toLocaleString('pt-BR', {
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
    });
}

interface SheetPlanGraphicProps {
    plan: SheetPlan;
    identifiedPieces: IdentifiedPieceType[];
    className?: string;
}

function SheetPlanGraphic({
    plan,
    identifiedPieces,
    className,
}: SheetPlanGraphicProps) {
    const { sheetWidthMm, sheetLengthMm } = plan;
    const identifierByPieceId = new Map(
        identifiedPieces.map((piece) => [piece.pieceId, piece.identifier]),
    );

    return (
        <svg
            viewBox={`0 0 ${sheetWidthMm} ${sheetLengthMm}`}
            className={
                className ??
                'mx-auto block h-auto max-h-[70vh] w-full max-w-full border-2 border-steel-700 bg-white print:max-h-[135mm] print:w-auto print:[print-color-adjust:exact]'
            }
            role="img"
            aria-label={`Plano de corte da chapa ${plan.sheetIndex}, ${formatMm(sheetWidthMm)} por ${formatMm(sheetLengthMm)} milímetros`}
        >
            {/* Reusable remnants: green is reserved exclusively for these. */}
            {plan.remnants.map((remnant, index) => {
                const identifier = remnantIdentifier(index);
                const centerX = remnant.xMm + remnant.widthMm / 2;
                const centerY = remnant.yMm + remnant.lengthMm / 2;
                const showDimensions = remnantShowsDimensions(remnant);
                const identifierFontSize = Math.max(
                    20,
                    Math.min(34, remnant.widthMm / 4, remnant.lengthMm / 2.4),
                );
                return (
                    <g key={`remnant-${index}`}>
                        <title>
                            {identifier} — sobra reaproveitável de{' '}
                            {formatMm(remnant.widthMm)} ×{' '}
                            {formatMm(remnant.lengthMm)} mm
                        </title>
                        <rect
                            x={remnant.xMm}
                            y={remnant.yMm}
                            width={remnant.widthMm}
                            height={remnant.lengthMm}
                            fill={REMNANT_FILL}
                            stroke={REMNANT_STROKE}
                            strokeWidth={4}
                            strokeDasharray="18 12"
                        />
                        <text
                            x={centerX}
                            y={showDimensions ? centerY - 24 : centerY}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fontSize={identifierFontSize}
                            fontWeight={700}
                            fill="#166534"
                            stroke="#ffffff"
                            strokeWidth={5}
                            paintOrder="stroke"
                        >
                            {identifier}
                        </text>
                        {showDimensions && (
                            <text
                                x={centerX}
                                y={centerY + 24}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fontSize={26}
                                fill="#166534"
                            >
                                {formatMm(remnant.widthMm)} ×{' '}
                                {formatMm(remnant.lengthMm)} mm
                            </text>
                        )}
                    </g>
                );
            })}

            {/* Pieces */}
            {plan.placements.map((placement, index) => {
                const centerX = placement.xMm + placement.widthMm / 2;
                const centerY = placement.yMm + placement.lengthMm / 2;
                const layout = pieceLabelLayout(placement);
                const identifier = identifierByPieceId.get(placement.pieceId);
                const lineHeight = layout.fontSize * 1.12;
                const totalLabelHeight =
                    layout.lines.length * lineHeight +
                    (layout.showDimensions
                        ? layout.dimensionFontSize * 1.25
                        : 0);
                const firstLineY =
                    centerY - totalLabelHeight / 2 + lineHeight / 2;
                const identifierFontSize = Math.max(
                    20,
                    Math.min(
                        32,
                        placement.widthMm / 3.5,
                        placement.lengthMm / 2.2,
                    ),
                );

                return (
                    <g key={`placement-${index}`}>
                        <title>
                            {identifier ? `${identifier} — ` : ''}
                            {placement.name}
                            {placement.hasHoles ? ' (furos)' : ''},{' '}
                            {formatMm(placement.widthMm)} ×{' '}
                            {formatMm(placement.lengthMm)} mm
                            {placement.rotated ? ', girada' : ''}
                        </title>
                        <rect
                            x={placement.xMm}
                            y={placement.yMm}
                            width={placement.widthMm}
                            height={placement.lengthMm}
                            fill={pieceColor(placement.pieceId)}
                            stroke="#1e293b"
                            strokeWidth={3}
                        />
                        {layout.useIdentifier && identifier ? (
                            <text
                                x={centerX}
                                y={centerY}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fontSize={identifierFontSize}
                                fontWeight={700}
                                fill="#0f172a"
                                stroke="#ffffff"
                                strokeWidth={5}
                                paintOrder="stroke"
                            >
                                {identifier}
                            </text>
                        ) : (
                            <>
                                <text
                                    x={centerX}
                                    y={firstLineY}
                                    textAnchor="middle"
                                    dominantBaseline="middle"
                                    fontSize={layout.fontSize}
                                    fontWeight={600}
                                    fill="#0f172a"
                                >
                                    {layout.lines.map((line, lineIndex) => (
                                        <tspan
                                            key={`${line}-${lineIndex}`}
                                            x={centerX}
                                            dy={lineIndex === 0 ? 0 : lineHeight}
                                        >
                                            {line}
                                        </tspan>
                                    ))}
                                </text>
                                {layout.showDimensions && (
                                    <text
                                        x={centerX}
                                        y={
                                            firstLineY +
                                            layout.lines.length * lineHeight +
                                            layout.dimensionFontSize * 0.12
                                        }
                                        textAnchor="middle"
                                        dominantBaseline="middle"
                                        fontSize={layout.dimensionFontSize}
                                        fill="#334155"
                                    >
                                        {formatMm(placement.widthMm)} ×{' '}
                                        {formatMm(placement.lengthMm)} mm
                                        {placement.rotated ? ' (girada)' : ''}
                                    </text>
                                )}
                            </>
                        )}
                    </g>
                );
            })}
        </svg>
    );
}

interface SheetPlanDetailsProps {
    plan: SheetPlan;
    identifiedPieces: IdentifiedPieceType[];
}

function SheetPlanDetails({ plan, identifiedPieces }: SheetPlanDetailsProps) {
    return (
        <div className="mt-3 space-y-2 text-left text-sm text-steel-700 print:mt-2 print:space-y-1 print:text-xs">
            <div
                className="flex flex-wrap items-center gap-x-5 gap-y-2"
                aria-label="Legenda do plano de corte"
            >
                <span className="inline-flex items-center gap-2">
                    <span
                        aria-hidden="true"
                        className="inline-block h-4 w-6 border border-steel-800 bg-steel-300"
                    />
                    Peça
                </span>
                <span className="inline-flex items-center gap-2">
                    <span
                        aria-hidden="true"
                        className="inline-block h-4 w-6 border-2 border-dashed border-green-600 bg-green-100"
                    />
                    Sobra reaproveitável
                </span>
            </div>

            {plan.remnants.length > 0 && (
                <p>
                    <strong className="font-semibold text-steel-900">
                        Sobras reaproveitáveis:
                    </strong>{' '}
                    {plan.remnants
                        .map(
                            (remnant, index) =>
                                `${remnantIdentifier(index)} = ${formatMm(remnant.widthMm)} × ${formatMm(remnant.lengthMm)} mm (${formatArea(remnant.areaM2)} m²)`,
                        )
                        .join(' · ')}
                </p>
            )}

            {identifiedPieces.length > 0 && (
                <p>
                    <strong className="font-semibold text-steel-900">
                        Peças pequenas identificadas:
                    </strong>{' '}
                    {identifiedPieces
                        .map(
                            (piece) =>
                                `${piece.identifier} = ${piece.name}${piece.hasHoles ? ' (furos)' : ''}, ${formatMm(piece.widthMm)} × ${formatMm(piece.lengthMm)} mm (${piece.quantity} ocorrência(s))`,
                        )
                        .join(' · ')}
                </p>
            )}
        </div>
    );
}

interface SheetPlanSvgProps {
    plan: SheetPlan;
}

/**
 * Visual cutting plan for one sheet (SVG in millimetres, true scale).
 * Pieces use solid non-green colors; reusable remnants are the only green
 * elements and always carry an S1/S2 identifier explained below the plan.
 */
function SheetPlanSvg({ plan }: SheetPlanSvgProps) {
    const { sheetWidthMm, sheetLengthMm } = plan;
    const identifiedPieces = useMemo(
        () => identifiedPieceTypes(plan.placements),
        [plan.placements],
    );
    const dialogRef = useRef<HTMLDialogElement>(null);
    const openButtonRef = useRef<HTMLButtonElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const [zoom, setZoom] = useState(1);

    const openZoom = () => {
        setZoom(1);
        dialogRef.current?.showModal();
        window.requestAnimationFrame(() => closeButtonRef.current?.focus());
    };

    const closeZoom = () => {
        dialogRef.current?.close();
    };

    return (
        <figure className="w-full">
            <div className="relative">
                <SheetPlanGraphic
                    plan={plan}
                    identifiedPieces={identifiedPieces}
                />
                <button
                    ref={openButtonRef}
                    type="button"
                    onClick={openZoom}
                    className="cursor-pointer absolute right-3 top-3 inline-flex items-center gap-2 rounded-lg border border-steel-300 bg-white/95 px-3 py-2 text-sm font-medium text-steel-800 shadow-sm transition hover:border-steel-500 hover:bg-steel-50 focus:outline-none focus:ring-2 focus:ring-primary-500 print:hidden"
                    aria-label={`Ampliar plano de corte da chapa ${plan.sheetIndex}`}
                >
                    <Search aria-hidden="true" className="h-4 w-4" />
                    Ampliar
                </button>
            </div>

            <SheetPlanDetails
                plan={plan}
                identifiedPieces={identifiedPieces}
            />

            <figcaption className="mt-2 text-center text-sm text-steel-600 print:mt-1 print:text-xs">
                Chapa {plan.sheetIndex} — {formatMm(sheetWidthMm)} ×{' '}
                {formatMm(sheetLengthMm)} mm · {plan.placements.length} peça(s)
                · aproveitamento{' '}
                {plan.utilizationPct.toLocaleString('pt-BR', {
                    maximumFractionDigits: 1,
                })}
                %
            </figcaption>

            <dialog
                ref={dialogRef}
                aria-labelledby={`sheet-plan-zoom-title-${plan.sheetIndex}`}
                className="max-h-[94vh] w-[min(96vw,72rem)] rounded-2xl border border-steel-200 bg-white p-0 shadow-2xl backdrop:bg-steel-950/70 print:hidden"
                onClick={(event) => {
                    if (event.target === event.currentTarget) closeZoom();
                }}
                onClose={() => openButtonRef.current?.focus()}
            >
                <div className="flex max-h-[94vh] flex-col">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-steel-200 bg-steel-50 px-4 py-3">
                        <h3
                            id={`sheet-plan-zoom-title-${plan.sheetIndex}`}
                            className="text-base font-semibold text-steel-900"
                        >
                            Chapa {plan.sheetIndex} — plano ampliado
                        </h3>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() =>
                                    setZoom((current) =>
                                        Math.max(0.75, current - 0.25),
                                    )
                                }
                                disabled={zoom <= 0.75}
                                className="cursor-pointer rounded-lg border border-steel-300 bg-white p-2 text-steel-800 transition hover:border-steel-500 hover:bg-steel-50 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-40"
                                aria-label="Diminuir zoom"
                            >
                                <Minus aria-hidden="true" className="h-4 w-4" />
                            </button>
                            <span
                                className="min-w-14 text-center text-sm font-medium text-steel-700"
                                aria-live="polite"
                            >
                                {Math.round(zoom * 100)}%
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    setZoom((current) =>
                                        Math.min(3, current + 0.25),
                                    )
                                }
                                disabled={zoom >= 3}
                                className="cursor-pointer rounded-lg border border-steel-300 bg-white p-2 text-steel-800 transition hover:border-steel-500 hover:bg-steel-50 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-40"
                                aria-label="Aumentar zoom"
                            >
                                <Plus aria-hidden="true" className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setZoom(1)}
                                className="cursor-pointer rounded-lg border border-steel-300 bg-white p-2 text-steel-800 transition hover:border-steel-500 hover:bg-steel-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
                                aria-label="Redefinir zoom"
                            >
                                <RotateCcw
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            </button>
                            <button
                                ref={closeButtonRef}
                                type="button"
                                onClick={closeZoom}
                                className="cursor-pointer inline-flex items-center gap-2 rounded-lg bg-steel-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-steel-800 focus:outline-none focus:ring-2 focus:ring-primary-500"
                            >
                                <X aria-hidden="true" className="h-4 w-4" />
                                Fechar
                            </button>
                        </div>
                    </div>

                    <div className="overflow-auto bg-steel-50 p-4">
                        <div
                            style={{ width: `${zoom * 100}%` }}
                            className="mx-auto min-w-full"
                        >
                            <SheetPlanGraphic
                                plan={plan}
                                identifiedPieces={identifiedPieces}
                                className="h-auto w-full border-2 border-steel-700 bg-white"
                            />
                        </div>
                        <SheetPlanDetails
                            plan={plan}
                            identifiedPieces={identifiedPieces}
                        />
                    </div>
                </div>
            </dialog>
        </figure>
    );
}

export default SheetPlanSvg;

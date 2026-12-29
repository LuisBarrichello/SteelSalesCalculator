import { useRef, useState } from 'react';
import {
    History,
    Plus,
    Printer,
    RotateCcw,
    Scissors,
    Trash2,
} from 'lucide-react';
import Header from '../../common/Header';
import Footer from '../../common/Footer';
import { CalculationHistory } from '../../common/CalculationHistory';
import {
    CalculationHistoryItem,
    useCalculationHistory,
} from '../../../hooks/useCalculationHistory';
import {
    calculateNesting,
    DEFAULT_NESTING_OPTIONS,
    MATERIAL_LABELS,
    MaterialType,
    NestingOptions,
    NestingResult,
    PieceInput,
    ProcessSuggestion,
    resolveThicknessSelection,
    SHEET_SIZES,
    suggestProcess,
    thicknessPresetsForMaterial,
    ThicknessSelection,
    WeightPerM2,
    weightPerM2,
} from './nesting';
import SheetPlanSvg from './SheetPlanSvg';

type SheetChoice = 'auto' | number;

interface SpecialCutsForm {
    material: MaterialType;
    thicknessMm: number;
    thicknessSelection: ThicknessSelection;
    sheetChoice: SheetChoice;
    pieces: PieceInput[];
    options: NestingOptions;
}

interface SpecialCutsResult {
    nesting: NestingResult;
    process: ProcessSuggestion;
    weight: WeightPerM2;
    calculatedAt: string;
}

let nextPieceId = 1;
function newPiece(partial: Partial<PieceInput> = {}): PieceInput {
    const id = `piece-${nextPieceId}`;
    nextPieceId += 1;
    return {
        id,
        name: 'Placa',
        widthMm: 300,
        lengthMm: 250,
        quantity: 1,
        hasHoles: false,
        ...partial,
    };
}

const INITIAL_FORM: SpecialCutsForm = {
    material: 'preta',
    thicknessMm: 9.5,
    thicknessSelection: 'preset',
    sheetChoice: 'auto',
    pieces: [newPiece({ quantity: 8 })],
    options: { ...DEFAULT_NESTING_OPTIONS },
};

function formatNumber(value: number, digits = 2): string {
    return value.toLocaleString('pt-BR', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
    });
}

const inputClass =
    'w-full px-3 py-2 border border-steel-300 rounded-lg bg-white text-steel-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500';
const labelClass = 'block text-sm font-medium text-steel-700 mb-1';

interface NumberFieldProps {
    id: string;
    label: string;
    value: number;
    step?: string;
    min?: string;
    onChange: (value: number) => void;
}

function NumberField({
    id,
    label,
    value,
    step,
    min,
    onChange,
}: NumberFieldProps) {
    return (
        <div>
            <label htmlFor={id} className={labelClass}>
                {label}
            </label>
            <input
                id={id}
                type="number"
                inputMode="decimal"
                className={inputClass}
                value={Number.isFinite(value) ? value : ''}
                step={step ?? 'any'}
                min={min ?? '0'}
                onChange={(event) => onChange(event.target.valueAsNumber)}
            />
        </div>
    );
}

function CalculatorSpecialCuts() {
    const [form, setForm] = useState<SpecialCutsForm>(INITIAL_FORM);
    const [result, setResult] = useState<SpecialCutsResult | null>(null);
    const [resultForm, setResultForm] = useState<SpecialCutsForm | null>(null);
    const [errors, setErrors] = useState<string[]>([]);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const resultRef = useRef<HTMLDivElement>(null);

    const { history, addToHistory, removeFromHistory, clearHistory } =
        useCalculationHistory('cortes-especiais');

    const updatePiece = (id: string, patch: Partial<PieceInput>) => {
        setForm((current) => ({
            ...current,
            pieces: current.pieces.map((piece) =>
                piece.id === id ? { ...piece, ...patch } : piece,
            ),
        }));
    };

    const removePiece = (id: string) => {
        setForm((current) => ({
            ...current,
            pieces:
                current.pieces.length > 1
                    ? current.pieces.filter((piece) => piece.id !== id)
                    : current.pieces,
        }));
    };

    const updateOptions = (patch: Partial<NestingOptions>) => {
        setForm((current) => ({
            ...current,
            options: { ...current.options, ...patch },
        }));
    };

    const updateMaterial = (material: MaterialType) => {
        setForm((current) => ({
            ...current,
            material,
            // Preserve the numeric thickness; it only remains a preset when
            // the new material has that exact table value.
            thicknessSelection: resolveThicknessSelection(
                material,
                current.thicknessMm,
                current.thicknessSelection,
            ),
        }));
    };

    const updateThicknessSelection = (value: string) => {
        if (value === 'custom') {
            setForm((current) => ({
                ...current,
                thicknessSelection: 'custom',
            }));
            return;
        }
        setForm((current) => ({
            ...current,
            thicknessMm: Number(value),
            thicknessSelection: 'preset',
        }));
    };

    const handleCalculate = () => {
        const validationErrors: string[] = [];
        if (!(form.thicknessMm > 0)) {
            validationErrors.push('Informe uma espessura maior que zero.');
        }
        const validPieces = form.pieces.filter(
            (piece) =>
                piece.widthMm > 0 &&
                piece.lengthMm > 0 &&
                Math.floor(piece.quantity) > 0,
        );
        if (validPieces.length === 0) {
            validationErrors.push(
                'Informe ao menos uma peça com largura, comprimento e quantidade maiores que zero.',
            );
        }
        setErrors(validationErrors);
        if (validationErrors.length > 0) {
            setResult(null);
            return;
        }

        const sheet =
            form.sheetChoice === 'auto'
                ? 'auto'
                : SHEET_SIZES[form.sheetChoice];
        const nesting = calculateNesting(form.pieces, sheet, form.options);
        const process = suggestProcess(
            form.thicknessMm,
            validPieces.some((piece) => piece.hasHoles),
        );
        const weight = weightPerM2(form.material, form.thicknessMm);
        const calculated: SpecialCutsResult = {
            nesting,
            process,
            weight,
            calculatedAt: new Date().toLocaleString('pt-BR'),
        };
        setResult(calculated);
        setResultForm(form);

        const totalPieces = validPieces.reduce(
            (sum, piece) => sum + Math.floor(piece.quantity),
            0,
        );
        addToHistory(
            form,
            calculated,
            `${totalPieces} peça(s) | ${MATERIAL_LABELS[form.material]} ${formatNumber(form.thicknessMm)} mm | ${process.label} — ${nesting.sheetCount} chapa(s) ${nesting.sheetSize.label}, aproveitamento ${formatNumber(nesting.utilizationPct, 1)}%`,
        );
        window.setTimeout(
            () => resultRef.current?.scrollIntoView({ behavior: 'smooth' }),
            50,
        );
    };

    const resetForm = () => {
        setForm({ ...INITIAL_FORM, pieces: [newPiece({ quantity: 8 })] });
        setResult(null);
        setResultForm(null);
        setErrors([]);
    };

    const loadCalculation = (item: CalculationHistoryItem) => {
        const savedForm = item.data as unknown as SpecialCutsForm;
        const normalizedForm: SpecialCutsForm = {
            ...savedForm,
            // History saved before the dropdown has no selection field.
            // Infer it without changing the saved numeric thickness.
            thicknessSelection: resolveThicknessSelection(
                savedForm.material,
                savedForm.thicknessMm,
                savedForm.thicknessSelection,
            ),
        };
        setForm(normalizedForm);
        setResultForm(normalizedForm);
        setResult(item.result as unknown as SpecialCutsResult);
        setErrors([]);
        setIsHistoryOpen(false);
    };

    const thicknessPresets = thicknessPresetsForMaterial(form.material);
    const isCustomThickness = form.thicknessSelection === 'custom';

    return (
        <div className="min-h-screen flex flex-col">
            <Header />
            <main className="grow bg-linear-to-br from-steel-50 to-primary-50 py-8">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <h1 className="flex items-center gap-2 text-3xl font-bold text-steel-900">
                                <Scissors className="w-8 h-8 text-primary-600" />
                                Cortes Especiais
                            </h1>
                            <p className="mt-2 text-steel-600">
                                Quantas chapas, como as placas se distribuem,
                                aproveitamento, sobras e plano de corte.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsHistoryOpen(true)}
                            className="print:hidden flex items-center gap-2 px-4 py-2 bg-white border-2 border-steel-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-all shadow-sm"
                        >
                            <History className="w-5 h-5 text-steel-600" />
                            <span className="font-medium text-steel-700">
                                Histórico
                            </span>
                            {history.length > 0 && (
                                <span className="px-2 py-0.5 bg-primary-600 text-white text-xs rounded-full font-bold">
                                    {history.length}
                                </span>
                            )}
                        </button>
                    </div>

                    {/* Form */}
                    <section
                        aria-label="Dados do corte"
                        className="print:hidden bg-white rounded-xl shadow-md p-6 mb-6"
                    >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                            <div>
                                <label
                                    htmlFor="material"
                                    className={labelClass}
                                >
                                    Material
                                </label>
                                <select
                                    id="material"
                                    className={inputClass}
                                    value={form.material}
                                    onChange={(event) =>
                                        updateMaterial(
                                            event.target.value as MaterialType,
                                        )
                                    }
                                >
                                    {(
                                        Object.keys(
                                            MATERIAL_LABELS,
                                        ) as MaterialType[]
                                    ).map((material) => (
                                        <option key={material} value={material}>
                                            {MATERIAL_LABELS[material]}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label
                                    htmlFor="thickness"
                                    className={labelClass}
                                >
                                    Espessura
                                </label>
                                <select
                                    id="thickness"
                                    className={inputClass}
                                    value={
                                        isCustomThickness
                                            ? 'custom'
                                            : String(form.thicknessMm)
                                    }
                                    onChange={(event) =>
                                        updateThicknessSelection(
                                            event.target.value,
                                        )
                                    }
                                >
                                    {thicknessPresets.map((entry) => (
                                        <option
                                            key={entry.thicknessMm}
                                            value={entry.thicknessMm}
                                        >
                                            {entry.designation} —{' '}
                                            {formatNumber(entry.thicknessMm)}{' '}
                                            mm
                                        </option>
                                    ))}
                                    <option value="custom">
                                        Outra espessura
                                    </option>
                                </select>
                                {isCustomThickness && (
                                    <div className="mt-3">
                                        <NumberField
                                            id="custom-thickness"
                                            label="Outra espessura (mm)"
                                            value={form.thicknessMm}
                                            onChange={(thicknessMm) =>
                                                setForm((current) => ({
                                                    ...current,
                                                    thicknessMm,
                                                    thicknessSelection:
                                                        'custom',
                                                }))
                                            }
                                        />
                                        {form.material === 'xadrez' && (
                                            <p className="mt-1 text-xs text-steel-500">
                                                Sem tabela de espessuras
                                                confirmada para chapa xadrez;
                                                informe a espessura
                                                manualmente.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                            <div>
                                <label
                                    htmlFor="sheet-size"
                                    className={labelClass}
                                >
                                    Tamanho da chapa
                                </label>
                                <select
                                    id="sheet-size"
                                    className={inputClass}
                                    value={String(form.sheetChoice)}
                                    onChange={(event) =>
                                        setForm((current) => ({
                                            ...current,
                                            sheetChoice:
                                                event.target.value === 'auto'
                                                    ? 'auto'
                                                    : Number(
                                                          event.target.value,
                                                      ),
                                        }))
                                    }
                                >
                                    <option value="auto">
                                        Automático (menor área total)
                                    </option>
                                    {SHEET_SIZES.map((sheet, index) => (
                                        <option key={sheet.label} value={index}>
                                            {sheet.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <h2 className="text-lg font-semibold text-steel-900 mb-3">
                            Peças
                        </h2>
                        <div className="space-y-4">
                            {form.pieces.map((piece, index) => (
                                <fieldset
                                    key={piece.id}
                                    className="border border-steel-200 rounded-lg p-4"
                                >
                                    <legend className="px-1 text-sm font-medium text-steel-700">
                                        Peça {index + 1}
                                    </legend>
                                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                                        <div className="col-span-2 md:col-span-1">
                                            <label
                                                htmlFor={`${piece.id}-name`}
                                                className={labelClass}
                                            >
                                                Nome
                                            </label>
                                            <input
                                                id={`${piece.id}-name`}
                                                type="text"
                                                className={inputClass}
                                                value={piece.name}
                                                onChange={(event) =>
                                                    updatePiece(piece.id, {
                                                        name: event.target
                                                            .value,
                                                    })
                                                }
                                            />
                                        </div>
                                        <NumberField
                                            id={`${piece.id}-width`}
                                            label="Largura (mm)"
                                            value={piece.widthMm}
                                            onChange={(value) =>
                                                updatePiece(piece.id, {
                                                    widthMm: value,
                                                })
                                            }
                                        />
                                        <NumberField
                                            id={`${piece.id}-length`}
                                            label="Comprimento (mm)"
                                            value={piece.lengthMm}
                                            onChange={(value) =>
                                                updatePiece(piece.id, {
                                                    lengthMm: value,
                                                })
                                            }
                                        />
                                        <NumberField
                                            id={`${piece.id}-quantity`}
                                            label="Quantidade"
                                            value={piece.quantity}
                                            step="1"
                                            min="1"
                                            onChange={(value) =>
                                                updatePiece(piece.id, {
                                                    quantity: value,
                                                })
                                            }
                                        />
                                        <div className="flex items-end gap-2">
                                            <label
                                                htmlFor={`${piece.id}-holes`}
                                                className="flex items-center gap-2 text-sm font-medium text-steel-700 pb-2"
                                            >
                                                <input
                                                    id={`${piece.id}-holes`}
                                                    type="checkbox"
                                                    className="w-4 h-4"
                                                    checked={piece.hasHoles}
                                                    onChange={(event) =>
                                                        updatePiece(piece.id, {
                                                            hasHoles:
                                                                event.target
                                                                    .checked,
                                                        })
                                                    }
                                                />
                                                Tem furos
                                            </label>
                                            <button
                                                type="button"
                                                aria-label={`Remover peça ${index + 1}`}
                                                onClick={() =>
                                                    removePiece(piece.id)
                                                }
                                                className="ml-auto p-2 text-steel-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </div>
                                    {piece.hasHoles && (
                                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-3">
                                            <NumberField
                                                id={`${piece.id}-hole-count`}
                                                label="Qtd. de furos"
                                                value={piece.holeCount ?? 0}
                                                step="1"
                                                onChange={(value) =>
                                                    updatePiece(piece.id, {
                                                        holeCount: value,
                                                    })
                                                }
                                            />
                                            <NumberField
                                                id={`${piece.id}-hole-diameter`}
                                                label="Diâmetro do furo (mm)"
                                                value={
                                                    piece.holeDiameterMm ?? 0
                                                }
                                                onChange={(value) =>
                                                    updatePiece(piece.id, {
                                                        holeDiameterMm: value,
                                                    })
                                                }
                                            />
                                            <p className="col-span-2 md:col-span-3 text-sm text-steel-500 self-end pb-2">
                                                Peça com furos vai para o
                                                plasma. O plano usa o retângulo
                                                da placa; a posição dos furos
                                                não é desenhada.
                                            </p>
                                        </div>
                                    )}
                                </fieldset>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                setForm((current) => ({
                                    ...current,
                                    pieces: [...current.pieces, newPiece()],
                                }))
                            }
                            className="mt-4 flex items-center gap-2 px-4 py-2 border-2 border-dashed border-steel-300 rounded-lg text-steel-700 hover:border-primary-500 hover:text-primary-700 transition-colors"
                        >
                            <Plus className="w-5 h-5" />
                            Adicionar peça
                        </button>

                        <details className="mt-6 border border-amber-200 bg-amber-50 rounded-lg p-4">
                            <summary className="cursor-pointer font-medium text-amber-900">
                                Premissas avançadas (validar com o PCP/produção)
                            </summary>
                            <p className="mt-2 text-sm text-amber-800">
                                Kerf, margem de borda, rotação e tamanho mínimo
                                de sobra ainda não foram confirmados. Os valores
                                abaixo são premissas editáveis e aparecem no
                                relatório.
                            </p>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
                                <NumberField
                                    id="kerf"
                                    label="Kerf / perda de corte (mm)"
                                    value={form.options.kerfMm}
                                    onChange={(value) =>
                                        updateOptions({ kerfMm: value })
                                    }
                                />
                                <NumberField
                                    id="edge-margin"
                                    label="Margem de borda (mm)"
                                    value={form.options.edgeMarginMm}
                                    onChange={(value) =>
                                        updateOptions({ edgeMarginMm: value })
                                    }
                                />
                                <NumberField
                                    id="min-remnant-width"
                                    label="Sobra mínima — largura (mm)"
                                    value={form.options.minRemnantWidthMm}
                                    onChange={(value) =>
                                        updateOptions({
                                            minRemnantWidthMm: value,
                                        })
                                    }
                                />
                                <NumberField
                                    id="min-remnant-length"
                                    label="Sobra mínima — comprimento (mm)"
                                    value={form.options.minRemnantLengthMm}
                                    onChange={(value) =>
                                        updateOptions({
                                            minRemnantLengthMm: value,
                                        })
                                    }
                                />
                            </div>
                            <label
                                htmlFor="allow-rotation"
                                className="mt-4 flex items-center gap-2 text-sm font-medium text-steel-700"
                            >
                                <input
                                    id="allow-rotation"
                                    type="checkbox"
                                    className="w-4 h-4"
                                    checked={form.options.allowRotation}
                                    onChange={(event) =>
                                        updateOptions({
                                            allowRotation: event.target.checked,
                                        })
                                    }
                                />
                                Permitir girar a peça 90° na chapa
                            </label>
                        </details>

                        {errors.length > 0 && (
                            <div
                                role="alert"
                                className="mt-4 border border-red-200 bg-red-50 text-red-800 rounded-lg p-4"
                            >
                                <ul className="list-disc list-inside">
                                    {errors.map((error) => (
                                        <li key={error}>{error}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <div className="mt-6 flex flex-wrap gap-3">
                            <button
                                type="button"
                                onClick={handleCalculate}
                                className="px-6 py-3 bg-primary-600 text-white font-semibold rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
                            >
                                Calcular
                            </button>
                            <button
                                type="button"
                                onClick={resetForm}
                                className="flex items-center gap-2 px-4 py-3 border border-steel-300 rounded-lg text-steel-700 hover:bg-steel-100 transition-colors"
                            >
                                <RotateCcw className="w-5 h-5" />
                                Limpar
                            </button>
                        </div>
                    </section>

                    {/* Result / production report */}
                    {result && resultForm && (
                        <section
                            ref={resultRef}
                            aria-label="Resultado e relatório de produção"
                            className="bg-white rounded-xl shadow-md p-6"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                                <div>
                                    <h2 className="text-2xl font-bold text-steel-900">
                                        Relatório de produção — Cortes Especiais
                                    </h2>
                                    <p className="text-sm text-steel-500">
                                        Calculado em {result.calculatedAt}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="print:hidden flex items-center gap-2 px-4 py-2 bg-steel-800 text-white rounded-lg hover:bg-steel-900 transition-colors"
                                >
                                    <Printer className="w-5 h-5" />
                                    Imprimir relatório
                                </button>
                            </div>

                            <dl className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 text-sm">
                                <div className="bg-steel-50 rounded-lg p-3">
                                    <dt className="text-steel-500">Material</dt>
                                    <dd className="font-semibold text-steel-900">
                                        {MATERIAL_LABELS[resultForm.material]}
                                    </dd>
                                </div>
                                <div className="bg-steel-50 rounded-lg p-3">
                                    <dt className="text-steel-500">
                                        Espessura
                                    </dt>
                                    <dd className="font-semibold text-steel-900">
                                        {formatNumber(resultForm.thicknessMm)}{' '}
                                        mm
                                    </dd>
                                </div>
                                <div className="bg-steel-50 rounded-lg p-3">
                                    <dt className="text-steel-500">Chapa</dt>
                                    <dd className="font-semibold text-steel-900">
                                        {result.nesting.sheetSize.label}
                                        {resultForm.sheetChoice === 'auto'
                                            ? ' (automático)'
                                            : ''}
                                    </dd>
                                </div>
                                <div className="bg-steel-50 rounded-lg p-3">
                                    <dt className="text-steel-500">Processo</dt>
                                    <dd className="font-semibold text-steel-900">
                                        {result.process.label}
                                    </dd>
                                </div>
                            </dl>
                            <p className="text-sm text-steel-600 mb-4">
                                {result.process.reason}
                            </p>

                            {result.nesting.unplaced.length > 0 && (
                                <div
                                    role="alert"
                                    className="mb-4 border border-red-200 bg-red-50 text-red-800 rounded-lg p-4"
                                >
                                    <p className="font-semibold">
                                        Peças que não couberam:
                                    </p>
                                    <ul className="list-disc list-inside">
                                        {result.nesting.unplaced.map((item) => (
                                            <li key={item.name}>
                                                {item.quantity}× {item.name} —{' '}
                                                {item.reason}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            {result.nesting.warnings.length > 0 && (
                                <div className="mb-4 border border-amber-200 bg-amber-50 text-amber-900 rounded-lg p-4">
                                    <ul className="list-disc list-inside">
                                        {result.nesting.warnings.map(
                                            (warning) => (
                                                <li key={warning}>{warning}</li>
                                            ),
                                        )}
                                    </ul>
                                </div>
                            )}

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                                {[
                                    {
                                        label: 'Chapas necessárias',
                                        value: String(
                                            result.nesting.sheetCount,
                                        ),
                                    },
                                    {
                                        label: 'Aproveitamento',
                                        value: `${formatNumber(result.nesting.utilizationPct, 1)}%`,
                                    },
                                    {
                                        label: 'Área das peças',
                                        value: `${formatNumber(result.nesting.piecesAreaM2)} m²`,
                                    },
                                    {
                                        label: 'Área total das chapas',
                                        value: `${formatNumber(result.nesting.totalSheetAreaM2)} m²`,
                                    },
                                    {
                                        label: 'Desperdício',
                                        value: `${formatNumber(result.nesting.wasteAreaM2)} m²`,
                                    },
                                    {
                                        label: 'Sobra reaproveitável',
                                        value: `${formatNumber(result.nesting.reusableRemnantAreaM2)} m²`,
                                    },
                                    {
                                        label: 'Peso estimado das peças',
                                        value: `${formatNumber(result.nesting.piecesAreaM2 * result.weight.kgPerM2, 1)} kg`,
                                    },
                                    {
                                        label: 'Peso estimado das chapas',
                                        value: `${formatNumber(result.nesting.totalSheetAreaM2 * result.weight.kgPerM2, 1)} kg`,
                                    },
                                ].map((metric) => (
                                    <div
                                        key={metric.label}
                                        className="border border-steel-200 rounded-lg p-3 text-center"
                                    >
                                        <p className="text-xs text-steel-500">
                                            {metric.label}
                                        </p>
                                        <p className="text-xl font-bold text-primary-700">
                                            {metric.value}
                                        </p>
                                    </div>
                                ))}
                            </div>
                            <p className="text-sm text-steel-500 mb-6">
                                Peso calculado com{' '}
                                {formatNumber(result.weight.kgPerM2)} kg/m² (
                                {result.weight.source === 'tabela'
                                    ? 'tabela da empresa'
                                    : 'estimativa pela densidade do aço, 7,85 kg/m² por mm'}
                                ).
                            </p>

                            <h3 className="text-lg font-semibold text-steel-900 mb-2">
                                Peças solicitadas
                            </h3>
                            <div className="overflow-x-auto mb-6">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="text-left text-steel-500 border-b border-steel-200">
                                            <th className="py-2 pr-3">Peça</th>
                                            <th className="py-2 pr-3">
                                                Medida (mm)
                                            </th>
                                            <th className="py-2 pr-3">Qtd.</th>
                                            <th className="py-2">Furos</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {resultForm.pieces.map((piece) => (
                                            <tr
                                                key={piece.id}
                                                className="border-b border-steel-100"
                                            >
                                                <td className="py-2 pr-3 font-medium text-steel-900">
                                                    {piece.name}
                                                </td>
                                                <td className="py-2 pr-3">
                                                    {formatNumber(
                                                        piece.widthMm,
                                                        1,
                                                    )}{' '}
                                                    ×{' '}
                                                    {formatNumber(
                                                        piece.lengthMm,
                                                        1,
                                                    )}
                                                </td>
                                                <td className="py-2 pr-3">
                                                    {Math.floor(piece.quantity)}
                                                </td>
                                                <td className="py-2">
                                                    {piece.hasHoles
                                                        ? `${piece.holeCount ?? 0}× Ø${formatNumber(piece.holeDiameterMm ?? 0, 1)} mm`
                                                        : '—'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <h3 className="text-lg font-semibold text-steel-900 mb-2">
                                Premissas do cálculo
                            </h3>
                            <ul className="list-disc list-inside text-sm text-steel-600 mb-6">
                                <li>
                                    Kerf/perda de corte:{' '}
                                    {formatNumber(resultForm.options.kerfMm, 1)}{' '}
                                    mm; margem de borda:{' '}
                                    {formatNumber(
                                        resultForm.options.edgeMarginMm,
                                        1,
                                    )}{' '}
                                    mm.
                                </li>
                                <li>
                                    Rotação de 90°{' '}
                                    {resultForm.options.allowRotation
                                        ? 'permitida'
                                        : 'não permitida'}
                                    ; sobra reaproveitável a partir de{' '}
                                    {formatNumber(
                                        resultForm.options.minRemnantWidthMm,
                                        0,
                                    )}{' '}
                                    ×{' '}
                                    {formatNumber(
                                        resultForm.options.minRemnantLengthMm,
                                        0,
                                    )}{' '}
                                    mm.
                                </li>
                                <li>
                                    Plano retangular compatível com cortes retos
                                    de guilhotina; furos e contornos irregulares
                                    não são desenhados. Confirmar as premissas
                                    com o PCP/produção antes de liberar a
                                    produção.
                                </li>
                            </ul>

                            <div className="space-y-8">
                                {result.nesting.sheets.map((plan) => (
                                    <div
                                        key={plan.sheetIndex}
                                        className="break-inside-avoid"
                                    >
                                        <SheetPlanSvg plan={plan} />
                                        {plan.remnants.length > 0 && (
                                            <p className="mt-2 text-sm text-steel-600">
                                                Sobras reaproveitáveis:{' '}
                                                {plan.remnants
                                                    .map(
                                                        (remnant) =>
                                                            `${formatNumber(remnant.widthMm, 0)} × ${formatNumber(remnant.lengthMm, 0)} mm`,
                                                    )
                                                    .join(' · ')}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </main>
            <Footer />

            <CalculationHistory
                history={history}
                onLoadCalculation={loadCalculation}
                onRemoveItem={removeFromHistory}
                onClearHistory={clearHistory}
                isOpen={isHistoryOpen}
                onClose={() => setIsHistoryOpen(false)}
            />
        </div>
    );
}

export default CalculatorSpecialCuts;

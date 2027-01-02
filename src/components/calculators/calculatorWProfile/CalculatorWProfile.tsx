import { useEffect, useRef, useState } from 'react';
import {
    Calculator,
    History,
    Plus,
    Printer,
    RotateCcw,
    Ruler,
    Trash2,
} from 'lucide-react';
import Header from '../../common/Header';
import { Button } from '../../common/buttons/Button';
import Footer from '../../common/Footer';
import { CalculationHistory } from '../../common/CalculationHistory';
import {
    CalculationHistoryItem,
    useCalculationHistory,
} from '../../../hooks/useCalculationHistory';
import { formatNumber } from '../../../utils/formatNumber';
import {
    parseDecimalInput,
    parseDecimalInputOrNaN,
} from '../../../utils/parseNumberInput';
import { formatNumberInputValue } from '../../../utils/numberInputDisplay';
import { useSelectAllOnFocus } from '../../../hooks/useSelectAllOnFocus';
import {
    BarPlan,
    calculateWProfileOrder,
    findWProfile,
    ProfileCuttingResult,
    searchWProfiles,
    StockMode,
    WProfile,
    WProfileOrderLine,
    WProfileOrderResult,
} from './wProfileCutting';

interface WProfileForm {
    stockMode: StockMode;
    lines: WProfileOrderLine[];
}

interface CalculatedOrder {
    result: WProfileOrderResult;
    calculatedAt: string;
}

let nextLineId = 1;
function newLine(partial: Partial<WProfileOrderLine> = {}): WProfileOrderLine {
    const id = `line-${nextLineId}`;
    nextLineId += 1;
    return {
        id,
        profileId: 'I-W200-26.6',
        quantity: 1,
        lengthMeters: 4.5,
        ...partial,
    };
}

const INITIAL_FORM: WProfileForm = {
    stockMode: 'automatic',
    lines: [newLine({ quantity: 7, lengthMeters: 4.8 })],
};

const STOCK_MODE_LABELS: Record<StockMode, string> = {
    automatic: 'Automático (mistura 6 m e 12 m)',
    sixMetersOnly: 'Só 6 m',
    twelveMetersOnly: 'Só 12 m',
};

// Same field styling as the legacy calculators' shared FormInput.
const inputClass =
    'w-full px-4 py-3 rounded-lg border-2 border-steel-200 hover:border-steel-300 transition-all bg-white text-steel-900 placeholder:text-steel-300 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent';
const selectClass = `${inputClass} cursor-pointer`;
const labelClass = 'block text-sm font-medium text-steel-700 mb-1';

function formatMeters(lengthMm: number): string {
    return `${formatNumber(lengthMm / 1000)} m`;
}

function profileLabel(profile: WProfile): string {
    return `PF ${profile.shape} ${profile.designation} × ${formatNumber(profile.weightKgPerMeter, 1)} ${profile.grade}`;
}

interface NumberFieldProps {
    id: string;
    label: string;
    value: number;
    step?: string;
    min?: string;
    max?: string;
    required?: boolean;
    onChange: (value: number) => void;
}

function NumberField({
    id,
    label,
    value,
    step,
    min,
    max,
    required,
    onChange,
}: NumberFieldProps) {
    // Keep the typed text locally so "4," survives while typing; sync
    // when the value changes from outside (history restore, reset).
    const [text, setText] = useState(() => formatNumberInputValue(value));
    const selectAllOnFocus = useSelectAllOnFocus();
    useEffect(() => {
        setText((previous) => {
            if (!Number.isFinite(value)) {
                // Reset/restore to an unset value clears the field,
                // but text still being typed is left alone.
                return parseDecimalInput(previous) === null ? previous : '';
            }
            return parseDecimalInput(previous) === value
                ? previous
                : formatNumberInputValue(value);
        });
    }, [value]);
    return (
        <div>
            <label htmlFor={id} className={labelClass}>
                {label}
                {required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <input
                id={id}
                type="text"
                inputMode={step === '1' ? 'numeric' : 'decimal'}
                className={inputClass}
                value={text}
                placeholder="0"
                {...selectAllOnFocus}
                step={step ?? 'any'}
                min={min ?? '0'}
                max={max}
                onChange={(event) => {
                    setText(event.target.value);
                    onChange(parseDecimalInputOrNaN(event.target.value));
                }}
            />
        </div>
    );
}

interface BarPatternGroup {
    bar: BarPlan;
    quantity: number;
}

function groupBarPatterns(bars: BarPlan[]): BarPatternGroup[] {
    const groups = new Map<string, BarPatternGroup>();
    for (const bar of bars) {
        const key = `${bar.stockLengthMm}:${bar.pieceLengthsMm.join(',')}`;
        const existing = groups.get(key);
        if (existing) existing.quantity += 1;
        else groups.set(key, { bar, quantity: 1 });
    }
    return [...groups.values()];
}

const PIECE_COLORS = [
    'bg-sky-500',
    'bg-indigo-500',
    'bg-violet-500',
    'bg-cyan-600',
    'bg-blue-600',
];

function BarPlanView({ group }: { group: BarPatternGroup }) {
    const { bar, quantity } = group;
    const segments = [
        ...bar.pieceLengthsMm.map((lengthMm, index) => ({
            key: `piece-${index}`,
            lengthMm,
            label: formatMeters(lengthMm),
            className: PIECE_COLORS[index % PIECE_COLORS.length],
            isRemnant: false,
        })),
        ...(bar.remnantMm > 0
            ? [
                  {
                      key: 'remnant',
                      lengthMm: bar.remnantMm,
                      label: `Sobra ${formatMeters(bar.remnantMm)}`,
                      className: 'bg-emerald-500',
                      isRemnant: true,
                  },
              ]
            : []),
    ];

    return (
        <div className="break-inside-avoid">
            <p className="text-sm font-medium text-steel-800 mb-1">
                {quantity}× barra de {formatMeters(bar.stockLengthMm)}:{' '}
                {bar.pieceLengthsMm.map(formatMeters).join(' + ')}
                {bar.remnantMm > 0
                    ? ` + sobra de ${formatMeters(bar.remnantMm)}`
                    : ' (sem sobra)'}
            </p>
            <div
                className="flex h-9 w-full overflow-hidden rounded-md border border-steel-300 print:h-6"
                role="img"
                aria-label={`Plano de corte: ${segments
                    .map((segment) => segment.label)
                    .join(', ')}`}
            >
                {segments.map((segment) => {
                    const widthPct =
                        (segment.lengthMm / bar.stockLengthMm) * 100;
                    return (
                        <div
                            key={segment.key}
                            className={`${segment.className} flex items-center justify-center overflow-hidden border-r border-white/70 last:border-r-0`}
                            style={{ width: `${widthPct}%` }}
                            title={segment.label}
                        >
                            {widthPct >= 9 && (
                                <span className="px-1 text-xs font-semibold text-white whitespace-nowrap">
                                    {segment.isRemnant
                                        ? `Sobra ${formatMeters(segment.lengthMm)}`
                                        : formatMeters(segment.lengthMm)}
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function ProfileResultView({ profile }: { profile: ProfileCuttingResult }) {
    return (
        <article className="border border-steel-200 rounded-xl p-4 break-inside-avoid print:p-3">
            <h4 className="font-bold text-steel-900">
                {profileLabel(profile.profile)}
            </h4>
            <p className="text-sm text-steel-600 mb-3 print:mb-2 print:text-xs">
                {profile.lines
                    .map(
                        (line) =>
                            `${line.quantity}× ${formatNumber(line.lengthMeters)} m`,
                    )
                    .join(' · ')}{' '}
                — {profile.pieceCount} peça(s)
            </p>

            <dl className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-4 print:grid-cols-4 print:gap-2 print:mb-2 print:text-xs">
                <div className="bg-sky-50 border border-sky-200 rounded-lg p-3 print:p-2">
                    <dt className="text-sky-900 font-medium">Barras consumidas</dt>
                    <dd className="font-bold text-sky-700">
                        {profile.twelveMeterBarCount > 0 &&
                            `${profile.twelveMeterBarCount}× 12 m`}
                        {profile.twelveMeterBarCount > 0 &&
                            profile.sixMeterBarCount > 0 &&
                            ' + '}
                        {profile.sixMeterBarCount > 0 &&
                            `${profile.sixMeterBarCount}× 6 m`}
                    </dd>
                </div>
                <div className="bg-sky-50 border border-sky-200 rounded-lg p-3 print:p-2">
                    <dt className="text-sky-900 font-medium">Total faturado</dt>
                    <dd className="font-bold text-sky-700">
                        {formatMeters(profile.billedMm)} ·{' '}
                        {formatNumber(profile.billedWeightKg)} kg
                    </dd>
                </div>
                <div className="bg-sky-50 border border-sky-200 rounded-lg p-3 print:p-2">
                    <dt className="text-sky-900 font-medium">Peças pedidas</dt>
                    <dd className="font-bold text-sky-700">
                        {formatMeters(profile.requestedMm)} ·{' '}
                        {formatNumber(profile.requestedWeightKg)} kg
                    </dd>
                </div>
                <div className="bg-sky-50 border border-sky-200 rounded-lg p-3 print:p-2">
                    <dt className="text-sky-900 font-medium">
                        Sobras para o cliente
                    </dt>
                    <dd className="font-bold text-sky-700">
                        {formatMeters(profile.remnantMm)} ·{' '}
                        {formatNumber(profile.remnantWeightKg)} kg
                    </dd>
                </div>
            </dl>

            <p className="text-sm text-steel-700 mb-1">
                Aproveitamento:{' '}
                <strong>{formatNumber(profile.utilizationPct, 1)}%</strong>
            </p>
            <p className="text-sm text-steel-700 mb-4 print:mb-2 print:text-xs">
                Sobras:{' '}
                {profile.remnants.length > 0
                    ? profile.remnants
                          .map(
                              (remnant) =>
                                  `${remnant.quantity}× ${formatMeters(remnant.lengthMm)}`,
                          )
                          .join(' · ')
                    : 'nenhuma'}
            </p>

            <div className="space-y-3 print:space-y-2">
                {groupBarPatterns(profile.bars).map((group, index) => (
                    <BarPlanView
                        key={`${group.bar.stockLengthMm}-${index}`}
                        group={group}
                    />
                ))}
            </div>
        </article>
    );
}

function CalculatorWProfile() {
    const [form, setForm] = useState<WProfileForm>(INITIAL_FORM);
    const [calculated, setCalculated] = useState<CalculatedOrder | null>(
        null,
    );
    const [resultForm, setResultForm] = useState<WProfileForm | null>(null);
    const [errors, setErrors] = useState<string[]>([]);
    const [searches, setSearches] = useState<Record<string, string>>({});
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const resultRef = useRef<HTMLDivElement>(null);

    const { history, addToHistory, removeFromHistory, clearHistory } =
        useCalculationHistory('perfil-w');

    const updateLine = (id: string, patch: Partial<WProfileOrderLine>) => {
        setForm((current) => ({
            ...current,
            lines: current.lines.map((line) =>
                line.id === id ? { ...line, ...patch } : line,
            ),
        }));
    };

    const removeLine = (id: string) => {
        setForm((current) => ({
            ...current,
            lines:
                current.lines.length > 1
                    ? current.lines.filter((line) => line.id !== id)
                    : current.lines,
        }));
    };

    const handleCalculate = () => {
        const validationErrors: string[] = [];
        form.lines.forEach((line, index) => {
            const profile = findWProfile(line.profileId);
            if (!profile) {
                validationErrors.push(
                    `Linha ${index + 1}: selecione um perfil do catálogo.`,
                );
            }
            if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
                validationErrors.push(
                    `Linha ${index + 1}: quantidade deve ser um número inteiro maior que zero.`,
                );
            }
            if (!(line.lengthMeters > 0) || line.lengthMeters > 12) {
                validationErrors.push(
                    `Linha ${index + 1}: comprimento deve ser maior que zero e no máximo 12 m.`,
                );
            } else if (
                form.stockMode === 'sixMetersOnly' &&
                line.lengthMeters > 6
            ) {
                validationErrors.push(
                    `Linha ${index + 1}: peça de ${formatNumber(line.lengthMeters)} m não cabe no modo Só 6 m.`,
                );
            }
        });
        setErrors(validationErrors);
        if (validationErrors.length > 0) {
            setCalculated(null);
            setResultForm(null);
            return;
        }

        const result = calculateWProfileOrder(form.lines, form.stockMode);
        const order: CalculatedOrder = {
            result,
            calculatedAt: new Date().toLocaleString('pt-BR'),
        };
        setCalculated(order);
        setResultForm(form);
        addToHistory(
            form,
            order,
            `${result.pieceCount} peça(s) | ${STOCK_MODE_LABELS[form.stockMode]} — ${result.twelveMeterBarCount}× 12 m + ${result.sixMeterBarCount}× 6 m, faturado ${formatMeters(result.billedMm)} (${formatNumber(result.billedWeightKg)} kg), aproveitamento ${formatNumber(result.utilizationPct, 1)}%`,
        );
        window.setTimeout(
            () => resultRef.current?.scrollIntoView({ behavior: 'smooth' }),
            50,
        );
    };

    const resetForm = () => {
        setForm({ stockMode: 'automatic', lines: [newLine()] });
        setCalculated(null);
        setResultForm(null);
        setErrors([]);
        setSearches({});
    };

    const loadCalculation = (item: CalculationHistoryItem) => {
        const rawForm = item.data as unknown as WProfileForm;
        const savedForm: WProfileForm = {
            ...rawForm,
            lines: rawForm.lines.map((line) => ({
                ...line,
                profileId: findWProfile(line.profileId)
                    ? line.profileId
                    : 'I-W200-26.6',
            })),
        };
        setForm(savedForm);
        setResultForm(savedForm);
        setCalculated(item.result as unknown as CalculatedOrder);
        setErrors([]);
        setIsHistoryOpen(false);
    };

    const result = calculated?.result;

    return (
        <div className="min-h-screen flex flex-col print:min-h-0">
            <Header />
            <main className="grow bg-linear-to-br from-steel-50 to-primary-50 py-8 print:bg-none print:py-0">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 print:max-w-none print:px-0">
                    <div className="mb-4 flex justify-end print:hidden">
                        <button
                            type="button"
                            onClick={() => setIsHistoryOpen(true)}
                            className="cursor-pointer flex items-center gap-2 px-4 py-2 bg-white border-2 border-steel-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-all shadow-sm"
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

                    <section
                        aria-label="Dados do pedido"
                        className="print:hidden bg-white rounded-2xl shadow-xl overflow-hidden mb-6"
                    >
                        <div className="bg-linear-to-r from-sky-600 to-blue-700 px-6 py-8 sm:px-8">
                            <div className="flex items-center gap-3">
                                <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
                                    <Ruler className="w-8 h-8 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-3xl font-bold text-white">
                                        Corte de Perfil W
                                    </h1>
                                    <p className="text-sky-100 mt-1">
                                        Barras de 6 m e 12 m, sobras para o
                                        cliente, aproveitamento e pesos por
                                        perfil.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 sm:p-8 space-y-6">
                        <div className="max-w-md">
                            <label htmlFor="stock-mode" className={labelClass}>
                                Barras utilizadas
                                <span className="text-red-500 ml-1">*</span>
                            </label>
                            <select
                                id="stock-mode"
                                className={selectClass}
                                value={form.stockMode}
                                onChange={(event) =>
                                    setForm((current) => ({
                                        ...current,
                                        stockMode: event.target
                                            .value as StockMode,
                                    }))
                                }
                            >
                                {(
                                    Object.keys(
                                        STOCK_MODE_LABELS,
                                    ) as StockMode[]
                                ).map((mode) => (
                                    <option key={mode} value={mode}>
                                        {STOCK_MODE_LABELS[mode]}
                                    </option>
                                ))}
                            </select>
                            <p className="mt-1 text-xs text-steel-500">
                                No automático, o cálculo mistura 6 m e 12 m
                                para faturar o menor comprimento total. Toda
                                sobra vai para o cliente, sem perda de corte.
                            </p>
                        </div>

                        <div>
                        <h2 className="text-lg font-semibold text-steel-900 mb-4 flex items-center gap-2">
                            <div className="w-1 h-6 bg-sky-500 rounded-full"></div>
                            Pedido do cliente
                        </h2>
                        <div className="space-y-4">
                            {form.lines.map((line, index) => {
                                const search = searches[line.id] ?? '';
                                const options = searchWProfiles(search);
                                const selected = findWProfile(
                                    line.profileId,
                                );
                                const visibleOptions =
                                    selected &&
                                    !options.some(
                                        (profile) =>
                                            profile.id === selected.id,
                                    )
                                        ? [selected, ...options]
                                        : options;
                                return (
                                    <fieldset
                                        key={line.id}
                                        className="bg-steel-50 border-2 border-steel-200 rounded-xl p-4"
                                    >
                                        <legend className="px-1 text-sm font-medium text-steel-700">
                                            Item {index + 1}
                                        </legend>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                            <div className="col-span-2">
                                                <label
                                                    htmlFor={`${line.id}-search`}
                                                    className={labelClass}
                                                >
                                                    Buscar perfil (descrição ou
                                                    medida)
                                                </label>
                                                <input
                                                    id={`${line.id}-search`}
                                                    type="search"
                                                    className={inputClass}
                                                    placeholder="Ex.: W200 26,6 ou PF H W360"
                                                    value={search}
                                                    onChange={(event) =>
                                                        setSearches(
                                                            (current) => ({
                                                                ...current,
                                                                [line.id]:
                                                                    event.target
                                                                        .value,
                                                            }),
                                                        )
                                                    }
                                                />
                                                <label
                                                    htmlFor={`${line.id}-profile`}
                                                    className={`${labelClass} mt-3`}
                                                >
                                                    Perfil W
                                                    <span className="text-red-500 ml-1">
                                                        *
                                                    </span>
                                                </label>
                                                <select
                                                    id={`${line.id}-profile`}
                                                    className={selectClass}
                                                    value={line.profileId}
                                                    onChange={(event) =>
                                                        updateLine(line.id, {
                                                            profileId:
                                                                event.target
                                                                    .value,
                                                        })
                                                    }
                                                >
                                                    {visibleOptions.map(
                                                        (profile) => (
                                                            <option
                                                                key={
                                                                    profile.id
                                                                }
                                                                value={
                                                                    profile.id
                                                                }
                                                            >
                                                                {profileLabel(
                                                                    profile,
                                                                )}
                                                            </option>
                                                        ),
                                                    )}
                                                </select>
                                                {options.length === 0 && (
                                                    <p className="mt-1 text-xs text-red-600">
                                                        Nenhum perfil encontrado
                                                        para essa busca.
                                                    </p>
                                                )}
                                            </div>
                                            <NumberField
                                                id={`${line.id}-quantity`}
                                                label="Quantidade de barras"
                                                value={line.quantity}
                                                step="1"
                                                min="1"
                                                required
                                                onChange={(value) =>
                                                    updateLine(line.id, {
                                                        quantity: value,
                                                    })
                                                }
                                            />
                                            <div className="flex items-end gap-2">
                                                <div className="grow">
                                                    <NumberField
                                                        id={`${line.id}-length`}
                                                        label="Comprimento (m)"
                                                        value={
                                                            line.lengthMeters
                                                        }
                                                        step="0.01"
                                                        min="0.01"
                                                        max="12"
                                                        required
                                                        onChange={(value) =>
                                                            updateLine(
                                                                line.id,
                                                                {
                                                                    lengthMeters:
                                                                        value,
                                                                },
                                                            )
                                                        }
                                                    />
                                                </div>
                                                <button
                                                    type="button"
                                                    aria-label={`Remover item ${index + 1}`}
                                                    onClick={() =>
                                                        removeLine(line.id)
                                                    }
                                                    className="cursor-pointer p-2 mb-0.5 text-steel-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                >
                                                    <Trash2 className="w-5 h-5" />
                                                </button>
                                            </div>
                                        </div>
                                    </fieldset>
                                );
                            })}
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                setForm((current) => ({
                                    ...current,
                                    lines: [...current.lines, newLine()],
                                }))
                            }
                            className="cursor-pointer mt-4 flex items-center gap-2 px-4 py-2 border-2 border-dashed border-steel-300 rounded-lg text-steel-700 hover:border-sky-500 hover:bg-sky-50 hover:text-sky-700 transition-colors"
                        >
                            <Plus className="w-5 h-5" />
                            Adicionar item
                        </button>
                        </div>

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

                        <div className="pt-4 flex flex-col sm:flex-row gap-4">
                            <Button
                                onClick={handleCalculate}
                                variant="primary"
                                size="lg"
                                className="w-full sm:flex-1"
                                icon={<Calculator className="w-5 h-5" />}>
                                Calcular
                            </Button>
                            <Button
                                onClick={resetForm}
                                variant="outline"
                                size="lg"
                                className="w-full sm:w-auto"
                                icon={<RotateCcw className="w-5 h-5" />}>
                                Limpar
                            </Button>
                        </div>
                        </div>
                    </section>

                    {calculated && result && resultForm && (
                        <section
                            ref={resultRef}
                            aria-label="Resultado e relatório de corte"
                            className="bg-white rounded-2xl shadow-xl overflow-hidden print:rounded-none print:shadow-none"
                        >
                            <div className="bg-linear-to-r from-green-600 to-emerald-700 px-6 py-8 sm:px-8 print:px-4 print:py-3">
                                <div className="flex flex-wrap items-center justify-between gap-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm print:p-2">
                                            <Ruler className="w-8 h-8 text-white print:h-5 print:w-5" />
                                        </div>
                                        <div>
                                            <h2 className="text-2xl sm:text-3xl font-bold text-white print:text-lg">
                                                Relatório de corte — Perfil W
                                            </h2>
                                            <p className="text-green-100 mt-1 print:mt-0 print:text-xs">
                                                Calculado em{' '}
                                                {calculated.calculatedAt} ·{' '}
                                                {
                                                    STOCK_MODE_LABELS[
                                                        resultForm.stockMode
                                                    ]
                                                }
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => window.print()}
                                        className="cursor-pointer print:hidden flex items-center gap-2 px-4 py-2 bg-white text-green-800 font-medium rounded-lg shadow-sm hover:bg-green-50 transition-colors"
                                    >
                                        <Printer className="w-5 h-5" />
                                        Imprimir relatório
                                    </button>
                                </div>
                            </div>

                            <div className="p-6 sm:p-8 print:p-4">

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 print:grid-cols-3 print:gap-2 print:mb-2">
                                {[
                                    {
                                        label: 'Barras consumidas',
                                        value: `${result.twelveMeterBarCount}× 12 m + ${result.sixMeterBarCount}× 6 m`,
                                    },
                                    {
                                        label: 'Aproveitamento',
                                        value: `${formatNumber(result.utilizationPct, 1)}%`,
                                    },
                                    {
                                        label: 'Total faturado',
                                        value: `${formatMeters(result.billedMm)} · ${formatNumber(result.billedWeightKg)} kg`,
                                    },
                                    {
                                        label: 'Peças pedidas',
                                        value: `${formatMeters(result.requestedMm)} · ${formatNumber(result.requestedWeightKg)} kg`,
                                    },
                                    {
                                        label: 'Sobras para o cliente',
                                        value: `${formatMeters(result.remnantMm)} · ${formatNumber(result.remnantWeightKg)} kg`,
                                    },
                                    {
                                        label: 'Peças no pedido',
                                        value: String(result.pieceCount),
                                    },
                                ].map((metric) => (
                                    <div
                                        key={metric.label}
                                        className="bg-sky-50 border-2 border-sky-200 rounded-xl p-4 text-center print:p-2"
                                    >
                                        <p className="flex items-center justify-center gap-2 text-sm font-medium text-sky-900">
                                            <span className="w-2 h-2 bg-sky-500 rounded-full"></span>
                                            {metric.label}
                                        </p>
                                        <p className="mt-2 text-lg font-bold text-sky-700 wrap-break-word print:mt-1 print:text-base">
                                            {metric.value}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="flex flex-wrap items-center gap-4 text-sm text-steel-700 mb-6 print:mb-3 print:text-xs">
                                <span className="flex items-center gap-2">
                                    <span className="inline-block h-3 w-6 rounded bg-sky-500" />
                                    Peça pedida
                                </span>
                                <span className="flex items-center gap-2">
                                    <span className="inline-block h-3 w-6 rounded bg-emerald-500" />
                                    Sobra enviada ao cliente
                                </span>
                                <span>
                                    Sem perda de corte (kerf); toda sobra,
                                    mesmo pequena, vai para o cliente.
                                </span>
                            </div>

                            <div className="space-y-4 print:space-y-3">
                                {result.profiles.map((profile) => (
                                    <ProfileResultView
                                        key={profile.profile.id}
                                        profile={profile}
                                    />
                                ))}
                            </div>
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

export default CalculatorWProfile;

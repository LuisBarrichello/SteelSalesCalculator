import rebarData from "../../../data/rebarData.json" with { type: "json" };
import type { DataResultColunasInterface } from "./CalculatorColunas";
import {
  requirePositive,
  requirePositiveInteger,
} from "../../../utils/inputValidation.ts";

type GaugeType = keyof typeof rebarData.weights &
  keyof typeof rebarData.transpasses;

const requireBarGaugeWeight = (gauge: number | undefined): number => {
  const weight =
    gauge === undefined
      ? undefined
      : rebarData.weights[gauge.toString() as GaugeType];
  if (weight === undefined) {
    throw new Error(
      "Bitola dos ferros inválida. Selecione uma bitola da tabela."
    );
  }
  return weight;
};

const requireStirrupGauge = (
  gauge: number | undefined
): { weight: number; overlap: number } => {
  const key = gauge?.toString() as GaugeType;
  const weight = gauge === undefined ? undefined : rebarData.weights[key];
  const overlap =
    gauge === undefined ? undefined : rebarData.transpasses[key];
  if (weight === undefined || overlap === undefined) {
    throw new Error(
      "Bitola do estribo inválida. Selecione uma bitola da tabela."
    );
  }
  return { weight, overlap };
};

export const validateColunasInput = (
  data: DataResultColunasInterface
): void => {
  requirePositiveInteger(
    data.numberOfColumns ?? NaN,
    "A quantidade de colunas deve ser um número inteiro maior que zero."
  );
  requirePositiveInteger(
    data.numberOfIronBars ?? NaN,
    "A quantidade de ferros por coluna deve ser um número inteiro maior que zero."
  );
  requirePositive(
    data.metersOfColumns ?? NaN,
    "Os metros das colunas devem ser maiores que zero."
  );
  requirePositive(
    data.metersHaveStirrup ?? NaN,
    "Os metros com estribo devem ser maiores que zero."
  );
  if ((data.metersHaveStirrup ?? 0) > (data.metersOfColumns ?? 0)) {
    throw new Error(
      "Os metros com estribo não podem ser maiores que os metros das colunas."
    );
  }
  requirePositive(
    data.stirrupSpacing ?? NaN,
    "O espaçamento dos estribos deve ser maior que zero."
  );
  requireBarGaugeWeight(data.gaugeIronBars);
  requireStirrupGauge(data.stirrupMeasurements?.gauge);
  // Shape and side measures are validated by
  // calculatesTheTotalSizeOfOneStirrup, called during the calculation.
};

export const calculatesTotalNumberOfBars = (
  data: DataResultColunasInterface
): number => {
  const total: number =
    (data.numberOfColumns ?? 0) * (data.numberOfIronBars ?? 0);
  return total;
};

export const calculatesTotalWeightOfBars = (
  data: DataResultColunasInterface
): number => {
  const totalNumberOfBars = calculatesTotalNumberOfBars(data);
  if (totalNumberOfBars === 0 && data.gaugeIronBars === undefined) {
    return 0;
  }
  const weight =
    totalNumberOfBars *
    requireBarGaugeWeight(data.gaugeIronBars) *
    (data.metersOfColumns ?? 0);
  return weight;
};

export const calculatesTotalNumberOfStirrups = (
  data: DataResultColunasInterface
): number => {
  const spacing = data.stirrupSpacing ?? 0;
  if (!(spacing > 0)) {
    throw new Error(
      "O espaçamento dos estribos deve ser maior que zero."
    );
  }
  const numberOfStirrups =
    ((data.metersHaveStirrup ?? 0) / (spacing / 100)) *
    (data.numberOfColumns ?? 0);
  return Number(numberOfStirrups.toFixed(0));
};

export const calculatesTheTotalSizeOfOneStirrup = (
  data: DataResultColunasInterface
): number => {
  const shape = data.stirrupMeasurements?.shape;
  const length1 = data.stirrupMeasurements?.lengthSides?.length1 ?? 0;
  const length2 = data.stirrupMeasurements?.lengthSides?.length2 || 0;
  const radius = data.stirrupMeasurements?.lengthSides?.radius || 0;
  let sizeOfOneStirrup = 0;
  const transpasse =
    requireStirrupGauge(data.stirrupMeasurements?.gauge).overlap * 2;

  const sideMessage =
    "As medidas dos lados do estribo devem ser maiores que zero.";
  if (shape === "rectangular") {
    requirePositive(length1, sideMessage);
    requirePositive(length2, sideMessage);
    sizeOfOneStirrup = length1 * 2 + length2 * 2 + transpasse;
  } else if (shape === "triangular") {
    requirePositive(length1, sideMessage);
    sizeOfOneStirrup = length1 * 3 + transpasse;
  } else if (shape === "circular") {
    requirePositive(radius, "O raio do estribo deve ser maior que zero.");
    const pi = Math.PI;
    sizeOfOneStirrup = radius * pi * 2 + transpasse;
  } else if (shape === "square") {
    requirePositive(length1, sideMessage);
    sizeOfOneStirrup = length1 * 4 + transpasse;
  } else {
    throw new Error(
      "Formato do estribo inválido. Selecione quadrado, retangular, triangular ou circular."
    );
  }

  return sizeOfOneStirrup;
};

export const calculatesTotalWeightOfStirrups = (
  data: DataResultColunasInterface
) => {
  const numberOfStirrups = calculatesTotalNumberOfStirrups(data);
  const sizeOfOneStirrup = calculatesTheTotalSizeOfOneStirrup(data);
  const weightPerGauge = requireStirrupGauge(
    data.stirrupMeasurements?.gauge
  ).weight;
  const TotalWeightOfStirrups =
    (numberOfStirrups * sizeOfOneStirrup * weightPerGauge) / 100;
  return Number(TotalWeightOfStirrups.toFixed(2));
};

export const calculatesNumberOfStirrupsPerColumns = (
  data: DataResultColunasInterface
) => {
  const totalNumberOfStirrups = calculatesTotalNumberOfStirrups(data);

  const numberOfStirrupsPerColumns =
    totalNumberOfStirrups / (data.numberOfColumns ?? 1);

  return Number(numberOfStirrupsPerColumns.toFixed(0));
};

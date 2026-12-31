import { isRecord } from '../../../utils/safeStorage';
import type {
    CustomerRestriction,
    PlannedRoute,
    RestrictionsMap,
} from '../types';
import type {
    ParseResult,
    ReportFormat,
    RouteOrder,
    VehicleType,
} from './parseErpReport';

// Validation for the routing session kept in localStorage. Content saved by
// the current version loads unchanged; corrupted entries are dropped
// instead of breaking the Routes screen on restore.

function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

function isNullableNumber(value: unknown): value is number | null {
    return value === null || isFiniteNumber(value);
}

function isNullableString(value: unknown): value is string | null {
    return value === null || typeof value === 'string';
}

function toDateOrNull(value: unknown): Date | null {
    if (typeof value !== 'string') return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

const DELAY_STATUSES: readonly RouteOrder['delayStatus'][] = [
    'ok',
    'leve',
    'moderado',
    'critico',
];

function parseStoredOrder(value: unknown): RouteOrder | null {
    if (!isRecord(value)) return null;
    if (
        typeof value.order !== 'string' ||
        typeof value.customerCode !== 'string' ||
        typeof value.customer !== 'string' ||
        typeof value.salesperson !== 'string' ||
        typeof value.city !== 'string' ||
        !isFiniteNumber(value.weight) ||
        typeof value.pickup !== 'boolean' ||
        !isFiniteNumber(value.length) ||
        typeof value.sandwich !== 'boolean' ||
        !isFiniteNumber(value.valueBRL) ||
        typeof value.erpStatus !== 'string' ||
        !isFiniteNumber(value.delayDays) ||
        typeof value.delayStatus !== 'string' ||
        !(DELAY_STATUSES as readonly string[]).includes(value.delayStatus) ||
        !isNullableString(value.routeNumber) ||
        !isNullableString(value.routeDescription) ||
        !isNullableNumber(value.lat) ||
        !isNullableNumber(value.lng)
    ) {
        return null;
    }
    return {
        ...(value as unknown as RouteOrder),
        originalDelivery: toDateOrNull(value.originalDelivery),
        newDelivery: toDateOrNull(value.newDelivery),
    };
}

function parseStoredOrders(value: unknown): RouteOrder[] {
    if (!Array.isArray(value)) return [];
    return value
        .map(parseStoredOrder)
        .filter((order): order is RouteOrder => order !== null);
}

const REPORT_FORMATS: readonly ReportFormat[] = [
    'selecao',
    'alternativa',
    'unknown',
];

export function parseStoredParseResult(value: unknown): ParseResult | null {
    if (!isRecord(value) || !Array.isArray(value.orders)) return null;
    const orders = parseStoredOrders(value.orders);
    return {
        orders,
        format:
            typeof value.format === 'string' &&
            (REPORT_FORMATS as readonly string[]).includes(value.format)
                ? (value.format as ReportFormat)
                : 'unknown',
        reportDate: toDateOrNull(value.reportDate),
        totalParsed: isFiniteNumber(value.totalParsed)
            ? value.totalParsed
            : orders.length,
        errors: Array.isArray(value.errors)
            ? value.errors.filter(
                  (error): error is string => typeof error === 'string',
              )
            : [],
    };
}

export function parseStoredPlannedRoutes(value: unknown): PlannedRoute[] {
    if (!Array.isArray(value)) return [];
    const routes: PlannedRoute[] = [];
    for (const route of value) {
        if (
            !isRecord(route) ||
            !isFiniteNumber(route.id) ||
            !Array.isArray(route.orders) ||
            !isFiniteNumber(route.totalWeight) ||
            !isFiniteNumber(route.totalVolumetricWeight) ||
            !isFiniteNumber(route.stops) ||
            !Array.isArray(route.cities) ||
            typeof route.createdAt !== 'string'
        ) {
            continue;
        }
        routes.push({
            ...(route as unknown as PlannedRoute),
            orders: parseStoredOrders(route.orders),
            cities: route.cities.filter(
                (city): city is string => typeof city === 'string',
            ),
        });
    }
    return routes;
}

export function parseStoredFleet(value: unknown): VehicleType[] {
    if (!Array.isArray(value)) return [];
    return value.filter(
        (vehicle): vehicle is VehicleType =>
            isRecord(vehicle) &&
            typeof vehicle.id === 'string' &&
            typeof vehicle.label === 'string' &&
            isFiniteNumber(vehicle.capacityKg) &&
            isFiniteNumber(vehicle.maxLengthM) &&
            isFiniteNumber(vehicle.count),
    );
}

function isRestriction(value: unknown): value is CustomerRestriction {
    return (
        isRecord(value) &&
        typeof value.code === 'string' &&
        typeof value.name === 'string' &&
        typeof value.blockCarreta === 'boolean' &&
        typeof value.timeWindow === 'string' &&
        typeof value.needsMunck === 'boolean' &&
        typeof value.notes === 'string'
    );
}

export function parseStoredRestrictions(value: unknown): RestrictionsMap {
    if (!isRecord(value)) return {};
    const restrictions: RestrictionsMap = {};
    for (const [code, restriction] of Object.entries(value)) {
        if (isRestriction(restriction)) restrictions[code] = restriction;
    }
    return restrictions;
}

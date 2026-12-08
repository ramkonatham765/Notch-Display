export type UnitCategoryId =
  | 'currency'
  | 'length'
  | 'weight'
  | 'temperature'
  | 'data'
  | 'volume'
  | 'speed'
  | 'time';

export interface UnitOption {
  code: string;
  label: string;
  symbol: string;
  /** Factor relative to category base unit (ignored for temperature) */
  toBaseFactor: number;
}

export interface UnitCategory {
  id: UnitCategoryId;
  label: string;
  units: UnitOption[];
}

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'currency',
    label: 'Currency',
    units: [
      { code: 'USD', label: 'US Dollar', symbol: '$', toBaseFactor: 1 },
      { code: 'INR', label: 'Indian Rupee', symbol: '₹', toBaseFactor: 1 / 84.65 },
      { code: 'EUR', label: 'Euro', symbol: '€', toBaseFactor: 1 / 0.92 },
      { code: 'GBP', label: 'British Pound', symbol: '£', toBaseFactor: 1 / 0.785 },
      { code: 'JPY', label: 'Japanese Yen', symbol: '¥', toBaseFactor: 1 / 151.4 },
      { code: 'CAD', label: 'Canadian Dollar', symbol: 'C$', toBaseFactor: 1 / 1.4 },
    ],
  },
  {
    id: 'length',
    label: 'Length',
    units: [
      { code: 'ft', label: 'Feet', symbol: 'ft', toBaseFactor: 0.3048 },
      { code: 'cm', label: 'Centimetres', symbol: 'cm', toBaseFactor: 0.01 },
      { code: 'm', label: 'Metres', symbol: 'm', toBaseFactor: 1 },
      { code: 'km', label: 'Kilometres', symbol: 'km', toBaseFactor: 1000 },
      { code: 'in', label: 'Inches', symbol: 'in', toBaseFactor: 0.0254 },
      { code: 'mi', label: 'Miles', symbol: 'mi', toBaseFactor: 1609.344 },
    ],
  },
  {
    id: 'weight',
    label: 'Weight',
    units: [
      { code: 'kg', label: 'Kilograms', symbol: 'kg', toBaseFactor: 1 },
      { code: 'g', label: 'Grams', symbol: 'g', toBaseFactor: 0.001 },
      { code: 'lb', label: 'Pounds', symbol: 'lb', toBaseFactor: 0.45359237 },
      { code: 'oz', label: 'Ounces', symbol: 'oz', toBaseFactor: 0.0283495231 },
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    units: [
      { code: 'C', label: 'Celsius', symbol: '°C', toBaseFactor: 1 },
      { code: 'F', label: 'Fahrenheit', symbol: '°F', toBaseFactor: 1 },
      { code: 'K', label: 'Kelvin', symbol: 'K', toBaseFactor: 1 },
    ],
  },
  {
    id: 'data',
    label: 'Data',
    units: [
      { code: 'MB', label: 'Megabytes', symbol: 'MB', toBaseFactor: 1 },
      { code: 'GB', label: 'Gigabytes', symbol: 'GB', toBaseFactor: 1024 },
      { code: 'TB', label: 'Terabytes', symbol: 'TB', toBaseFactor: 1048576 },
      { code: 'KB', label: 'Kilobytes', symbol: 'KB', toBaseFactor: 1 / 1024 },
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    units: [
      { code: 'L', label: 'Litres', symbol: 'L', toBaseFactor: 1 },
      { code: 'mL', label: 'Millilitres', symbol: 'mL', toBaseFactor: 0.001 },
      { code: 'gal', label: 'US Gallons', symbol: 'gal', toBaseFactor: 3.785411784 },
      { code: 'cup', label: 'US Cups', symbol: 'cup', toBaseFactor: 0.2365882365 },
    ],
  },
  {
    id: 'speed',
    label: 'Speed',
    units: [
      { code: 'km/h', label: 'km/h', symbol: 'km/h', toBaseFactor: 1 / 3.6 },
      { code: 'mph', label: 'mph', symbol: 'mph', toBaseFactor: 0.44704 },
      { code: 'm/s', label: 'm/s', symbol: 'm/s', toBaseFactor: 1 },
    ],
  },
  {
    id: 'time',
    label: 'Time',
    units: [
      { code: 'min', label: 'Minutes', symbol: 'min', toBaseFactor: 60 },
      { code: 'hr', label: 'Hours', symbol: 'hr', toBaseFactor: 3600 },
      { code: 'sec', label: 'Seconds', symbol: 'sec', toBaseFactor: 1 },
      { code: 'day', label: 'Days', symbol: 'day', toBaseFactor: 86400 },
    ],
  },
];

export function convertUnit(
  value: number,
  categoryId: UnitCategoryId,
  fromCode: string,
  toCode: string
): number {
  if (!Number.isFinite(value)) return 0;
  if (fromCode === toCode) return value;

  if (categoryId === 'temperature') {
    let celsius = value;
    if (fromCode === 'F') celsius = ((value - 32) * 5) / 9;
    else if (fromCode === 'K') celsius = value - 273.15;

    if (toCode === 'C') return celsius;
    if (toCode === 'F') return (celsius * 9) / 5 + 32;
    if (toCode === 'K') return celsius + 273.15;
    return celsius;
  }

  const category = UNIT_CATEGORIES.find((c) => c.id === categoryId);
  if (!category) return value;
  const fromUnit = category.units.find((u) => u.code === fromCode);
  const toUnit = category.units.find((u) => u.code === toCode);
  if (!fromUnit || !toUnit) return value;

  const baseValue = value * fromUnit.toBaseFactor;
  return baseValue / toUnit.toBaseFactor;
}

export function formatConvertedValue(value: number): string {
  if (!Number.isFinite(value)) return '0';
  if (Math.abs(value) >= 1000) {
    return value.toLocaleString('en-US', {
      maximumFractionDigits: 2,
    });
  }
  if (Math.abs(value) >= 1) {
    return Number(value.toFixed(2)).toString();
  }
  return Number(value.toFixed(4)).toString();
}

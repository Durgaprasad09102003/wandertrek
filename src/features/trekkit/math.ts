export const units: Record<string, Record<string, number>> = {
  Length: {
    km: 1000,
    miles: 1609.344,
    m: 1,
    cm: 0.01,
    feet: 0.3048,
    inches: 0.0254,
    yards: 0.9144,
    "nautical miles": 1852,
  },
  Weight: {
    kg: 1,
    g: 0.001,
    pounds: 0.45359237,
    ounces: 0.028349523125,
    tonnes: 1000,
  },
  Volume: {
    litres: 1,
    ml: 0.001,
    "US gallons": 3.785411784,
    "Imperial gallons": 4.54609,
    "US fl oz": 0.0295735295625,
    "Imperial fl oz": 0.0284130625,
  },
  Speed: { "km/h": 1, mph: 1.609344, "m/s": 3.6, knots: 1.852 },
  Altitude: { metres: 1, feet: 0.3048 },
  Mileage: {
    "km/L": 1,
    "L/100 km": 1,
    "US mpg": 1.609344 / 3.785411784,
    "Imperial mpg": 1.609344 / 4.54609,
  },
  Temperature: { Celsius: 1, Fahrenheit: 1, Kelvin: 1 },
};
/** Each factor maps to a base unit. Fuel consumption is reciprocal. */
export function convert(group: string, a: string, b: string, n: number) {
  if (!Number.isFinite(n)) return NaN;
  if (group === "Temperature") {
    const c =
      a === "Kelvin" ? n - 273.15 : a === "Fahrenheit" ? (n - 32) / 1.8 : n;
    if (c < -273.150000001) return NaN;
    return b === "Kelvin" ? c + 273.15 : b === "Fahrenheit" ? c * 1.8 + 32 : c;
  }
  if (n < 0 || (!n && group === "Mileage")) return NaN;
  const x = a === "L/100 km" ? 100 / n : n * units[group][a];
  return b === "L/100 km" ? 100 / x : x / units[group][b];
}
export function split(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!sum || weights.some((n) => n < 0 || !Number.isFinite(n)))
    throw Error("Invalid shares");
  let cumulative = 0,
    paid = 0;
  return weights.map((w) => {
    cumulative += w;
    const target = Math.round((total * cumulative) / sum),
      share = target - paid;
    paid = target;
    return share;
  });
}
export function distance(a: number[], b: number[]) {
  const r = Math.PI / 180;
  return (
    12742 *
    Math.asin(
      Math.min(
        1,
        Math.sqrt(
          Math.sin(((a[1] - b[1]) * r) / 2) ** 2 +
            Math.cos(a[1] * r) *
              Math.cos(b[1] * r) *
              Math.sin(((a[0] - b[0]) * r) / 2) ** 2,
        ),
      ),
    )
  );
}

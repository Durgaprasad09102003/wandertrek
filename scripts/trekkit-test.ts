import assert from "node:assert/strict";
import { test } from "node:test";
import { convert, units, split, distance } from "../src/features/trekkit/math";
import { tools } from "../src/features/trekkit/registry";
import { TZDate } from "@date-fns/tz";
test("25 unique routes", () =>
  assert.equal(new Set(tools.map((t) => t.route)).size, 25));
test("temperature boundaries and negative temperatures", () => {
  assert.equal(convert("Temperature", "Celsius", "Fahrenheit", -40), -40);
  assert.equal(convert("Temperature", "Celsius", "Kelvin", 0), 273.15);
  assert.ok(Number.isNaN(convert("Temperature", "Kelvin", "Celsius", -1)));
  assert.equal(convert("Temperature", "Fahrenheit", "Celsius", 32), 0);
});
test("all unit pairs round-trip", () => {
  for (const [g, group] of Object.entries(units))
    for (const a of Object.keys(group))
      for (const b of Object.keys(group))
        assert.ok(Math.abs(convert(g, b, a, convert(g, a, b, 19)) - 19) < 1e-8);
  assert.ok(Number.isNaN(convert("Mileage", "km/L", "L/100 km", 0)));
  assert.equal(convert("Length", "miles", "km", 1), 1.609344);
});
test("cent rounding balances the bill", () => {
  for (let n = 0; n < 1000; n++)
    assert.equal(
      split(n, [1, 1, 1]).reduce((a, b) => a + b),
      n,
    );
  assert.deepEqual(split(500, [1, 0, 4]), [100, 0, 400]);
  assert.throws(() => split(300, [0, 0]));
});
test("great circle distance", () =>
  assert.ok(Math.abs(distance([0, 0], [0, 1]) - 111.195) < 0.001));
test("daylight saving", () =>
  assert.equal(
    +new TZDate(2026, 2, 9, 0, 0, 0, "America/New_York") -
      +new TZDate(2026, 2, 8, 0, 0, 0, "America/New_York"),
    23 * 3600000,
  ));

import { addDays, differenceInCalendarDays, parseISO, format } from "date-fns";
import { useState } from "react";
import { PieChart, Pie, Tooltip, BarChart, Bar, XAxis } from "recharts";
import type { Kit, Fields } from "./registry";
import {
  field,
  fmt,
  number,
  Metrics,
  Rows,
  saveRow,
  today,
  Result,
} from "./shared";
import { split } from "./math";
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const cats = [
  "Transport",
  "Accommodation",
  "Food",
  "Shopping",
  "Activities",
  "Tickets",
  "Emergency",
  "Miscellaneous",
];
function Chart({
  items,
  daily,
}: {
  items: Record<string, number>;
  daily?: boolean;
}) {
  const data = Object.entries(items)
    .filter(([, value]) => value > 0)
    .map(([name, value], i) => ({
      name,
      value,
      fill: ["#059669", "#6366f1", "#e8790c", "#0891b2", "#9333ea"][i % 5],
    }));
  return data.length ? (
    <div className="tk-row">
      {daily ? (
        <BarChart data={data} width={260} height={170}>
          <Bar dataKey="value" />
          <XAxis dataKey="name" />
          <Tooltip />
        </BarChart>
      ) : (
        <PieChart width={180} height={180}>
          <Pie data={data} dataKey="value" innerRadius={40} />
          <Tooltip />
        </PieChart>
      )}
      <div>
        {data.map((d) => (
          <p key={d.name}>
            <b style={{ color: d.fill }}>●</b> {d.name} · {fmt(d.value)}
          </p>
        ))}
      </div>
    </div>
  ) : null;
}
function Ledger(k: Kit) {
  const [error, show] = useState(""),
    { v, rows, id } = k,
    f = field(k),
    group = id === 6;
  const people = Array.from(
    new Set(
      (v.names || "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  );
  const paid = new Map<string, number>(),
    owed = new Map<string, number>();
  for (const r of rows)
    if (group) {
      paid.set(r.payer, (paid.get(r.payer) || 0) + Number(r.cents));
      for (const [name, n] of JSON.parse(r.parts) as [string, number][])
        owed.set(name, (owed.get(name) || 0) + n);
    }
  const balances = Array.from(
    new Set([...people, ...paid.keys(), ...owed.keys()]),
  ).map((name) => ({
    name,
    value: (paid.get(name) || 0) - (owed.get(name) || 0),
  }));
  const settlements: string[] = [];
  for (const a of balances.filter((x) => x.value < 0))
    for (const b of balances.filter((x) => x.value > 0)) {
      const n = Math.min(-a.value, b.value);
      if (n > 0) {
        a.value += n;
        b.value -= n;
        settlements.push(a.name + " → " + b.name + " · " + fmt(n / 100));
      }
    }
  const mode = v.mode || "Equal",
    cost = Math.round(
      number(v, "amount") * (group ? 1 : number(v, "rate", 1)) * 100,
    );
  function add() {
    try {
      if (
        !Number.isSafeInteger(cost) ||
        cost <= 0 ||
        !v.amount ||
        (!group && v.rate === "")
      )
        throw Error("Enter a positive amount and rate.");
      if (!group && v.source && v.source !== (v.currency || "INR") && !v.rate)
        throw Error("Enter an explicit exchange rate for this currency.");
      const entry: Fields = {
        amount: v.amount,
        category: v.category || cats[0],
        date: v.date || today(),
        notes: v.notes || "",
        cents: String(cost),
      };
      if (group) {
        const payer = v.payer || people[0],
          weights =
            mode === "Equal"
              ? people.map(() => 1)
              : (v.weights || "").split(",").map(Number);
        if (
          !people.includes(payer) ||
          weights.length !== people.length ||
          people.length < 2
        )
          throw Error(
            "Check the payer and enter one share for each participant.",
          );
        const total = sum(weights);
        if (
          (mode === "Exact" && Math.round(total * 100) !== cost) ||
          (mode === "Percentage" && Math.abs(total - 100) > 0.00001)
        )
          throw Error(
            "Amounts must total the bill or percentages must total 100.",
          );
        const parts = split(cost, weights);
        Object.assign(entry, {
          payer,
          mode,
          weights: v.weights || "",
          parts: JSON.stringify(people.map((name, i) => [name, parts[i]])),
        });
      } else
        Object.assign(entry, {
          rate: v.rate || "1",
          source: v.source || v.currency || "INR",
        });
      saveRow(k, entry, { amount: "", notes: "", weights: "" });
      show("");
    } catch (e) {
      show((e as Error).message);
    }
  }
  const total = sum(rows.map((r) => Number(r.cents))) / 100,
    budget = number(v, "budget");
  function aggregate(key: string) {
    const map = new Map<string, number>();
    for (const r of rows)
      map.set(r[key], (map.get(r[key]) || 0) + Number(r.cents) / 100);
    return Object.fromEntries(map);
  }
  return (
    <>
      <div className="tk-grid">
        {group ? (
          f("names", "Participants, comma separated")
        ) : (
          <>
            {" "}
            {f("start", "Start", "date")}
            {f("end", "End", "date")}
            {f("budget", "Trip budget", "number")}
          </>
        )}
        {f("amount", "Bill amount", "number")}
        {f("category", "Category", "text", cats[0], cats)}
        {f("date", "Expense date", "date", today())}
        {f("notes", "Description")}
        {group ? (
          <>
            {f(
              "payer",
              "Paid by",
              people.length ? people : ["Add participants"],
            )}
            {f("mode", "Split", ["Equal", "Exact", "Percentage", "Shares"])}
            {mode !== "Equal" &&
              f(
                "weights",
                "Comma-separated values in participant order (0 excludes)",
              )}
          </>
        ) : (
          <>
            {f("source", "Bill currency", "text", v.currency || "INR")}
            {f("rate", "Rate to budget currency", "number", "1")}
          </>
        )}
      </div>
      <button className="primary" onClick={add}>
        {Number(v.editing) >= 0 ? "Update" : "Add"} expense
      </button>
      <p role="alert">{error}</p>
      <Metrics
        items={
          group
            ? { "Group spending": total }
            : {
                Spent: total,
                Remaining: budget - total,
                "Daily average (spending days)":
                  total / Math.max(1, Object.keys(aggregate("date")).length),
                Used: budget ? fmt((total / budget) * 100) + "%" : "Set budget",
              }
        }
      />
      {group ? (
        <Result>
          {balances.map(({ name }) => (
            <p key={name}>
              {name} · Paid {fmt((paid.get(name) || 0) / 100)} · Share{" "}
              {fmt((owed.get(name) || 0) / 100)}
            </p>
          ))}
          <h3>Settlement</h3>
          {settlements.join("\n") || "All settled"}
        </Result>
      ) : (
        <>
          {total > budget && budget > 0 && <strong>Over budget</strong>}
          <Chart items={aggregate("category")} />
          <Chart items={aggregate("date")} daily />
          {f("query", "Search by date, category or note", "search")}
        </>
      )}
      {rows.map((r, i) =>
        [r.date, r.category, r.notes]
          .join(" ")
          .toLowerCase()
          .includes((v.query || "").toLowerCase()) ? (
          <div className="tk-row tk-item" key={i}>
            <span>
              {r.date} · {r.category} · {r.notes} · {r.payer || r.source}{" "}
              {r.amount} → {fmt(Number(r.cents) / 100)} {v.currency || "INR"}
            </span>
            <button onClick={() => k.set({ ...r, editing: String(i) })}>
              Edit
            </button>
            <button
              onClick={() =>
                k.replace({
                  values: { ...v, editing: "-1" },
                  rows: rows.filter((_, j) => i !== j),
                })
              }
            >
              Delete
            </button>
          </div>
        ) : null,
      )}
    </>
  );
}
export default function Money(k: Kit) {
  const { id, v, rows } = k,
    f = field(k),
    n = (key: string, d = 0) => number(v, key, d);
  const people = n("people", 1),
    days = n("days", 1),
    ev = v.vehicle === "Electric",
    km =
      n("distance") *
      (v.unit === "Miles" ? 1.609344 : 1) *
      (v.trip === "Return" ? 2 : 1),
    fuel = ev ? (km * n("mileage")) / 100 : km / n("mileage"),
    cost = fuel * n("price"),
    road = cost + n("tolls") + n("parking");
  const items = {
    Lodging: n("room") * n("rooms", 1) * n("nights"),
    Travel: n("transport") + n("local"),
    Food: n("food") * people * days,
    Other:
      sum(
        ["tickets", "activities", "shopping", "insurance", "misc"].map((x) =>
          n(x),
        ),
      ) + sum(rows.map((r) => number(r, "extra"))),
    Emergency: n("buffer"),
  };
  const total = sum(Object.values(items)),
    goal = n("goal") + n("buffer"),
    remaining = Math.max(0, goal - n("saved")),
    left = differenceInCalendarDays(parseISO(v.date || ""), new Date());
  const inputs = (keys: string[]) =>
    keys.map((s) => {
      const [key, label, initial] = s.split(":");
      return f(key, label, "number", initial);
    });
  const invalid = Object.entries(v).some(
    ([key, val]) =>
      ![
        "notes",
        "destination",
        "currency",
        "names",
        "editing",
        "label",
      ].includes(key) && Number(val) < 0,
  );
  return (
    <>
      <div className="tk-grid">
        {f("destination", "Trip / destination")}
        {f(
          "currency",
          "Currency",
          "text",
          "INR",
          Intl.supportedValuesOf("currency"),
        )}
        {[5, 8].includes(id) && inputs(["people:Travellers:1"])}
      </div>
      {id === 6 || id === 7 ? (
        <Ledger {...k} />
      ) : (
        <>
          <div className="tk-grid">
            {id === 5 ? (
              inputs([
                "days:Days:1",
                "nights:Nights",
                "room:Room / night",
                "rooms:Rooms:1",
                "transport:Transportation",
                "food:Food / person / day",
                "local:Local transport",
                "tickets:Tickets",
                "activities:Activities",
                "shopping:Shopping",
                "insurance:Insurance",
                "misc:Miscellaneous",
                "buffer:Emergency buffer",
                "actual:Actual spending",
              ])
            ) : id === 8 ? (
              <>
                {f("vehicle", "Vehicle", [
                  "Petrol",
                  "Diesel",
                  "CNG",
                  "Electric",
                ])}
                {f("unit", "Distance unit", ["Kilometres", "Miles"])}
                {f("trip", "Trip", ["One way", "Return"])}
                {inputs([
                  "distance:Distance",
                  "mileage:" +
                    (ev
                      ? "kWh / 100 km"
                      : v.vehicle === "CNG"
                        ? "km / kg"
                        : "km / litre"),
                  "price:Price per " +
                    (ev ? "kWh" : v.vehicle === "CNG" ? "kg" : "litre"),
                  "tolls:Total tolls",
                  "parking:Parking",
                ])}
              </>
            ) : (
              <>
                {inputs([
                  "goal:Trip cost",
                  "buffer:Emergency buffer",
                  "saved:Current savings",
                  "monthly:Monthly savings",
                ])}
                {f("date", "Departure", "date")}
              </>
            )}
          </div>
          {id === 5 && (
            <>
              <div className="tk-grid">
                {f("label", "Custom expense")}
                {f("extra", "Cost", "number")}
              </div>
              <button
                disabled={!v.label || !n("extra")}
                onClick={() =>
                  saveRow(
                    k,
                    { label: v.label, extra: v.extra },
                    { label: "", extra: "" },
                  )
                }
              >
                Save extra
              </button>
              <Rows kit={k} />
            </>
          )}
          {invalid ||
          !people ||
          !days ||
          !Number.isInteger(people) ||
          !Number.isInteger(days) ? (
            <p>Check amounts and enter positive whole days and travellers.</p>
          ) : id === 5 ? (
            <>
              <Metrics
                items={{
                  Total: total,
                  "Per person": total / people,
                  "Per day": total / days,
                  "Estimate less actual": total - n("actual"),
                }}
              />
              <Chart items={items} />
            </>
          ) : id === 8 ? (
            n("mileage") ? (
              <Metrics
                items={{
                  Kilometres: km,
                  [ev ? "kWh" : v.vehicle === "CNG" ? "kg" : "Litres"]: fuel,
                  Energy: cost,
                  Total: road,
                  "Per traveller": road / people,
                }}
              />
            ) : (
              <p>Enter positive mileage or consumption.</p>
            )
          ) : left > 0 && goal ? (
            <>
              <progress value={Math.min(goal, n("saved"))} max={goal} />
              <Metrics
                items={{
                  Remaining: remaining,
                  Days: left,
                  Daily: remaining / left,
                  Weekly: (remaining / left) * 7,
                  Monthly: (remaining / left) * 30.44,
                  "Projected completion": !remaining
                    ? "Reached"
                    : n("monthly") && remaining / n("monthly") < 12000
                      ? format(
                          addDays(
                            new Date(),
                            Math.ceil((remaining / n("monthly")) * 30.44),
                          ),
                          "PPP",
                        )
                      : "Check savings rate",
                }}
              />
            </>
          ) : (
            <p>Enter a target and future departure.</p>
          )}
        </>
      )}
    </>
  );
}

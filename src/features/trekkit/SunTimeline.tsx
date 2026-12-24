import { useState } from "react";
import { TZDate } from "@date-fns/tz";
import SunCalc from "suncalc";
import type { Geo } from "./geo";
export default function SunTimeline({ geo, date }: { geo: Geo; date: Date }) {
  const [hour, choose] = useState(12);
  const elevations = Array.from({ length: 25 }, (_, h) => {
    const time = new TZDate(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      h,
      0,
      0,
      geo.zone,
    );
    return (
      (SunCalc.getPosition(time, geo.point[1], geo.point[0]).altitude * 180) /
      Math.PI
    );
  });
  return (
    <div>
      <svg
        viewBox="0 0 480 200"
        role="img"
        aria-label="Sun elevation above and below the horizon"
      >
        <rect width="480" height="100" fill="#c5e9ff" />
        <rect y="100" width="480" height="100" fill="#142948" />
        <polyline
          points={elevations
            .map((alt, h) => [20 * h, 100 - alt].join(","))
            .join(" ")}
          stroke="#e18608"
          strokeWidth="3"
          fill="none"
        />
        <circle
          cx={hour * 20}
          cy={100 - elevations[hour]}
          r="8"
          fill="#fbbf24"
          stroke="#854d0e"
        />
      </svg>
      <label>
        Local hour {hour}:00 · {elevations[hour].toFixed(1)}° ·{" "}
        {elevations[hour] > 0 ? "Above horizon" : "Below horizon"}
        <input
          type="range"
          min={0}
          max={23}
          value={hour}
          onChange={(e) => choose(+e.target.value)}
        />
      </label>
    </div>
  );
}

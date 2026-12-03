import { useState } from "react";
import { formatAsOf, formatCount, formatDay } from "../lib/format";
import type { SizeDay } from "../lib/lists";

export function ListSizeChart({ days }: { days: SizeDay[] }) {
  const [selected, setSelected] = useState<string | null>(days.at(-1)?.date ?? null);
  const selectedDay = days.find((day) => day.date === selected) ?? days.at(-1) ?? null;
  const max = Math.max(...days.map((day) => day.memberCount), 1);

  return (
    <div className="chart-panel">
      <p className="window-status">
        {selectedDay ? (
          <span className="readout">
            <strong>{formatDay(selectedDay.date)}</strong> {formatCount(selectedDay.memberCount)} accounts
            reported · {formatAsOf(selectedDay.asOf)}
          </span>
        ) : (
          <span className="readout">No reported sizes yet</span>
        )}
      </p>
      <div className="chart" role="group" aria-label="Reported list size by day">
        <div className="chart-layout">
          <div className="plot">
            {days.map((day) => {
              const height = `${Math.max(4, (day.memberCount / max) * 100)}%`;
              const pressed = day.date === selectedDay?.date;
              return (
                <button
                  key={day.date}
                  type="button"
                  className={`day-col ${day.status}`}
                  aria-pressed={pressed}
                  aria-label={`${formatDay(day.date, "long")}, ${formatCount(day.memberCount)} accounts reported`}
                  onClick={() => setSelected(day.date)}
                >
                  <span className="value">{formatCount(day.memberCount)}</span>
                  <span className="track">
                    <span className="bar" style={{ height }} />
                  </span>
                  <span className="day-name">{formatDay(day.date)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <p className="caption">
        Each bar is the list size reported that day. It is not a count of new additions. Days with no
        report are omitted.
      </p>
    </div>
  );
}

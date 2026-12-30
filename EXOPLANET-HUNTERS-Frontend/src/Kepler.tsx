import React from "react";

type RecordKOI = {
  koi: string;
  name: string;
  label: string;
  split: string;
  values: (number | null)[];
};
export const catalog: Record<string, RecordKOI[]> = require("./catalog.json");
const model = require("./keplerModel.json");
const m = model.metrics;
const percent = (x: number) => (x * 100).toFixed(1) + "%";

export function score(row: RecordKOI) {
  const x = row.values.map((v, i) => Math.fround(v ?? model.median[i]));
  let logOdds = model.intercept;
  for (const tree of model.trees) {
    let node = tree[0];
    while (node[0] >= 0) {
      node = tree[x[node[0]] <= node[1] ? node[2] : node[3]];
    }
    logOdds += node[4];
  }
  return 1 / (1 + Math.exp(-logOdds));
}

export function Kepler({ id }: { id: string }) {
  const rows = catalog[id];
  if (!rows)
    return (
      <p role="alert">
        KIC {id} has no entry in this Kepler Objects of Interest snapshot. No
        inference was made.
      </p>
    );
  return (
    <section aria-label="Kepler results">
      {rows.map((row) => {
        const s = score(row);
        const [period, duration, depth, snr] = row.values;
        return (
          <article className="panel" key={row.koi}>
            <small>
              KIC {id} / {row.koi} · {row.split} record
            </small>
            <h2>{row.name || row.koi}</h2>
            <dl>
              <div>
                <dt>NASA catalog</dt>
                <dd>{row.label}</dd>
              </div>
              <div>
                <dt>Model prediction</dt>
                <dd>{s >= 0.5 ? "Planet-like" : "False positive"}</dd>
              </div>
              <div>
                <dt>Model score (0–1)</dt>
                <dd>{s.toFixed(3)}</dd>
              </div>
            </dl>
            <dl>
              {[
                "Period (days)",
                "Duration (hours)",
                "Depth (ppm)",
                "Signal-to-noise",
              ].map((k, i) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{[period, duration, depth, snr][i] ?? "—"}</dd>
                </div>
              ))}
            </dl>
            <p>
              The score is uncalibrated. Scores of 0.5 or higher are classified
              as planet-like. {row.values.filter((v) => v === null).length}{" "}
              missing inputs replaced with training medians.
            </p>
            {row.split === "Training" && (
              <p>
                This object was used to fit the model. Use a test record to
                demonstrate performance.
              </p>
            )}
          </article>
        );
      })}
    </section>
  );
}

export function Evidence() {
  return (
    <section className="panel">
      <small>KEPLER / HELD-OUT EVALUATION</small>
      <h2>{percent((m.tp + m.tn) / m.test)} catalog agreement</h2>
      <p>
        {m.test} labeled signals from {m.stars} stars excluded from training.
        The model uses published transit and stellar measurements. This
        evaluation covers neither raw light-curve detection nor TESS.
      </p>
      <dl>
        {[
          ["Precision", percent(m.tp / (m.tp + m.fp))],
          ["Recall", percent(m.tp / (m.tp + m.fn))],
          ["False positives", m.fp],
          ["Missed planets", m.fn],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <a href="https://github.com/Naman-Vasudev/Exoplanet_Detection/tree/main/kepler">
        Methods and NASA data source ↗
      </a>
    </section>
  );
}

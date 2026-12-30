import React, { useState } from "react";
import {
  Orbit,
  ArrowUpRight,
  ArrowRight,
  Search,
  BookOpen,
  Github,
  Activity,
} from "lucide-react";
import type { PredictionResult } from "./components/common/DashboardContentWrapper";
import { ActionButtons } from "./components/dashboard/ActionButtons";
import { ToastProvider } from "./components/common/Toast";
import "./App.css";
import { Kepler, Evidence } from "./Kepler";

const reports = [
  ["KIC", "10797460", "9.48804", "0.06160", "Exoplanet transit"],
  ["TIC", "261108232", "2.79226", "0.69530", "Variable star"],
  ["TIC", "294329732", "9.80000", "0.01750", "False positive / noise"],
];
const api = process.env.REACT_APP_API_URL || "http://localhost:8000/api/v1";

function Results({ data: r }: { data: PredictionResult }) {
  const [message, setMessage] = useState("");
  async function share() {
    const url = new URL(window.location.href);
    url.searchParams.set("target", r.tic_id);
    try {
      await navigator.clipboard.writeText(url.href);
      setMessage("Target link copied. Recipients can rerun the analysis.");
    } catch {
      setMessage(url.href);
    }
  }
  return (
    <section className="panel">
      <small>
        {r.mission} / {r.tic_id}
      </small>
      <h2>{r.signal_type || "Unclassified"}</h2>
      <p>
        Experimental TESS output. Class scores come from a classifier trained on
        synthetic examples and have no verified accuracy.
      </p>
      <dl>
        {[
          ["Period", r.period, " d"],
          ["Duration", r.duration_hours, " h"],
          [
            "Depth",
            r.transit_depth == null ? null : (100 * r.transit_depth).toFixed(5),
            "%",
          ],
          ["Signal-to-noise", r.snr, ""],
          ["Epoch", r.t0, " d"],
          ["Transits", r.n_transits, ""],
          ...Object.entries(r.signal_probabilities || {}).map(([k, v]) => [
            k,
            v,
            "%",
          ]),
        ].map(([label, value, unit]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value == null ? "—" : String(value) + unit}</dd>
          </div>
        ))}
      </dl>
      {[r.main_image, r.bls_image, r.phase_folded_image].map(
        (src, i) =>
          src && (
            <img
              key={i}
              src={src}
              alt={["Light curve", "Period search", "Phase-folded transit"][i]}
            />
          ),
      )}
      <details>
        <summary>Features and model contributions</summary>
        <pre>
          {JSON.stringify(
            {
              features: r.features,
              method: r.explainability_mode,
              importance: r.feature_importance,
            },
            null,
            2,
          )}
        </pre>
      </details>
      <ActionButtons result={r} onShare={share} />
      <p>{message}</p>
    </section>
  );
}

export default function App() {
  const [id, setId] = useState(
    new URLSearchParams(window.location.search).get("target") || "",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [kic, setKic] = useState("");
  const tess = id.length > 8;
  function change(value: string) {
    setId(value);
    setKic("");
    setResult(null);
    setError("");
  }
  async function analyze(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const payload: Record<string, string | number> = { tic_id: id };
    setResult(null);
    setError("");
    if (!tess) {
      setKic(String(Number(id)));
      return;
    }
    if (fields.get("custom")) {
      payload.period_override = Number(fields.get("period"));
      payload.t0_override = Number(fields.get("epoch"));
      payload.duration_override = Number(fields.get("hours"));
      if (payload.duration_override / 24 >= payload.period_override) {
        setError("Duration must be shorter than one orbit.");
        return;
      }
    }
    setBusy(true);
    try {
      const response = await fetch(api + "/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(600000),
      });
      const data = await response.json();
      if (!response.ok || data.error || String(data.tic_id) !== id)
        throw new Error(data.error || "No matching result returned.");
      setResult(data);
    } catch (e) {
      setError(
        e instanceof TypeError
          ? "Cannot reach the analysis API. Check the server connection or open a saved report below."
          : String(e),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <ToastProvider>
      <div className="sky">
        <header>
          <nav>
            <strong>
              <Orbit /> Exoplanet Hunters
            </strong>
            <a href="#reports">
              <BookOpen size={17} /> Reports
            </a>
            <a
              href="https://github.com/Naman-Vasudev/Exoplanet_Detection"
              aria-label="GitHub repository"
            >
              <Github size={20} />
            </a>
          </nav>
        </header>
        <main>
          <div className="hero">
            <div className="planet" aria-hidden="true">
              <i />
            </div>
            <small>
              <Activity size={18} /> KEPLER &nbsp;/&nbsp; TESS
            </small>
            <h1>Transit analyzer</h1>
            <p>
              Compare Kepler model predictions with NASA catalog labels. Try KIC
              10797460 to explore two held-out planets.
            </p>
          </div>
          <form className="panel" onSubmit={analyze}>
            <fieldset disabled={busy}>
              <label htmlFor="target">Target ID</label>
              <div className="search">
                <div>
                  <Search size={20} />
                  <input
                    id="target"
                    required
                    pattern="[0-9]*[1-9][0-9]*"
                    inputMode="numeric"
                    title="Enter a positive numeric catalog ID"
                    placeholder="Enter a KIC or TIC number"
                    value={id}
                    onChange={(e) => change(e.target.value.trim())}
                  />
                  {/^\d+$/.test(id) && (
                    <small>{tess ? "TESS" : "Kepler"}</small>
                  )}
                </div>
                <button className="run">
                  {busy ? "Analyzing…" : "Run analysis"}{" "}
                  <ArrowRight size={18} />
                </button>
              </div>
              <p>
                Up to 8 digits route to Kepler (KIC). Longer IDs route to TESS
                (TIC). Kepler runs locally. Experimental TESS analysis requires
                a separate API and AstroNet weights.
              </p>
              <div className="examples">
                Try a target{" "}
                {reports.map(([prefix, num]) => (
                  <button key={num} type="button" onClick={() => change(num)}>
                    {prefix} {num}
                  </button>
                ))}
              </div>
              {tess && <Overrides key={id} />}
            </fieldset>
            <div role="status">
              {busy &&
                "Retrieving observations and fitting the signal. This can take several minutes."}
              {error}
            </div>
          </form>
          {kic && <Kepler id={kic} />}
          <Evidence />
          {result && <Results data={result} />}
          <section id="reports">
            <div className="heading">
              <h2>Archived reports</h2>
              <a href="./Consolidated_Research_Report.pdf">
                Combined PDF <ArrowUpRight size={16} />
              </a>
            </div>
            <p>
              Earlier pipeline outputs using synthetic training examples. These
              historical classifications are unverified and excluded from the
              Kepler evaluation.
            </p>
            {reports.map(([prefix, num, period, depth, type], i) => (
              <a
                className="report"
                key={num}
                href={"./Research_Report_" + prefix + "_" + num + ".pdf"}
              >
                <span className={"orb o" + i} />
                <b>
                  {prefix} {num}
                  <em>{i ? "TESS" : "Kepler"}</em>
                </b>
                <span>
                  {period} d<em>Period</em>
                </span>
                <span>
                  {depth}%<em>Depth</em>
                </span>
                <span>
                  {type}
                  <em>Model classification</em>
                </span>
                <ArrowUpRight size={19} />
              </a>
            ))}
          </section>
          <details>
            <summary>How to interpret a transit</summary>
            <p>
              Period measures the time between dips. Depth measures the fraction
              of starlight blocked. Stellar variability and eclipsing binaries
              can mimic a transit. Compare the folded light curve and class
              scores before selecting targets for follow-up.
            </p>
          </details>
        </main>
      </div>
    </ToastProvider>
  );
}

function Overrides() {
  const [custom, setCustom] = useState(false);
  return (
    <div className="custom">
      <label>
        <input
          type="checkbox"
          name="custom"
          checked={custom}
          onChange={(e) => setCustom(e.target.checked)}
        />{" "}
        Set TESS parameters manually
      </label>
      {custom && (
        <div>
          {[
            ["period", "Period (days)"],
            ["epoch", "Epoch (BTJD)"],
            ["hours", "Duration (hours)"],
          ].map(([name, label]) => (
            <label key={name}>
              {label}
              <input
                required
                type="number"
                step="any"
                min={name === "epoch" ? undefined : 0.000001}
                name={name}
              />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { actualValue as localizedActualValue, formatDecimal, metricsFor, statusLabel } from "../i18n";
import { CityData, Language, MetricKey } from "../types";

interface CompareViewProps {
  language: Language;
  cityA: CityData;
  cityB: CityData;
  setCityA: (id: string) => void;
  setCityB: (id: string) => void;
  setPair: (a: string, b: string) => void;
  openExplorerCity: (cityId: string) => void;
  citiesData: CityData[];
}

const COMPARE_COPY = {
  it: {
    title: "Confronta due comuni",
    intro:
      "Metti fianco a fianco punteggio finale, singole dimensioni e valori reali. Utile per capire se la differenza nasce dalle competenze, dal dopo-diploma o dalla copertura lavoro.",
    cityA: "Comune A",
    cityB: "Comune B",
    change: "Cambia",
    filter: "Filtra comune",
    noMatches: "Nessun comune trovato.",
    finalRank: "su indice finale",
    open: "Apri scheda",
    reading: "Lettura del confronto",
    ahead: "è davanti a",
    by: "di",
    finalIndex: "punti nell'indice finale.",
    largestGap: "La differenza più ampia tra le dimensioni è in",
    gapSuffix: "punti di distanza.",
    note:
      "I punti indice servono per il confronto. Sotto le barre trovi i dati reali: percentuali, FGA universitario o FGA lavoro.",
    quickPairs: "Confronti rapidi",
    points: "punti",
  },
  en: {
    title: "Compare two municipalities",
    intro:
      "Place final score, individual dimensions and real values side by side. Useful to understand whether the gap comes from learning, post-diploma paths or employment coverage.",
    cityA: "Municipality A",
    cityB: "Municipality B",
    change: "Change",
    filter: "Filter municipality",
    noMatches: "No municipality found.",
    finalRank: "in the final index",
    open: "Open card",
    reading: "Comparison reading",
    ahead: "is ahead of",
    by: "by",
    finalIndex: "points in the final index.",
    largestGap: "The widest gap across dimensions is in",
    gapSuffix: "points apart.",
    note:
      "Index points support comparison. The labels below the bars show the real values: percentages, university FGA or employment FGA.",
    quickPairs: "Quick comparisons",
    points: "points",
  },
} as const;

const QUICK_COMPARE_PAIRS = [
  { a: "merate-lecco", b: "milano-milano", label: "Merate / Milano" },
  { a: "milano-milano", b: "roma-roma", label: "Milano / Roma" },
  { a: "bologna-bologna", b: "napoli-napoli", label: "Bologna / Napoli" },
] as const;

function metricScore(city: CityData, metric: MetricKey): number {
  return city[metric];
}

function metricDelta(city: CityData, metric: MetricKey): number {
  if (metric === "totalScore") return city.totalScore - 100;
  return city.deltas[metric];
}

export default function CompareView({
  language,
  cityA,
  cityB,
  setCityA,
  setCityB,
  setPair,
  openExplorerCity,
  citiesData,
}: CompareViewProps) {
  const copy = COMPARE_COPY[language];
  const metrics = metricsFor(language);
  const summary = useMemo(() => {
    const diff = cityA.totalScore - cityB.totalScore;
    const leader = diff >= 0 ? cityA : cityB;
    const follower = diff >= 0 ? cityB : cityA;
    const strongestGap = metrics.filter((metric) => metric.id !== "totalScore")
      .map((metric) => ({
        metric,
        gap: metricScore(cityA, metric.id) - metricScore(cityB, metric.id),
      }))
      .sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))[0];

    return {
      leader,
      follower,
      diff: Math.abs(diff),
      strongestGap,
    };
  }, [cityA, cityB, metrics]);


  return (
    <div className="atlas-inner-view">
      <div className="atlas-intro">
        <h1>{copy.title}</h1>
        <p>{copy.intro}</p>
      </div>
      <div className="atlas-compare-columns atlas-compare-headings">
        <div>
          <CityPicker label={copy.cityA} city={cityA} options={citiesData.filter((city) => city.id !== cityB.id)} copy={copy} onPick={setCityA} />
          <CityHeader city={cityA} language={language} copy={copy} onOpen={() => openExplorerCity(cityA.id)} />
        </div>
        <div>
          <CityPicker label={copy.cityB} city={cityB} options={citiesData.filter((city) => city.id !== cityA.id)} copy={copy} onPick={setCityB} />
          <CityHeader city={cityB} language={language} copy={copy} onOpen={() => openExplorerCity(cityB.id)} />
        </div>
      </div>
      <div className="atlas-quick-cities" aria-label={copy.quickPairs}>
        <span className="atlas-muted">{copy.quickPairs}:</span>
        {QUICK_COMPARE_PAIRS.map((pair) => (
          <button key={pair.label} type="button" className="atlas-text-button"
            aria-pressed={(cityA.id === pair.a && cityB.id === pair.b) || (cityA.id === pair.b && cityB.id === pair.a)}
            onClick={() => setPair(pair.a, pair.b)}>{pair.label}</button>
        ))}
      </div>
      <p className="atlas-muted atlas-compare-note">{copy.note}</p>
      {metrics.map((metric) => (
        <CompareRow key={metric.id} definition={metric} cityA={cityA} cityB={cityB} language={language} copy={copy} />
      ))}
      <section className="atlas-section atlas-reading">
        <h2>{copy.reading}</h2>
        <p>{summary.leader.name} {copy.ahead} {summary.follower.name} {copy.by} {formatDecimal(summary.diff, language, 2)} {copy.finalIndex}
          {" "}{copy.largestGap} «{summary.strongestGap.metric.label}», {copy.by} {formatDecimal(Math.abs(summary.strongestGap.gap), language, 2)} {copy.gapSuffix}</p>
      </section>
    </div>
  );
}

function CityPicker({ label, city, options, copy, onPick }: {
  label: string;
  city: CityData;
  options: CityData[];
  copy: (typeof COMPARE_COPY)[Language];
  onPick: (id: string) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const query = search.trim().toLowerCase();
  const matches = options.filter((option) => (option.name + " " + option.provinceCode + " " + option.province).toLowerCase().includes(query));

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    setSearch("");
    button.current?.focus();
  };

  return (
    <div className="atlas-compare-picker" onKeyDown={(event) => {
      if (event.key === "Escape" && open) { event.preventDefault(); close(); }
    }} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <span className="atlas-data-label" id={id + "-label"}>{label}</span>
      <button ref={button} type="button" className="atlas-picker-trigger" aria-labelledby={id + "-label " + id + "-place " + id + "-change"}
        aria-expanded={open} aria-controls={open ? id + "-options" : undefined} onClick={() => open ? close() : setOpen(true)}>
        <span id={id + "-place"}>{city.name} ({city.provinceCode})</span><span id={id + "-change"}>{copy.change}</span>
      </button>
      {open && <div className="atlas-picker-options" id={id + "-options"}>
        <div className="atlas-field">
          <label htmlFor={id + "-search"}>{copy.filter}</label>
          <input ref={input} id={id + "-search"} type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        {matches.length ? (
          <ul>{matches.slice(0, 20).map((option) => <li key={option.id}>
            <button type="button" onClick={() => { onPick(option.id); close(); }}>{option.name} ({option.provinceCode})</button>
          </li>)}</ul>
        ) : <p role="status">{copy.noMatches}</p>}
      </div>}
    </div>
  );
}

function CityHeader({ city, language, copy, onOpen }: {
  city: CityData;
  language: Language;
  copy: (typeof COMPARE_COPY)[Language];
  onOpen: () => void;
}) {
  return (
    <section className="atlas-compare-place">
      <p className="atlas-muted">{city.provinceCode} · {city.region}</p>
      <h2>{city.name}</h2>
      <p><strong>{formatDecimal(city.totalScore, language, 1)}</strong> · #{city.rank} {copy.finalRank}</p>
      <p>{statusLabel(city.status, language)}</p>
      <button type="button" className="atlas-text-button" aria-label={copy.open + ": " + city.name} onClick={onOpen}>{copy.open}</button>
    </section>
  );
}

function CompareRow({ definition, cityA, cityB, language, copy }: {
  definition: ReturnType<typeof metricsFor>[number];
  cityA: CityData;
  cityB: CityData;
  language: Language;
  copy: (typeof COMPARE_COPY)[Language];
}) {
  const metric = definition.id;
  const aScore = metricScore(cityA, metric);
  const bScore = metricScore(cityB, metric);
  const max = Math.max(aScore, bScore, 110);
  const min = Math.min(aScore, bScore, 70);
  const width = (value: number) => Math.max(6, ((value - min) / (max - min || 1)) * 100) + "%";

  return (
    <section className="atlas-compare-metric">
      <h2>{definition.label} <span>· {definition.weight}</span></h2>
      <p>{definition.description}</p>
      <div className="atlas-compare-columns">
        {[cityA, cityB].map((city, index) => {
          const score = metricScore(city, metric);
          return (
            <div key={index}>
              <p>{city.name}</p>
              <p><strong>{formatDecimal(score, language, 2)}</strong> · {formatDecimal(metricDelta(city, metric), language, 2, true)} {copy.points}</p>
              <div className="atlas-progress" aria-hidden="true"><div style={{ width: width(score), backgroundColor: index === 0 ? "var(--atlas-accent)" : "var(--atlas-focus)" }} /></div>
              <p className="atlas-muted">{localizedActualValue(city, metric, language)}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

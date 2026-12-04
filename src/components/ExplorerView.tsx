import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Minus, Search, X } from "lucide-react";
import { assetPath, dataPath } from "../data";
import snapshot from "../../config/analysis_config.json";
import {
  actualValue as localizedActualValue,
  formatDecimal,
  formatIndexChange,
  UI_COPY,
  formatNumber,
  metricsFor,
  statusLabel,
  strongestMetricLabel,
} from "../i18n";
import { CityData, Language, MetricKey, SchoolData, ViewType } from "../types";
import ItalyDotMap, { mapColorStops } from "./ItalyDotMap";
import HomeView from "./HomeView";

interface ExplorerViewProps {
  isCurrent: boolean;
  language: Language;
  setView: (view: ViewType) => void;
  openComparison: (cityId: string) => void;
  citiesData: CityData[];
  activeCityId: string | null;
  setActiveCityId: (cityId: string) => void;
}

type SortDirection = "asc" | "desc";
type SchoolSortField = "scuola" | "diplomati" | "uniScore" | "lavScore";

let schoolRequest: Promise<Record<string, SchoolData[]>> | null = null;

function loadSchools() {
  if (!schoolRequest) {
    schoolRequest = fetch(dataPath("indirizzi-comuni.json"))
      .then((response) => {
        if (!response.ok) throw new Error("School data could not be loaded");
        return response.json();
      })
      .catch((error) => {
        schoolRequest = null;
        throw error;
      });
  }
  return schoolRequest;
}

const EXPLORER_COPY = {
  it: {
    title: "Esplora i comuni",
    rank: "Posizione",
    mapArea: "Tutta Italia",
    matches: "comuni",
    topFive: "I primi cinque",
    topFiveLabel: "Posizione nazionale · indice complessivo",
    rankingLink: "Classifica completa",
    mapSelection: "Comune selezionato",
    cityPage: "Scheda comunale",
    jumpToMap: "Vai alla mappa",
    observed: "Dato osservato",
    schoolError: "Impossibile caricare le scuole incluse.",
    mapError: "Coordinate non disponibili. Puoi consultare i comuni dalla ricerca e dalla classifica.",
    dimensionTitle: "Indicatore",
    dimensionIntro:
      "L'indice complessivo e le cinque dimensioni spiegano da dove arriva il risultato del comune. Selezionane una per aggiornare mappa, legenda e lettura della scheda.",
    searchLabel: "Cerca un comune",
    searchPlaceholder: "Nome del comune",
    clearSearch: "Cancella ricerca",
    noMunicipality: "Nessun comune trovato con i filtri attivi.",
    region: "Regione",
    level: "Fascia",
    allRegions: "Tutte",
    allLevels: "Tutti",
    mapScale: "Scala della mappa",
    mapText: "La scala va dai risultati più bassi ai risultati più alti nella dimensione selezionata.",
    distribution: "Distribuzione geografica",
    highlighted: "Sono evidenziati",
    onTotal: "comuni su",
    background: "gli altri restano sullo sfondo.",
    schoolsTitle: "Scuole incluse a",
    schoolsText:
      "Indirizzi di scuola secondaria di II grado presenti in Eduscopio e usati per l'aggregazione comunale.",
    schoolPlaceholder: "Cerca scuola o indirizzo",
    loadingSchools: "Caricamento delle scuole...",
    noSchools: "Nessuna scuola corrisponde alla ricerca nel comune di",
    school: "Istituto",
    track: "Indirizzo",
    graduates: "Diplomati",
    uniFga: "FGA università",
    workFga: "FGA lavoro",
    index: "Indice",
    yearChange: `Rispetto a Eduscopio ${snapshot.previous_eduscopio_edition}`,
    unavailableChange: "confronto non disponibile",
    report: "Pagella del comune",
    strongest: "Punto più forte",
    workCoverageBefore: "I dati lavoro coprono il",
    workCoverageAfter: "% dei diplomati considerati.",
    compare: "Confronta questo comune",
    points: "punti",
  },
  en: {
    title: "Explore municipalities",
    rank: "Rank",
    mapArea: "All Italy",
    matches: "municipalities",
    topFive: "The top five",
    topFiveLabel: "National rank · overall index",
    rankingLink: "Full rankings",
    mapSelection: "Selected municipality",
    cityPage: "Municipal data page",
    jumpToMap: "Go to map",
    observed: "Observed value",
    schoolError: "The school data could not be loaded.",
    mapError: "Coordinates are unavailable. Municipalities remain available in search and rankings.",
    dimensionTitle: "Indicator",
    dimensionIntro:
      "The overall index and five dimensions explain where the municipal result comes from. Select one to update the map, legend and report card.",
    searchLabel: "Search for a municipality",
    searchPlaceholder: "Municipality name",
    clearSearch: "Clear search",
    noMunicipality: "No municipality matches the active filters.",
    region: "Region",
    level: "Level",
    allRegions: "All",
    allLevels: "All",
    mapScale: "Map scale",
    mapText: "The scale runs from the lowest to the highest results in the selected dimension.",
    distribution: "Geographic distribution",
    highlighted: "Highlighted:",
    onTotal: "municipalities out of",
    background: "the others remain in the background.",
    schoolsTitle: "Schools included in",
    schoolsText:
      "Upper-secondary school tracks found in Eduscopio and used for the municipal aggregation.",
    schoolPlaceholder: "Search school or track",
    loadingSchools: "Loading schools...",
    noSchools: "No school matches the search in",
    school: "School",
    track: "Track",
    graduates: "Graduates",
    uniFga: "University FGA",
    workFga: "Employment FGA",
    index: "Index",
    yearChange: `Since Eduscopio ${snapshot.previous_eduscopio_edition}`,
    unavailableChange: "comparison unavailable",
    report: "Municipality report card",
    strongest: "Strongest point",
    workCoverageBefore: "Employment data cover",
    workCoverageAfter: "% of considered graduates.",
    compare: "Compare this municipality",
    points: "points",
  },
} as const;

function metricScore(city: CityData, metric: MetricKey): number {
  return city[metric];
}

function metricDelta(city: CityData, metric: MetricKey): number | null {
  if (metric === "totalScore") return city.totalScore - 100;
  return city.deltas[metric];
}

function metricLegendValue(value: number, metric: MetricKey, language: Language): string {
  const valueLabel = formatDecimal(metric === "totalScore" ? value : value - 100, language, 1, metric !== "totalScore");
  return language === "it" ? valueLabel + " punti" : valueLabel + " points";
}

function progressWidth(score: number): string {
  return `${Math.min(100, Math.max(5, ((score - 80) / 42) * 100))}%`;
}

function schoolSortValue(school: SchoolData, field: SchoolSortField): string | number | null {
  if (field === "scuola") return school.scuola;
  return school[field];
}

export default function ExplorerView({
  isCurrent,
  language,
  setView,
  openComparison,
  citiesData,
  activeCityId,
  setActiveCityId,
}: ExplorerViewProps) {
  const copy = EXPLORER_COPY[language];
  const metrics = metricsFor(language);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [highlightedSuggestion, setHighlightedSuggestion] = useState(-1);
  const [selectedRegion, setSelectedRegion] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [colorMetric, setColorMetric] = useState<MetricKey>("totalScore");
  const [schools, setSchools] = useState<SchoolData[]>([]);
  const [schoolsLoading, setSchoolsLoading] = useState(false);
  const [schoolsFailed, setSchoolsFailed] = useState(false);
  const [schoolsAttempt, setSchoolsAttempt] = useState(0);
  const [schoolSearchQuery, setSchoolSearchQuery] = useState("");
  const [schoolSort, setSchoolSort] = useState<{ field: SchoolSortField; direction: SortDirection }>({
    field: "diplomati",
    direction: "desc",
  });

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchResultsRef = useRef<HTMLDivElement | null>(null);
  const cityHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const regions = useMemo(() => Array.from(new Set(citiesData.map((city) => city.region))).sort(), [citiesData]);
  const statuses = useMemo(() => Array.from(new Set(citiesData.map((city) => city.status))), [citiesData]);

  const focusCities = useMemo(() => {
    return citiesData.filter((city) => {
      const matchesRegion = !selectedRegion || city.region === selectedRegion;
      const matchesStatus = !selectedStatus || city.status === selectedStatus;
      return matchesRegion && matchesStatus;
    });
  }, [citiesData, selectedRegion, selectedStatus]);

  const focusCityIds = useMemo(() => new Set(focusCities.map((city) => city.id)), [focusCities]);
  const activeMetric = metrics.find((metric) => metric.id === colorMetric) || metrics[0];

  const activeCity = useMemo(() => {
    return citiesData.find((city) => city.id === activeCityId) || focusCities[0] || citiesData[0];
  }, [activeCityId, citiesData, focusCities]);
  const indexChange = activeCity.indexChange;
  const changeSign = Math.sign(indexChange?.points ?? 0);
  const ChangeIcon = changeSign > 0 ? ArrowUpRight : changeSign < 0 ? ArrowDownRight : Minus;

  const selectFilter = (region: string, status: string) => {
    setSelectedRegion(region);
    setSelectedStatus(status);
    setHighlightedSuggestion(-1);
    const matches = (city: CityData) => (!region || city.region === region) && (!status || city.status === status);
    if (!matches(activeCity)) {
      const first = citiesData.find(matches);
      if (first) setActiveCityId(first.id);
    }
  };

  const searchMatches = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    const pool = focusCities;
    const matches = query
      ? pool.filter((city) => (
          city.name.toLowerCase().includes(query) ||
          city.province.toLowerCase().includes(query) ||
          city.provinceCode.toLowerCase().includes(query) ||
          city.region.toLowerCase().includes(query)
        ))
      : pool;

    return matches.slice(0, 8);
  }, [focusCities, searchQuery]);

  useEffect(() => {
    const results = searchResultsRef.current;
    const activeOption = results?.querySelector('[aria-selected="true"]');
    if (!searchOpen || !results || !(activeOption instanceof HTMLElement)) return;
    if (activeOption.offsetTop < results.scrollTop) results.scrollTop = activeOption.offsetTop;
    const bottom = activeOption.offsetTop + activeOption.offsetHeight;
    if (bottom > results.scrollTop + results.clientHeight) results.scrollTop = bottom - results.clientHeight;
  }, [highlightedSuggestion, searchOpen]);

  useEffect(() => {
    if (!isCurrent) return;
    let cancelled = false;
    setSchoolsLoading(true);
    setSchoolsFailed(false);
    setSchoolSearchQuery("");
    async function fetchSchools() {
      try {
        const schoolIndex = await loadSchools();
        if (!cancelled) setSchools(schoolIndex[activeCity.id] || []);
      } catch {
        if (!cancelled) {
          setSchools([]);
          setSchoolsFailed(true);
        }
      } finally {
        if (!cancelled) setSchoolsLoading(false);
      }
    }
    fetchSchools();
    return () => { cancelled = true; };
  }, [activeCity, isCurrent, schoolsAttempt]);

  const filteredSchools = useMemo(() => {
    const query = schoolSearchQuery.toLowerCase();
    const filtered = schools.filter((school) => (
      school.scuola.toLowerCase().includes(query) ||
      school.indirizzo.toLowerCase().includes(query) ||
      school.codice.toLowerCase().includes(query)
    ));

    return [...filtered].sort((a, b) => {
      const aValue = schoolSortValue(a, schoolSort.field);
      const bValue = schoolSortValue(b, schoolSort.field);

      if (aValue === null && bValue === null) return 0;
      if (aValue === null) return 1;
      if (bValue === null) return -1;

      const base = typeof aValue === "string"
        ? aValue.localeCompare(String(bValue), "it")
        : Number(aValue) - Number(bValue);

      return schoolSort.direction === "asc" ? base : -base;
    });
  }, [schoolSearchQuery, schoolSort, schools]);

  const pickCity = (city: CityData) => {
    setActiveCityId(city.id);
    setSearchQuery("");
    setSearchOpen(false);
    setHighlightedSuggestion(-1);
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && searchOpen) {
      event.preventDefault();
      setSearchOpen(false);
      setHighlightedSuggestion(-1);
      return;
    }
    if (!searchMatches.length) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSearchOpen(true);
      setHighlightedSuggestion((current) => searchOpen ? Math.min(searchMatches.length - 1, current + 1) : 0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSearchOpen(true);
      setHighlightedSuggestion((current) => current < 0 ? searchMatches.length - 1 : Math.max(0, current - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      pickCity(searchMatches[highlightedSuggestion] || searchMatches[0]);
    }
  };

  const handleSchoolSort = (field: SchoolSortField) => {
    setSchoolSort((current) => ({
      field,
      direction: current.field === field && current.direction === "desc" ? "asc" : "desc",
    }));
  };

  const selectFromRanking = (cityId: string) => {
    setActiveCityId(cityId);
    if (window.matchMedia("(max-width: 680px)").matches) {
      window.requestAnimationFrame(() => cityHeadingRef.current?.focus());
    }
  };

  const hasCoordinates = useMemo(() => citiesData.some((city) => city.coordinates), [citiesData]);
  const stops = mapColorStops(colorMetric);
  const lowest = stops[0].value;
  const highest = stops[stops.length - 1].value;
  const legendGradient = stops.map(({ color, value }) =>
    color + " " + ((value - lowest) / (highest - lowest)) * 100 + "%"
  ).join(", ");

  return (
    <div className="atlas-explorer">
      <div className="atlas-intro">
        <h1>{UI_COPY[language].atlasTitle}</h1>
        <p>{UI_COPY[language].atlasIntro}</p>
      </div>

      <div className="atlas-workspace">
        <section className="atlas-search-panel" aria-label={copy.title}>
          <div className="atlas-search">
            <label htmlFor="city-search">{copy.searchLabel}</label>
            <div className="atlas-search-field">
              <Search size={20} aria-hidden="true" />
              <input
                ref={searchInputRef}
                id="city-search"
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={searchOpen}
                aria-controls={searchOpen ? "city-results" : undefined}
                aria-activedescendant={searchOpen && searchMatches[highlightedSuggestion] ? "city-result-" + searchMatches[highlightedSuggestion].id : undefined}
                placeholder={copy.searchPlaceholder}
                autoComplete="off"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onClick={() => setSearchOpen(true)}
                onBlur={() => setSearchOpen(false)}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setHighlightedSuggestion(-1);
                  setSearchOpen(true);
                }}
                onKeyDown={handleSearchKeyDown}
              />
              {searchQuery && (
                <button type="button" className="atlas-search-clear" aria-label={copy.clearSearch} onClick={() => {
                  setSearchQuery("");
                  setHighlightedSuggestion(-1);
                  searchInputRef.current?.focus();
                  setSearchOpen(true);
                }}>
                  <X size={18} aria-hidden="true" />
                </button>
              )}
              {searchOpen && (
                <div ref={searchResultsRef} className="atlas-results">
                  {!searchMatches.length && <p role="status">{copy.noMunicipality}</p>}
                  <ul id="city-results" role="listbox" aria-label={copy.searchLabel}>
                    {searchMatches.map((city, index) => (
                      <li
                        key={city.id}
                        id={"city-result-" + city.id}
                        role="option"
                        aria-selected={index === highlightedSuggestion}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => setHighlightedSuggestion(index)}
                        onClick={() => pickCity(city)}
                      >
                        <span><strong>{city.name}</strong><small>{city.provinceCode} · {city.region}</small></span>
                        <span>{formatDecimal(city.totalScore, language, 2)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="atlas-city-summary" aria-live="polite">
            <p className="atlas-city-region">{activeCity.province} ({activeCity.provinceCode}) · {activeCity.region}</p>
            <h2 ref={cityHeadingRef} tabIndex={-1}>{activeCity.name}</h2>
            <dl className="atlas-key-values">
              <div><dt>{copy.index}</dt><dd>{formatDecimal(activeCity.totalScore, language, 2)}</dd></div>
              <div><dt>{copy.rank}</dt><dd>{activeCity.rank} / {formatNumber(citiesData.length, language)}</dd></div>
              <div><dt>{copy.graduates}</dt><dd>{formatNumber(activeCity.details.diplomati, language)}</dd></div>
            </dl>
            <p className="atlas-city-status">{copy.level}: <strong>{statusLabel(activeCity.status, language)}</strong></p>
            <p className="atlas-index-change">
              {copy.yearChange} {indexChange ? (
                <><strong className="atlas-change-value" data-sign={changeSign}>
                  <ChangeIcon size={15} strokeWidth={2} aria-hidden="true" />
                  {formatIndexChange(indexChange.points, language)} {copy.points}
                </strong>
                  {" "}<span className="atlas-change-reference">· {copy.index} {snapshot.previous_eduscopio_edition} {formatDecimal(indexChange.previousScore, language, 2)}</span></>
              ) : copy.unavailableChange}
            </p>
          </div>

          <div className="atlas-summary-actions">
            <button type="button" className="atlas-action" onClick={() => openComparison(activeCity.id)}>{copy.compare}</button>
            <a href={assetPath((language === "en" ? "en/" : "") + "comuni/" + activeCity.id + "/")}>{copy.cityPage}</a>
            <a className="atlas-mobile-map" href="#atlas-map">{copy.jumpToMap}</a>
          </div>

        </section>

        <figure id="atlas-map" className="atlas-map" aria-labelledby="atlas-map-title">
          <div className="atlas-map-heading">
            <h2 id="atlas-map-title">{copy.distribution}</h2>
            <p>{selectedRegion || copy.mapArea} · {formatNumber(focusCities.length, language)} {copy.matches}</p>
          </div>
          <div className="atlas-map-tools">
            <Select id="atlas-region" label={copy.region} value={selectedRegion} onChange={(region) => selectFilter(region, selectedStatus)} options={regions} all={copy.allRegions} language={language} />
            <Select id="atlas-level" label={copy.level} value={selectedStatus} onChange={(level) => selectFilter(selectedRegion, level)} options={statuses} all={copy.allLevels} language={language} />
            <div>
              <label htmlFor="atlas-map-metric">{copy.dimensionTitle}</label>
              <select id="atlas-map-metric" value={colorMetric} onChange={(event) => setColorMetric(event.target.value as MetricKey)}>
                {metrics.map((metric) => <option key={metric.id} value={metric.id}>{metric.label}</option>)}
              </select>
            </div>
          </div>
          {!focusCities.length && <p role="status" className="atlas-map-empty">{copy.noMunicipality}</p>}
          {isCurrent && hasCoordinates && (
            <ItalyDotMap cities={citiesData} activeCityId={activeCity.id} colorMetric={colorMetric} focusCityIds={focusCityIds}
              language={language} onSelectCity={setActiveCityId} />
          )}
          {isCurrent && !hasCoordinates && <p className="atlas-map-fallback" role="status">{copy.mapError}</p>}
          <figcaption className="atlas-map-caption">
            <div>
              <p><strong>{copy.mapSelection}: {activeCity.name}.</strong> {activeMetric.description}</p>
              <p className="atlas-muted">{copy.highlighted} {formatNumber(focusCities.length, language)} {copy.onTotal} {formatNumber(citiesData.length, language)}; {copy.background}</p>
            </div>
            <div className="atlas-map-legend" title={copy.mapText}>
              <span>{copy.mapScale}</span>
              <div aria-hidden="true" className="atlas-map-scale" style={{ background: "linear-gradient(90deg, " + legendGradient + ")" }} />
              <div>
                <span>≤ {metricLegendValue(lowest, colorMetric, language)}</span>
                <span>≥ {metricLegendValue(highest, colorMetric, language)}</span>
              </div>
            </div>
          </figcaption>
        </figure>

        <section className="atlas-ranking-preview" aria-labelledby="atlas-preview-title">
          <div className="atlas-preview-heading">
            <h2 id="atlas-preview-title">{copy.topFive}</h2>
            <button type="button" className="atlas-text-button" onClick={() => setView("rankings")}>{copy.rankingLink}</button>
          </div>
          <p>{copy.topFiveLabel}{selectedRegion ? " · " + selectedRegion : ""}</p>
          <ol className="atlas-top-five">
            {focusCities.slice(0, 5).map((city) => (
              <li key={city.id}>
                <button type="button" aria-pressed={city.id === activeCity.id} onClick={() => selectFromRanking(city.id)}>
                  <span>{city.rank}.</span>
                  <span>{city.name}</span>
                  <span className="atlas-progress" aria-hidden="true"><span style={{ width: Math.min(100, Math.max(38, (city.totalScore - 90) * 5.2) / 155 * 100) + "%" }} /></span>
                  <strong>{formatDecimal(city.totalScore, language, 2)}</strong>
                </button>
              </li>
            ))}
          </ol>
          {!focusCities.length && <p className="atlas-muted">{copy.noMunicipality}</p>}
        </section>
      </div>

      <section className="atlas-section" aria-labelledby="atlas-report">
        <div className="atlas-section-heading">
          <h2 id="atlas-report">{copy.report} · {activeCity.name}</h2>
          <p>{copy.dimensionIntro}</p>
        </div>
        <div className="atlas-metric-list">
          {metrics.filter((metric) => metric.id !== "totalScore").map((metric) => {
            const score = metricScore(activeCity, metric.id);
            const delta = metricDelta(activeCity, metric.id) ?? 0;
            return (
              <div key={metric.id} className="atlas-metric-row">
                <div>
                  <h3>{metric.label} <span>· {metric.weight}</span></h3>
                  <p>{metric.description}</p>
                </div>
                <div><span className="atlas-data-label">{copy.observed}</span><strong>{localizedActualValue(activeCity, metric.id, language)}</strong></div>
                <div><span className="atlas-data-label">{copy.index}</span><strong>{formatDecimal(score, language, 2)}</strong>
                  <p>{formatDecimal(delta, language, 2, true)} {copy.points}</p>
                  <div className="atlas-progress" aria-hidden="true"><div style={{ width: progressWidth(score), backgroundColor: metric.color }} /></div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="atlas-muted atlas-quick-reading"><strong>{copy.strongest}: {strongestMetricLabel(activeCity, language)}.</strong> {copy.workCoverageBefore} {formatDecimal(activeCity.details.workCoverage, language, 1)}{copy.workCoverageAfter}</p>
      </section>

      <section className="atlas-section" aria-labelledby="atlas-schools">
        <div className="atlas-section-heading">
          <h2 id="atlas-schools">{copy.schoolsTitle} {activeCity.name}</h2>
          <p>{copy.schoolsText}</p>
        </div>
        <div className="atlas-school-search">
          <label htmlFor="atlas-school-search">{copy.schoolPlaceholder}</label>
          <input id="atlas-school-search" type="search" value={schoolSearchQuery} onChange={(event) => setSchoolSearchQuery(event.target.value)} />
        </div>

        {schoolsLoading ? <p role="status">{copy.loadingSchools}</p> : schoolsFailed ? (
          <p role="status">{copy.schoolError} <button type="button" className="atlas-text-button" onClick={() => setSchoolsAttempt((attempt) => attempt + 1)}>{UI_COPY[language].retry}</button></p>
        ) : filteredSchools.length === 0 ? (
          <p role="status">{copy.noSchools} {activeCity.name}.</p>
        ) : (
          <div className="atlas-table-region" tabIndex={0} role="region" aria-labelledby="atlas-schools">
            <table className="atlas-school-table">
              <thead><tr>
                <th scope="col" aria-sort={schoolSort.field === "scuola" ? (schoolSort.direction === "asc" ? "ascending" : "descending") : undefined}>
                  <SortHeader label={copy.school} field="scuola" activeSort={schoolSort} onSort={handleSchoolSort} />
                </th>
                <th scope="col">{copy.track}</th>
                <th scope="col" aria-sort={schoolSort.field === "diplomati" ? (schoolSort.direction === "asc" ? "ascending" : "descending") : undefined}>
                  <SortHeader label={copy.graduates} field="diplomati" activeSort={schoolSort} onSort={handleSchoolSort} />
                </th>
                <th scope="col" aria-sort={schoolSort.field === "uniScore" ? (schoolSort.direction === "asc" ? "ascending" : "descending") : undefined}>
                  <SortHeader label={copy.uniFga} field="uniScore" activeSort={schoolSort} onSort={handleSchoolSort} />
                </th>
                <th scope="col" aria-sort={schoolSort.field === "lavScore" ? (schoolSort.direction === "asc" ? "ascending" : "descending") : undefined}>
                  <SortHeader label={copy.workFga} field="lavScore" activeSort={schoolSort} onSort={handleSchoolSort} />
                </th>
              </tr></thead>
              <tbody>
                {filteredSchools.map((school, index) => (
                  <tr key={school.codice + "-" + school.indirizzo + "-" + index}>
                    <th scope="row">{school.scuola}<small>{school.codice}</small></th>
                    <td>{school.indirizzo}</td>
                    <td>{school.diplomati > 0 ? formatNumber(school.diplomati, language) : "—"}</td>
                    <td>{school.uniScore !== null ? formatDecimal(school.uniScore, language, 1) : "—"}</td>
                    <td>{school.lavScore !== null ? formatDecimal(school.lavScore, language, 1) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <HomeView setView={setView} citiesData={citiesData} language={language} />
    </div>
  );
}

function Select({ id, label, value, onChange, options, all, language }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  all: string;
  language: Language;
}) {
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{all}</option>
        {options.map((option) => <option key={option} value={option}>{statusLabel(option, language)}</option>)}
      </select>
    </div>
  );
}

function SortHeader({ label, field, activeSort, onSort }: {
  label: string;
  field: SchoolSortField;
  activeSort: { field: SchoolSortField; direction: SortDirection };
  onSort: (field: SchoolSortField) => void;
}) {
  return <button type="button" className="atlas-text-button" onClick={() => onSort(field)}>
    {label}{activeSort.field === field && <span aria-hidden="true"> {activeSort.direction === "asc" ? "↑" : "↓"}</span>}
  </button>;
}

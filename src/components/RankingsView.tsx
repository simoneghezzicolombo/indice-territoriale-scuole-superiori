import { useMemo, useState } from "react";
import { formatDecimal, formatIndexChange, formatNumber, metricsFor, statusLabel, strongestMetricLabel, ZONE_COPY } from "../i18n";
import { CityData, Language, MetricKey } from "../types";
import snapshot from "../../config/analysis_config.json";

interface RankingsViewProps {
  language: Language;
  openComparison: (cityId: string) => void;
  openExplorerCity: (cityId: string) => void;
  citiesData: CityData[];
}

type RankingMetric = MetricKey | "indexChange";
type SortField = RankingMetric | "name" | "region";

const previousEdition = snapshot.previous_eduscopio_edition;
const currentEdition = snapshot.eduscopio_edition;

const RANKINGS_COPY = {
  it: {
    title: "Classifica nazionale",
    intro:
      "Graduatoria dei comuni coperti dall'indice. Puoi ordinare la tabella per punteggio finale o per singola dimensione.",
    export: "Esporta CSV",
    compareShort: "Confronta",
    matches: "comuni",
    rank: "Posizione",
    area: "Area geografica",
    metric: "Indicatore",
    search: "Filtra per comune, provincia o regione",
    noRows: "Nessun comune corrispondente ai filtri.",
    municipality: "Comune",
    province: "Prov.",
    region: "Regione",
    delta: "Scostamento",
    editions: "Confronto tra edizioni",
    yearChange: `Variazione dal ${previousEdition}`,
    yearChangePoints: "Variazione (punti)",
    editionScores: `Indice ${previousEdition} → ${currentEdition}`,
    priorScore: `Indice ${previousEdition}`,
    currentScore: `Indice ${currentEdition}`,
    currentRank: `Posizione ${currentEdition}`,
    changeNote: "Differenza in punti ITSS tra le due edizioni Eduscopio. Gli esiti INVALSI sono gli stessi. Il trattino indica che manca un punteggio precedente.",
    level: "Livello",
    actions: "Azioni",
    compareTitle: "Confronta comune",
    csvDownloaded: "CSV scaricato",
    csvText: "Contiene i comuni filtrati e la dimensione selezionata.",
    csvHeaders: "Rank finale,Comune,Provincia,Regione",
    csvDelta: "Scostamento",
    csvLevel: "Livello",
    csvStrength: "Punto di forza",
  },
  en: {
    title: "National rankings",
    intro:
      "Ranking of municipalities covered by the index. You can sort by final score or by each individual dimension.",
    export: "Export CSV",
    compareShort: "Compare",
    matches: "municipalities",
    rank: "Rank",
    area: "Geographic area",
    metric: "Indicator",
    search: "Filter by municipality, province or region",
    noRows: "No municipality matches the filters.",
    municipality: "Municipality",
    province: "Prov.",
    region: "Region",
    delta: "Change",
    editions: "Compare editions",
    yearChange: `Change since ${previousEdition}`,
    yearChangePoints: "Change (points)",
    editionScores: `Index ${previousEdition} → ${currentEdition}`,
    priorScore: `Index ${previousEdition}`,
    currentScore: `Index ${currentEdition}`,
    currentRank: `${currentEdition} rank`,
    changeNote: "Difference in ITSS points between the two Eduscopio editions. National test results are held constant. A dash indicates a missing previous score.",
    level: "Level",
    actions: "Actions",
    compareTitle: "Compare municipality",
    csvDownloaded: "CSV downloaded",
    csvText: "Includes the filtered municipalities and the selected dimension.",
    csvHeaders: "Final rank,Municipality,Province,Region",
    csvDelta: "Change",
    csvLevel: "Level",
    csvStrength: "Strongest point",
  },
} as const;

function metricValue(city: CityData, metric: MetricKey): number {
  return city[metric];
}

function metricDelta(city: CityData, metric: MetricKey): string {
  const value = metric === "totalScore" ? city.totalScore - 100 : city.deltas[metric];
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}`;
}

export default function RankingsView({ language, openComparison, openExplorerCity, citiesData }: RankingsViewProps) {
  const copy = RANKINGS_COPY[language];
  const metrics = metricsFor(language);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedZone, setSelectedZone] = useState<"ALL" | "NORD" | "CENTRO" | "SUD">("ALL");
  const [activeMetric, setActiveMetric] = useState<RankingMetric>("totalScore");
  const showingChange = activeMetric === "indexChange";
  const [sortField, setSortField] = useState<SortField>("totalScore");
  const [sortAscending, setSortAscending] = useState(false);
  const [showToast, setShowToast] = useState(false);

  const getZone = (region: string): "NORD" | "CENTRO" | "SUD" => {
    const r = region.toLowerCase();
    const north = ["lombardia", "trentino", "veneto", "friuli", "piemonte", "liguria", "valle", "emilia"];
    const center = ["toscana", "lazio", "umbria", "marche", "abruzzo"];
    if (north.some((n) => r.includes(n))) return "NORD";
    if (center.some((c) => r.includes(c))) return "CENTRO";
    return "SUD";
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortAscending(!sortAscending);
    else {
      setSortField(field);
      setSortAscending(false);
    }
  };

  const chooseMetric = (metric: RankingMetric) => {
    setActiveMetric(metric);
    setSortField(metric);
    setSortAscending(false);
  };

  const processedData = useMemo(() => {
    return citiesData
      .filter((city) => {
        const query = searchTerm.toLowerCase().trim();
        const matchSearch =
          !query ||
          city.name.toLowerCase().includes(query) ||
          city.provinceCode.toLowerCase().includes(query) ||
          city.province.toLowerCase().includes(query) ||
          city.region.toLowerCase().includes(query);
        const matchZone = selectedZone === "ALL" || getZone(city.region) === selectedZone;
        return matchSearch && matchZone;
      })
      .sort((a, b) => {
        let comparison = 0;
        if (sortField === "name") comparison = a.name.localeCompare(b.name);
        else if (sortField === "region") comparison = a.region.localeCompare(b.region);
        else if (sortField === "indexChange") {
          if (!a.indexChange || !b.indexChange) return Number(!a.indexChange) - Number(!b.indexChange);
          comparison = a.indexChange.points - b.indexChange.points;
        }
        else comparison = metricValue(a, sortField) - metricValue(b, sortField);
        return sortAscending ? comparison : -comparison;
      });
  }, [citiesData, searchTerm, selectedZone, sortAscending, sortField]);

  const triggerCsvDownload = () => {
    const metricLabel = metrics.find((metric) => metric.id === activeMetric)?.label || copy.title;
    const metricHeaders = showingChange
      ? `${copy.yearChangePoints},${copy.priorScore},${copy.currentScore}`
      : `${metricLabel},${copy.csvDelta}`;
    const headers = `${copy.csvHeaders},${metricHeaders},${copy.csvLevel},${copy.csvStrength}\n`;
    const rows = processedData.map((city) => {
      const values = activeMetric === "indexChange"
        ? `${city.indexChange?.points.toFixed(2) ?? ""},${city.indexChange?.previousScore.toFixed(2) ?? ""},${city.totalScore.toFixed(2)}`
        : `${metricValue(city, activeMetric).toFixed(2)},${metricDelta(city, activeMetric)}`;
      return `${city.rank},"${city.name}","${city.provinceCode}","${city.region}",${values},"${statusLabel(city.status, language)}","${strongestMetricLabel(city, language)}"`;
    }).join("\n");

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + encodeURIComponent(headers + rows);
    const link = document.createElement("a");
    link.setAttribute("href", csvContent);
    link.setAttribute("download", `classifica_itss_${activeMetric}_${selectedZone.toLowerCase()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setShowToast(true);
  };


  const currentMetric = metrics.find((metric) => metric.id === activeMetric) || metrics[0];
  const sortStatus = (field: SortField) => sortField === field ? (sortAscending ? "ascending" : "descending") : undefined;
  const sortLabel = (label: string, field: SortField) => (
    <button className="atlas-text-button" type="button" onClick={() => handleSort(field)}>
      {label}<span aria-hidden="true">{sortField === field ? (sortAscending ? " ↑" : " ↓") : " ↕"}</span>
    </button>
  );

  return (
    <div className="atlas-inner-view">
      <div className="atlas-intro">
        <h1 id="atlas-ranking-title">{copy.title}</h1>
        <p>{copy.intro}</p>
      </div>
      <div className="atlas-rank-tools">
        <div className="atlas-field">
          <label htmlFor="atlas-ranking-search">{copy.search}</label>
          <input id="atlas-ranking-search" type="search" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
        </div>
        <div className="atlas-field">
          <label htmlFor="atlas-ranking-zone">{copy.area}</label>
          <select id="atlas-ranking-zone" value={selectedZone} onChange={(event) => setSelectedZone(event.target.value as typeof selectedZone)}>
            {(["ALL", "NORD", "CENTRO", "SUD"] as const).map((zone) => <option key={zone} value={zone}>{ZONE_COPY[language][zone]}</option>)}
          </select>
        </div>
        <div className="atlas-field">
          <label htmlFor="atlas-ranking-metric">{copy.metric}</label>
          <select id="atlas-ranking-metric" value={activeMetric} onChange={(event) => chooseMetric(event.target.value as RankingMetric)}>
            {metrics.map((metric) => <option key={metric.id} value={metric.id}>{metric.label}</option>)}
            <optgroup label={copy.editions}><option value="indexChange">{copy.yearChange}</option></optgroup>
          </select>
        </div>
        <button type="button" className="atlas-action" onClick={triggerCsvDownload}>{copy.export}</button>
      </div>
      <p className="atlas-rank-count atlas-muted" role="status">{processedData.length ? formatNumber(processedData.length, language) + " " + copy.matches : copy.noRows}</p>
      {showingChange && <p className="atlas-rank-change-note atlas-muted">{copy.changeNote}</p>}
      {showToast && <p className="atlas-download-status" role="status"><strong>{copy.csvDownloaded}</strong> · {copy.csvText}</p>}
      <div className="atlas-table-region" tabIndex={0} role="region" aria-labelledby="atlas-ranking-title">
        <table className="atlas-school-table atlas-rank-table">
          <thead><tr>
            <th scope="col">{showingChange ? copy.currentRank : copy.rank}</th>
            <th scope="col" aria-sort={sortStatus("name")}>{sortLabel(copy.municipality, "name")}</th>
            <th scope="col">{copy.province}</th>
            <th scope="col" aria-sort={sortStatus("region")}>{sortLabel(copy.region, "region")}</th>
            <th scope="col" aria-sort={sortStatus(activeMetric)}>{sortLabel(showingChange ? copy.yearChangePoints : currentMetric.shortLabel, activeMetric)}</th>
            <th scope="col">{showingChange ? copy.editionScores : copy.delta}</th>
            <th scope="col">{copy.level}</th>
            <th scope="col">{copy.actions}</th>
          </tr></thead>
          <tbody>
            {processedData.map((city, index) => (
              <tr key={city.id}>
                <td>{showingChange || activeMetric === "totalScore" ? city.rank : index + 1}</td>
                <th scope="row"><button type="button" className="atlas-text-button atlas-rank-name" onClick={() => openExplorerCity(city.id)}>{city.name}</button></th>
                <td>{city.provinceCode}</td>
                <td>{city.region}</td>
                {activeMetric === "indexChange" ? (
                  <>
                    <td>{city.indexChange ? formatIndexChange(city.indexChange.points, language) : "—"}</td>
                    <td>{city.indexChange ? formatDecimal(city.indexChange.previousScore, language, 2) : "—"} → {formatDecimal(city.totalScore, language, 2)}</td>
                  </>
                ) : (
                  <>
                    <td><strong>{formatDecimal(metricValue(city, activeMetric), language, 2)}</strong></td>
                    <td>{formatDecimal(Number(metricDelta(city, activeMetric)), language, 2, true)}</td>
                  </>
                )}
                <td>{statusLabel(city.status, language)}</td>
                <td>
                  <button type="button" className="atlas-text-button" aria-label={copy.compareTitle + ": " + city.name} onClick={() => openComparison(city.id)}>{copy.compareShort}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

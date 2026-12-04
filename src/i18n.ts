import { METRICS } from "./data";
import { CityData, Language, MetricKey } from "./types";

export const localeFor = (language: Language) => (language === "it" ? "it-IT" : "en-US");

export const UI_COPY = {
  en: {
    brandTitle: "Territorial Index",
    brandSubtitle: "Upper Secondary Schools",
    atlasTitle: "Territorial upper secondary school index",
    atlasIntro: "A municipal view of upper secondary outcomes: national tests, university performance and employment entry where data is available.",
    loadingTitle: "Loading the index",
    loadingText: "Reading municipal data, coordinates and school tracks covered by the sources.",
    nav: {
      explorer: "Atlas",
      rankings: "Rankings",
      comparison: "Compare",
      methodology: "Method",
    },
    skipContent: "Skip to content",
    navigation: "Atlas views",
    languageLabel: "Language",
    dataUnavailable: "The municipal index could not be loaded.",
    retry: "Try again",
    staticRecords: "Browse the municipal data pages",
  },
  it: {
    brandTitle: "Indice Territoriale",
    brandSubtitle: "Scuole Superiori",
    atlasTitle: "Indice territoriale scuole superiori",
    atlasIntro: "Una lettura comunale degli esiti delle scuole superiori: prove nazionali, università e ingresso nel lavoro dove il dato è disponibile.",
    loadingTitle: "Caricamento dell'indice",
    loadingText: "Lettura dei dati comunali, delle coordinate e degli indirizzi scolastici coperti.",
    nav: {
      explorer: "Atlante",
      rankings: "Classifica",
      comparison: "Confronta",
      methodology: "Metodo",
    },
    skipContent: "Salta al contenuto",
    navigation: "Sezioni dell’atlante",
    languageLabel: "Lingua",
    dataUnavailable: "Impossibile caricare l’indice comunale.",
    retry: "Riprova",
    staticRecords: "Consulta le schede comunali",
  },
} as const;

export const METRIC_COPY: Record<
  MetricKey,
  Record<Language, { label: string; shortLabel: string; description: string }>
> = {
  totalScore: {
    en: {
      label: "Overall index",
      shortLabel: "Overall",
      description:
        "Weighted summary of the five dimensions: learning outcomes, university performance, employment entry, university enrolment and university persistence.",
    },
    it: {
      label: "Indice complessivo",
      shortLabel: "Totale",
      description:
        "Sintesi pesata delle cinque dimensioni: apprendimenti, rendimento universitario, ingresso nel lavoro, immatricolazioni e tenuta del percorso.",
    },
  },
  invalsi: {
    en: {
      label: "Learning outcomes",
      shortLabel: "National tests",
      description:
        "Share of upper-secondary students reaching the expected targets in the national Italian and mathematics tests.",
    },
    it: {
      label: "Apprendimenti",
      shortLabel: "Prove nazionali",
      description:
        "Percentuale di studenti delle superiori che raggiunge i traguardi attesi nelle prove nazionali di italiano e matematica.",
    },
  },
  uniResults: {
    en: {
      label: "University performance",
      shortLabel: "University",
      description:
        "Eduscopio university score: combines exams completed and grades obtained by former students who enrolled at university.",
    },
    it: {
      label: "Rendimento all'università",
      shortLabel: "Università",
      description:
        "Indice Eduscopio università: combina esami sostenuti e voti ottenuti dagli ex studenti che si sono iscritti all'università.",
    },
  },
  workOutcomes: {
    en: {
      label: "Employment entry",
      shortLabel: "Work",
      description:
        "Eduscopio employment data for technical and vocational tracks: first labour-market outcomes, weighted by the share of graduates covered.",
    },
    it: {
      label: "Ingresso nel lavoro",
      shortLabel: "Lavoro",
      description:
        "Dato Eduscopio lavoro per tecnici e professionali: misura i primi risultati occupazionali dei diplomati, pesati per quanti diplomati sono coperti.",
    },
  },
  uniAccess: {
    en: {
      label: "University enrolment",
      shortLabel: "Enrolment",
      description: "Share of graduates who enrol at university after the final exam.",
    },
    it: {
      label: "Passaggio all'università",
      shortLabel: "Immatricolati",
      description: "Quota di diplomati che dopo la maturità si immatricola all'università.",
    },
  },
  continuity: {
    en: {
      label: "University persistence",
      shortLabel: "Persistence",
      description:
        "Share of enrolled students who continue their university path after starting, without dropping out immediately.",
    },
    it: {
      label: "Tenuta universitaria",
      shortLabel: "Tenuta",
      description:
        "Quota di immatricolati che prosegue il percorso universitario dopo l'avvio, senza abbandonare subito.",
    },
  },
};

export const STATUS_COPY: Record<Language, Record<CityData["status"], string>> = {
  en: {
    "MOLTO FORTE": "Very strong",
    FORTE: "Strong",
    STABILE: "Stable",
    FRAGILE: "Fragile",
    "MOLTO FRAGILE": "Very fragile",
  },
  it: {
    "MOLTO FORTE": "Molto forte",
    FORTE: "Forte",
    STABILE: "Stabile",
    FRAGILE: "Fragile",
    "MOLTO FRAGILE": "Molto fragile",
  },
};

export const ZONE_COPY = {
  en: { ALL: "All", NORD: "North", CENTRO: "Centre", SUD: "South and islands" },
  it: { ALL: "Tutti", NORD: "Nord", CENTRO: "Centro", SUD: "Sud e isole" },
} as const;

export function metricCopy(metric: MetricKey, language: Language) {
  return METRIC_COPY[metric][language];
}

export function metricsFor(language: Language) {
  return METRICS.map((metric) => ({
    ...metric,
    ...metricCopy(metric.id, language),
  }));
}

export function metricDefinition(metric: MetricKey, language: Language) {
  return metricsFor(language).find((item) => item.id === metric) || metricsFor(language)[0];
}

export function statusLabel(status: CityData["status"] | string, language: Language) {
  return STATUS_COPY[language][status as CityData["status"]] || status;
}

export function formatNumber(value: number, language: Language) {
  return value.toLocaleString(localeFor(language));
}

export function formatDecimal(value: number, language: Language, digits: number, signed = false) {
  return value.toLocaleString(localeFor(language), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay: signed ? "always" : "auto",
  });
}

export function formatIndexChange(points: number, language: Language) {
  return formatDecimal(points, language, 2, points !== 0);
}

export function metricScore(city: CityData, metric: MetricKey): number {
  return city[metric];
}

export function metricDelta(city: CityData, metric: MetricKey): number {
  if (metric === "totalScore") return city.totalScore - 100;
  return city.deltas[metric];
}

export function actualValue(city: CityData, metric: MetricKey, language: Language): string {
  if (language === "it") {
    if (metric === "totalScore") return `${formatDecimal(city.totalScore, language, 2)} punti finali`;
    if (metric === "invalsi") return `${formatDecimal(city.details.docentePct, language, 1)}% studenti ai traguardi`;
    if (metric === "uniResults") return `FGA università ${formatDecimal(city.details.uniScore, language, 2)}`;
    if (metric === "workOutcomes") {
      return city.details.lavoroScore === null ? "dato lavoro non disponibile" : `FGA lavoro ${formatDecimal(city.details.lavoroScore, language, 2)}`;
    }
    if (metric === "uniAccess") return `${formatDecimal(city.details.immatricolazionePct, language, 1)}% immatricolati`;
    return `${formatDecimal(city.details.continuitaPct, language, 1)}% continuità`;
  }

  if (metric === "totalScore") return `${formatDecimal(city.totalScore, language, 2)} final points`;
  if (metric === "invalsi") return `${formatDecimal(city.details.docentePct, language, 1)}% at expected level`;
  if (metric === "uniResults") return `University FGA ${formatDecimal(city.details.uniScore, language, 2)}`;
  if (metric === "workOutcomes") {
    return city.details.lavoroScore === null ? "employment data unavailable" : `Employment FGA ${formatDecimal(city.details.lavoroScore, language, 2)}`;
  }
  if (metric === "uniAccess") return `${formatDecimal(city.details.immatricolazionePct, language, 1)}% enrolled`;
  return `${formatDecimal(city.details.continuitaPct, language, 1)}% persistence`;
}

export function strongestMetricLabel(city: CityData, language: Language) {
  const strongest = (["invalsi", "uniResults", "workOutcomes", "uniAccess", "continuity"] as MetricKey[])
    .map((metric) => ({ metric, value: metricDelta(city, metric) }))
    .sort((a, b) => b.value - a.value)[0];

  return metricCopy(strongest.metric, language).label.toLowerCase();
}

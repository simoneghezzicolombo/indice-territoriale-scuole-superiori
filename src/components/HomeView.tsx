import { SCORE_LEVELS } from "../data";
import { formatDecimal, formatNumber, metricsFor, statusLabel } from "../i18n";
import { CityData, Language, ViewType } from "../types";

interface HomeViewProps {
  setView: (view: ViewType) => void;
  citiesData: CityData[];
  language: Language;
}

const HOME_COPY = {
  it: {
    stats: [
      ["Comuni inclusi", "Comuni per cui l'indice finale ha dati sufficienti."],
      ["Regioni coperte", "La copertura segue i comuni presenti nel dataset."],
      ["Punto neutro", "Sopra o sotto 100 indica lo scostamento dell'indice."],
      ["Diplomati pesati", "Usati per aggregare scuole e indirizzi a livello comunale."],
    ],
    compositionTitle: "Com'è composto l'indice",
    compositionText:
      "I cinque indicatori vengono pesati per indirizzo e per numero di diplomati. I valori visibili nella pagina mostrano sia i punti indice sia i dati reali da cui partono.",
    methodDetail: "Dettaglio metodo",
    scoreTitle: "Come leggere il punteggio",
    includeTitle: "Cosa include e cosa no",
    info: [
      ["Comune, non scuola", "L'unità della classifica è il comune. Le scuole sono mostrate nella scheda di dettaglio per capire da dove arriva il dato."],
      ["Solo comuni coperti", "Entrano i comuni per cui è possibile calcolare l'indice finale con i dati disponibili nello snapshot."],
      ["Lavoro dove ha senso", "L'ingresso nel lavoro riguarda soprattutto tecnici e professionali ed è corretto per copertura, per non trasformare la presenza di questi indirizzi in una penalità automatica."],
    ],
  },
  en: {
    stats: [
      ["Municipalities", "Municipalities with enough data to calculate the final index."],
      ["Regions covered", "Coverage follows the municipalities available in the dataset."],
      ["Neutral point", "Values above or below 100 show how far the index moves from neutral."],
      ["Weighted graduates", "Used to aggregate schools and tracks at municipal level."],
    ],
    compositionTitle: "How the index is built",
    compositionText:
      "The five indicators are weighted by school track and number of graduates. The page shows both index points and the real values behind them.",
    methodDetail: "Method details",
    scoreTitle: "How to read the score",
    includeTitle: "What is included",
    info: [
      ["Municipality, not school", "The ranking unit is the municipality. Schools are shown in the detail card to explain where the score comes from."],
      ["Covered municipalities only", "The ranking includes municipalities where the final index can be calculated with the available data."],
      ["Employment where relevant", "Employment entry mainly applies to technical and vocational tracks and is adjusted by coverage, so their presence is not an automatic penalty."],
    ],
  },
} as const;

export default function HomeView({ setView, citiesData, language }: HomeViewProps) {
  const copy = HOME_COPY[language];
  const metrics = metricsFor(language);
  const regions = new Set(citiesData.map((city) => city.region)).size;
  const diplomati = citiesData.reduce((sum, city) => sum + city.details.diplomati, 0);
  const statValues = [citiesData.length, regions, 100, diplomati];


  return (
    <section className="atlas-section atlas-overview" aria-labelledby="atlas-overview-title">
      <div className="atlas-section-heading">
        <h2 id="atlas-overview-title">{copy.compositionTitle}</h2>
        <p>{copy.compositionText}</p>
      </div>
      <dl className="atlas-coverage">
        {copy.stats.map(([label, explanation], index) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{formatNumber(statValues[index], language)}</dd>
            <dd>{explanation}</dd>
          </div>
        ))}
      </dl>
      <div className="atlas-overview-columns">
        <section>
          <h3>{language === "it" ? "Primi cinque comuni" : "Top five municipalities"}</h3>
          <ol className="atlas-top-five">
            {citiesData.slice(0, 5).map((city) => (
              <li key={city.id}>
                <span>{city.rank}.</span>
                <span>{city.name}</span>
                <span className="atlas-progress" aria-hidden="true"><span style={{ width: Math.min(100, Math.max(16, ((city.totalScore - 90) * 5.2 / 155) * 100)) + "%" }} /></span>
                <strong>{formatDecimal(city.totalScore, language, 1)}</strong>
              </li>
            ))}
          </ol>
          <button type="button" className="atlas-text-button" onClick={() => setView("rankings")}>{language === "it" ? "Apri la classifica" : "Open rankings"}</button>
        </section>
        <section>
          <h3>{copy.scoreTitle}</h3>
          <dl className="atlas-score-levels">
            {SCORE_LEVELS.map((level) => <div key={level.label}><dt>{statusLabel(level.label, language)}</dt><dd>{level.range}</dd></div>)}
          </dl>
        </section>
      </div>
      <details className="atlas-method-summary">
        <summary>{copy.includeTitle}</summary>
        <ul className="atlas-method-items">
          {copy.info.map(([title, explanation]) => <li key={title}><strong>{title}</strong><p>{explanation}</p></li>)}
        </ul>
        <ul className="atlas-method-items">
          {metrics.filter((metric) => metric.id !== "totalScore").map((metric) => (
            <li key={metric.id}><strong>{metric.label} · {metric.weight}</strong><p>{metric.description}</p></li>
          ))}
        </ul>
      </details>
      <button type="button" className="atlas-text-button" onClick={() => setView("methodology")}>{copy.methodDetail}</button>
    </section>
  );
}

import { metricsFor } from "../i18n";
import { Language } from "../types";
import snapshot from "../../config/analysis_config.json";

const priorEdition = snapshot.previous_eduscopio_edition;
const currentEdition = snapshot.eduscopio_edition;

interface MethodologyViewProps {
  language: Language;
}

const METHOD_COPY = {
  it: {
    title: "Metodo e limiti",
    intro:
      "L'indice è una ricostruzione sperimentale e riproducibile a livello comunale. Non è una graduatoria ufficiale delle scuole e non misura il valore aggiunto dei singoli istituti.",
    formulaTitle: "Formula dell'indice",
    formulaText:
      "Il valore finale parte da 100. Ogni indicatore aggiunge o sottrae punti in base allo scostamento del comune rispetto alla lettura nazionale usata nel modello, con pesi diversi per dimensione e con aggregazione per indirizzo e diplomati.",
    formula: `Indice finale =
100
+ 35% apprendimenti nelle prove nazionali
+ 35% rendimento all'università
+ 10% ingresso nel lavoro, corretto per copertura
+ 10% passaggio all'università
+ 10% tenuta universitaria`,
    dimensions: "Le cinque dimensioni",
    yearChange: "Variazione tra edizioni",
    yearChangeText: `La variazione è il punteggio ITSS con Eduscopio ${currentEdition} meno quello con Eduscopio ${priorEdition}. I dati INVALSI e i pesi restano fissi. Le medie nazionali per indirizzo, le coorti e la copertura possono cambiare tra le edizioni. La differenza aiuta a leggere il confronto e ha peso zero nell'indice.`,
    includedTitle: "Quali scuole sono incluse",
    includedText:
      "Sono incluse le scuole secondarie di II grado presenti nei dati usati per lo snapshot: licei, tecnici e professionali. Ogni scuola entra per indirizzo e per numero di diplomati, poi viene aggregata nel comune in cui si trova.",
    includedText2:
      "I comuni senza copertura sufficiente per calcolare l'indice finale non sono mostrati nella classifica. Questo evita di confrontare territori dove mancano pezzi essenziali del dato.",
    sources: "Fonti",
    sourcesItems: [
      ["Docente.it / INVALSI", "percentuali aggregate sulle prove nazionali per comune."],
      ["Eduscopio", "FGA universitario, immatricolazioni, tenuta del percorso e ingresso nel lavoro."],
      ["Openpolis", "coordinate e confini comunali usati per geolocalizzare i punti."],
    ],
    read100: "Come leggere 100",
    readItems: [
      ["Sopra 100", "profilo complessivo più forte del punto neutro dell'indice."],
      ["Sotto 100", "profilo più fragile su una o più dimensioni."],
      ["Valori reali", "percentuali e FGA restano visibili nelle schede per evitare letture astratte."],
    ],
    policyUses: "Usi possibili per le politiche pubbliche",
    policyUsesItems: [
      ["Indice esplorativo", "ITSS è pensato come indice territoriale, non come classifica delle singole scuole."],
      ["Domande territoriali", "Può aiutare a discutere ruolo dell'istruzione superiore, accesso alle opportunità educative, transizioni post-diploma e disuguaglianze locali."],
      ["Punto di partenza", "Va usato per orientare il dibattito e gli approfondimenti locali, non come valutazione definitiva della qualità scolastica."],
    ],
    limits: "Limiti principali",
    limitsText:
      "L'indice dipende dalla copertura delle fonti pubbliche e dai criteri di aggregazione per indirizzo. Non incorpora informazioni su contesto socio-economico, dotazioni scolastiche, soddisfazione degli studenti o qualità percepita dalle famiglie.",
  },
  en: {
    title: "Method and limits",
    intro:
      "The index is an experimental and reproducible municipal reconstruction. It is not an official school ranking and does not measure the added value of individual schools.",
    formulaTitle: "Index formula",
    formulaText:
      "The final value starts from 100. Each indicator adds or subtracts points according to the municipality's distance from the national reading used in the model, with different weights by dimension and aggregation by track and graduates.",
    formula: `Final index =
100
+ 35% learning outcomes in national tests
+ 35% university performance
+ 10% employment entry, adjusted by coverage
+ 10% university enrolment
+ 10% university persistence`,
    dimensions: "The five dimensions",
    yearChange: "Change between editions",
    yearChangeText: `The change is the ITSS score using Eduscopio ${currentEdition} minus the score using Eduscopio ${priorEdition}. National test results and weights are held constant. National averages by school track, cohorts and coverage may change between editions. The difference is shown for comparison and carries zero weight in the index.`,
    includedTitle: "Which schools are included",
    includedText:
      "The index includes upper-secondary schools found in the source data: licei, technical schools and vocational schools. Each school enters by track and number of graduates, then is aggregated into its municipality.",
    includedText2:
      "Municipalities without enough coverage to calculate the final index are not shown in the ranking. This avoids comparing territories where essential data is missing.",
    sources: "Sources",
    sourcesItems: [
      ["Docente.it / INVALSI", "municipal aggregate percentages for the national tests."],
      ["Eduscopio", "university FGA, enrolments, persistence and employment entry."],
      ["Openpolis", "municipal coordinates and boundaries used to geolocate points."],
    ],
    read100: "How to read 100",
    readItems: [
      ["Above 100", "overall profile stronger than the index neutral point."],
      ["Below 100", "weaker profile on one or more dimensions."],
      ["Real values", "percentages and FGA remain visible in the cards to avoid abstract readings."],
    ],
    policyUses: "Possible policy uses",
    policyUsesItems: [
      ["Exploratory index", "ITSS is designed as a territorial index, not as a ranking of individual schools."],
      ["Territorial questions", "It can support discussion on the role of upper-secondary education, access to educational opportunities, post-diploma transitions and local inequalities."],
      ["Starting point", "It should be used to orient public discussion and local follow-up, not as a definitive evaluation of school quality."],
    ],
    limits: "Main limits",
    limitsText:
      "The index depends on the coverage of public sources and the aggregation criteria by track. It does not include socio-economic context, school resources, student satisfaction or families' perceived quality.",
  },
} as const;

export default function MethodologyView({ language }: MethodologyViewProps) {
  const copy = METHOD_COPY[language];
  const metrics = metricsFor(language);


  return (
    <div className="atlas-inner-view">
      <div className="atlas-intro">
        <h1>{copy.title}</h1>
        <p>{copy.intro}</p>
      </div>
      <div className="atlas-method-columns">
        <div>
          <section>
            <h2>{copy.formulaTitle}</h2>
            <p>{copy.formulaText}</p>
            <pre>{copy.formula}</pre>
          </section>
          <section>
            <h2>{copy.dimensions}</h2>
            <dl className="atlas-method-dimensions">
              {metrics.filter((metric) => metric.id !== "totalScore").map((metric) => (
                <div key={metric.id}>
                  <dt><strong>{metric.label}</strong> · {metric.weight}</dt>
                  <dd>{metric.description}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <h2>{copy.includedTitle}</h2>
            <p>{copy.includedText}</p>
            <p>{copy.includedText2}</p>
          </section>
          <section>
            <h2>{copy.yearChange}</h2>
            <p>{copy.yearChangeText}</p>
          </section>
        </div>
        <aside>
          <Note title={copy.sources} items={copy.sourcesItems} />
          <Note title={copy.read100} items={copy.readItems} />
          <Note title={copy.policyUses} items={copy.policyUsesItems} />
          <section><h2>{copy.limits}</h2><p>{copy.limitsText}</p></section>
        </aside>
      </div>
    </div>
  );
}

function Note({ title, items }: { title: string; items: readonly (readonly [string, string])[] }) {
  return (
    <section>
      <h2>{title}</h2>
      <dl>
        {items.map(([label, explanation]) => <div key={label}><dt>{label}</dt><dd>{explanation}</dd></div>)}
      </dl>
    </section>
  );
}

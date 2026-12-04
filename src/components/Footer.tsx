import { assetPath } from "../data";
import { Language } from "../types";
import snapshot from "../../config/analysis_config.json";

export default function Footer({ language }: { language: Language }) {
  const english = language === "en";
  const prefix = english ? "en/" : "";
  const date = new Intl.DateTimeFormat(english ? "en-GB" : "it-IT", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(snapshot.analysis_date));

  return (
    <footer className="atlas-footer">
      <div className="atlas-shell atlas-footer-inner">
        <div>
          <p><strong>{english ? "Data project by Simone Ghezzi Colombo" : "Progetto dati di Simone Ghezzi Colombo"}</strong></p>
          <p>{english ? "The index compares municipalities covered by the available data. It is not an official website and does not replace rankings of individual schools." : "L’indice confronta i comuni coperti dai dati disponibili. Non è un sito ufficiale e non sostituisce le classifiche delle singole scuole."}</p>
          <p className="atlas-muted">{english ? "Updated" : "Aggiornato il"} {date} · Eduscopio {snapshot.eduscopio_edition}</p>
        </div>
        <nav aria-label={english ? "Sources and resources" : "Fonti e risorse"}>
          <a href={assetPath(prefix + "comuni/")}>{english ? "Municipal data pages (HTML)" : "Schede comunali (HTML)"}</a>
          <a href={assetPath(prefix + "metodo/")}>{english ? "Definitions and methods" : "Definizioni e metodo"}</a>
          <a href="https://github.com/simoneghezzicolombo/indice-territoriale-scuole-superiori">{english ? "Repository and data" : "Repository e dati"}</a>
          <a href="https://simoneghezzicolombo.github.io/">Portfolio</a>
        </nav>
        <nav aria-label={english ? "Original data sources" : "Fonti dei dati"}>
          <a href="https://www.docente.it/">{english ? "Docente.it / national tests" : "Docente.it / prove nazionali"}</a>
          <a href="https://eduscopio.it/">Eduscopio</a>
          <a href="https://www.invalsi.it/">INVALSI</a>
          <a href="https://github.com/openpolis/geojson-italy">Openpolis GeoJSON</a>
        </nav>
      </div>
    </footer>
  );
}

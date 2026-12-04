# Indice Territoriale Scuole Superiori

Analisi riproducibile dei comuni italiani con dati di scuola secondaria di II grado, incrociando:

- risultati aggregati Docente.it per comune;
- esiti Eduscopio per indirizzo;
- immatricolazione universitaria e continuita universitaria benchmarkate sullo Stato;
- esiti lavoro Eduscopio, pesati per la quota di diplomati coperti.

Dati aggiornati il 4 dicembre 2026. Gli esiti post-diploma provengono da [Eduscopio 2026](https://www.eduscopio.it/news/edu26news). I dati INVALSI comunali provengono dall'estrazione Docente.it del 14 maggio 2026.

L'indice misura il territorio comunale come ecosistema di scuole superiori. Non e una classifica delle singole scuole.

## Risultato principale

Indice finale usato:

```text
100
+ 35% Docente vs Italia
+ 35% Eduscopio universita vs benchmark nazionale dello stesso indirizzo
+ 10% Esiti lavoro, pesati per quota diplomati coperti
+ 10% Immatricolazione universitaria vs Stato dello stesso indirizzo
+ 10% Continuita universitaria vs Stato dello stesso indirizzo
```

[Schede, mappa e classifica dei 475 comuni coperti](https://simoneghezzicolombo.github.io/indice-territoriale-scuole-superiori/).

## Quick Start

```powershell
python -m venv .venv
. .venv/Scripts/Activate.ps1
pip install -r requirements.txt
python scripts/validate_outputs.py --strict
```

Per rigenerare i dati statici del sito:

```powershell
python scripts/build_site_data.py --strict
npm run build
```

Per rigenerare tutto da web:

```powershell
python scripts/run_pipeline.py --strict-validate
```

Se hai gia i CSV Docente e vuoi solo rigenerare Eduscopio/indici:

```powershell
python scripts/run_pipeline.py --skip-docente --strict-validate
```

Le cache locali vengono create in `output/cache_*` e sono escluse da Git.

## Web App

La web app usa **React, TypeScript, CSS e Leaflet**. Il build di produzione scrive direttamente nella cartella `site/`, pubblicata da GitHub Pages.

```powershell
npm install
npm run dev
npm run build
```

Il server locale di sviluppo usa:

```text
http://localhost:3000/
```

## Output principali

- `output/docente_eduscopio_indice_lavoro_copertura.csv`: classifica completa con il modello finale.
- `output/classifica_finale_lavoro_copertura_sintesi.csv`: versione ridotta e leggibile.
- `output/subranking_indicatori_comuni.csv`: ranking separati per indicatore.
- `output/docente_eduscopio_indirizzi_6i.csv`: dati per scuola/indirizzo.
- `site/data/indice-comuni.json`: dataset ottimizzato per la web app.
- `site/data/comuni-points.geojson`: punti comunali filtrati ai comuni con indice.
- `site/data/indirizzi-comuni.json`: scuole e indirizzi per la scheda comune.

## Sito

La web app statica vive in `site/`. Il workflow `Publish gh-pages` pubblica quella cartella sul branch `gh-pages`, usato da GitHub Pages.

URL pubblico:

```text
https://simoneghezzicolombo.github.io/indice-territoriale-scuole-superiori/
```

## Documentazione

- `docs/METHODOLOGY.md`: fonti, formula e caveat.
- `docs/DATA_DICTIONARY.md`: colonne principali.
- `docs/REPRODUCIBILITY.md`: comandi e controlli.
- `docs/GITHUB_REPO_SETUP.md`: impostazioni consigliate per pubblicare il repo.
- `docs/WEB_APP_PLAN.md`: piano per mappa, classifica e pagina GitHub Pages.
- `docs/PORTFOLIO_INTEGRATION.md`: card e integrazione con `simoneghezzicolombo.github.io`.
- `DATA_NOTICE.md`: nota su licenze e fonti dei dati.

## GitHub

Description consigliata:

```text
Indice comunale degli esiti delle scuole superiori in Italia, pesato per indirizzo e diplomati.
```

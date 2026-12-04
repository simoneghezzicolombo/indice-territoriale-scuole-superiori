# Methodology

## Scope

L'Indice Territoriale Scuole Superiori ha come unita di analisi il comune. Il progetto confronta comuni italiani con dati completi sulle scuole superiori, non singole scuole. Quando Eduscopio lavora a livello scuola/indirizzo, i risultati vengono aggregati a comune usando i diplomati come peso.

## Fonti

### Docente.it

Da `https://www.docente.it/migliori-scuole/` vengono estratti gli indicatori comunali:

- Italiano, II superiore;
- Matematica, II superiore;
- Italiano, V superiore;
- Matematica, V superiore.

Ogni indicatore viene trasformato in delta rispetto al valore Italia mostrato da Docente.it.

### Eduscopio

Da Eduscopio vengono raccolti, per scuola e indirizzo:

- esiti universita;
- esiti lavoro per tecnici/professionali;
- tasso di immatricolazione universitaria;
- continuita universitaria / non abbandono.

Gli score Eduscopio sono confrontati solo con scuole dello stesso indirizzo. Questo evita di penalizzare comuni con tecnici/professionali rispetto a comuni composti quasi solo da licei.

## Formula Finale

Colonna finale:

`indice_7i_lavoro_pesato_copertura_base100`

Formula:

```text
100
+ 0.35 * docente_delta_italia_punti
+ 0.35 * eduscopio_rel_punti_uni_only
+ 0.10 * esiti_lavoro_delta_pesato_copertura_punti
+ 0.10 * immatricolazione_delta_naz_punti
+ 0.10 * continuita_uni_delta_naz_punti
```

La componente lavoro e:

```text
esiti_lavoro_delta_pesato_copertura_punti =
  eduscopio_rel_punti_lavoro_only * quota_diplomati_con_esiti_lavoro_pct / 100
```

Questa scelta fa contare il lavoro solo per la quota di diplomati comunali per cui l'indicatore e pertinente e disponibile.

## Perche Non Usare un Solo Eduscopio Misto

Una versione precedente usava un Eduscopio gia misto:

- licei: universita;
- tecnici: 50% universita e 50% lavoro;
- professionali: lavoro.

Il modello finale separa universita e lavoro per rendere piu leggibile il contributo degli esiti lavoro e per pesarlo in base alla copertura.

## Benchmark

Tutti gli indicatori Eduscopio sono benchmarkati a livello nazionale per indirizzo, non contro una media comunale generica.

Per esempio:

- scientifico contro scientifico;
- tecnico tecnologico contro tecnico tecnologico;
- professionale servizi contro professionale servizi.

## Caveat

- Docente.it pubblica valori aggregati per comune, non per scuola.
- Gli indicatori Docente II e V superiore non seguono necessariamente la stessa coorte di studenti.
- Gli esiti lavoro non sono disponibili per tutti gli indirizzi, per questo sono pesati per copertura.
- Le cache locali sono escluse dal repo; una riesecuzione futura puo cambiare se le fonti cambiano.
- L'indice pubblicato il 4 dicembre 2026 combina la rilevazione Docente.it del 14 maggio 2026 con [Eduscopio 2026](https://www.eduscopio.it/news/edu26news). I confronti nazionali per indirizzo sono ricalcolati sui dati Eduscopio della stessa edizione.

## Confronto tra edizioni Eduscopio

La variazione è la differenza in punti tra i due punteggi ITSS pubblicati, a parità di pesi e dati INVALSI. È calcolata sui comuni con un punteggio valido in entrambe le edizioni. Possono cambiare le coorti, la composizione degli indirizzi coperti e le medie nazionali per indirizzo. La variazione ha peso zero nell'indice.

Il riferimento per Eduscopio 2025 è conservato in `output/itss_eduscopio_2025_baseline.json`, estratto dal [dataset pubblicato il 14 maggio 2026](https://github.com/simoneghezzicolombo/indice-territoriale-scuole-superiori/blob/04a5b776b7793fbce2336c47f73c273afc818844/public/data/indice-comuni.json).

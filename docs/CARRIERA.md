# Deal Da Car — Design della Carriera

> Gioco gestionale/carriera giocabile via browser.
> Dalla piccola officina di paese al concessionario autorizzato **Valtena Automobili**.

---

## 1. Concept in una riga

Rilevi un'officina polverosa a **San Brunello** (paesino di collina) e, auto dopo auto, cliente dopo cliente, costruisci una reputazione abbastanza solida da farti scegliere dalla **Valtena Automobili** come concessionario ufficiale della provincia.

## 2. La casa automobilistica (inventata): Valtena Automobili

Marchio italiano fondato nel dopoguerra, famoso per auto affidabili e "con carattere". Logo: una V stilizzata dentro un ingranaggio.

| Modello | Segmento | Prezzo indicativo | Ruolo nel gioco |
|---|---|---|---|
| Valtena **Lumo** | City car | € 15.000 | Volume, margini bassi, tanti clienti |
| Valtena **Strada** | Berlina media | € 27.000 | Famiglie e aziende (flotte) |
| Valtena **Orsa** | SUV | € 36.000 | Il modello più richiesto, margini buoni |
| Valtena **Brezza** | Station wagon | € 31.000 | Professionisti, permute frequenti |
| Valtena **e-Lumo** | City car elettrica | € 24.000 | Incentivi statali, colonnine da installare |
| Valtena **Fulmine** | Sportiva | € 68.000 | Prestigio: pochi pezzi assegnati, attira clienti |

Nelle prime fasi arrivano in officina anche auto di marchi generici inventati (es. *Korvan*, *Meridia*, *Stelvo*), usate e spesso malandate.

## 3. Il ciclo di gioco base (core loop)

Il tempo scorre a **giorni** (ogni giorno = un turno, con una giornata lavorativa da 8 ore da riempire).

```
Arriva un cliente con un'auto
  → Diagnosi (rapida e incerta, oppure lenta e precisa)
  → Preventivo (prezzo giusto = cliente contento; troppo alto = rifiuta; troppo basso = perdi soldi)
  → Ordine ricambi (economici/aftermarket vs originali: costo vs qualità)
  → Lavorazione (ore di manodopera, abilità del meccanico, rischio errore)
  → Consegna → incasso + recensione → reputazione
  → Reinvesti (attrezzi, ponti, personale, piazzale…)
```

Man mano il ciclo si arricchisce: compravendita di usato, poi vendita del nuovo, poi gestione di obiettivi imposti dalla casa madre.

## 4. Le fasi della carriera

Ogni fase si sblocca raggiungendo **obiettivi** (soldi, reputazione, lavori completati, requisiti specifici). Il passaggio di fase è un momento "evento" con una piccola storia.

### Fase 1 — "Il Garage del Borgo" (officina di paese)

- **Situazione**: hai rilevato l'officina del vecchio *Gino*, che va in pensione. Hai €5.000, un ponte sollevatore, una cassetta attrezzi e un debito con la banca.
- **Lavori disponibili**: tagliandi, cambio olio, freni, gomme, batterie, marmitte. Clienti: gente del paese, trattori e Ape compresi.
- **Meccaniche introdotte**: diagnosi, preventivo, ricambi, ore di lavoro, reputazione a stelle, rata del prestito.
- **Personaggi**: Gino (tutorial, dà consigli), il fornitore di ricambi *Ricambi Martelli*, la signora Pina (cliente fissa, porta sempre la stessa Panda… pardon, *Korvan Pupa*).
- **Obiettivo per avanzare**: 30 lavori completati, reputazione ★★★, €20.000 in cassa, prestito estinto.

### Fase 2 — "Autofficina [Tuo Nome]" (officina strutturata)

- **Situazione**: ingrandisci il capannone. 2–3 ponti, primo dipendente.
- **Novità**:
  - **Personale**: assumi meccanici con abilità (meccanica, elettronica, carrozzeria), stipendio, morale, esperienza che cresce.
  - **Diagnosi elettronica** (attrezzo da acquistare) per guasti moderni.
  - **Carrozzeria base**: ammaccature, verniciatura.
  - **Contratti flotta**: il Comune, la ditta di trasporti locale, il taxi del paese → entrate fisse ma scadenze strette.
- **Obiettivo**: 2 dipendenti, reputazione ★★★½, 1 contratto flotta attivo, €50.000.

### Fase 3 — "Il piazzale dell'usato"

- **Situazione**: compri il terreno accanto e apri un piccolo autosalone di usato.
- **Novità**:
  - **Acquisto auto**: da privati, aste, permute. Ogni auto ha uno stato nascosto (km reali, motore, carrozzeria, storico incidenti) → rischio "bidone".
  - **Ricondizionamento**: ripari in officina e alzi il valore (sinergia officina ↔ vendita).
  - **Trattativa**: mini-gioco di vendita con clienti di tipo diverso (pignolo, frettoloso, contrattatore, indeciso).
  - **Pubblicità**: volantini, giornale locale, annunci online.
- **Obiettivo**: 20 auto vendute, margine medio > 10%, nessuna causa legale aperta, €120.000.

### Fase 4 — "Centro Auto Multimarca"

- **Situazione**: sei il riferimento della zona. Sede nuova sulla provinciale.
- **Novità**:
  - **Venditori** (personale con abilità di vendita e provvigioni).
  - **Finanziamenti e garanzie**: guadagni sulle pratiche, ma se il cliente non paga… rischio.
  - **Soddisfazione cliente (CSI)**: oltre alle stelle, un indice 0–100 che la casa madre guarderà.
  - **Concorrenza**: l'autosalone rivale *AutoRampini* fa prezzi aggressivi ed eventi.
- **Evento chiave**: un ispettore Valtena passa "per caso" a vedere come lavori.
- **Obiettivo**: CSI ≥ 80, reputazione ★★★★, struttura con almeno 4 ponti e 1 venditore, €300.000.

### Fase 5 — "Service Partner Valtena" (officina autorizzata)

- **Situazione**: Valtena ti propone un contratto come **officina autorizzata**. Prima di vendere, devi dimostrare di saper assistere.
- **Novità**:
  - **Standard del marchio**: insegna, divise, attrezzi certificati, corsi di formazione per i meccanici (costano soldi e giorni di assenza).
  - **Garanzie e richiami**: lavori pagati dalla casa madre (meno margine, ma volume costante).
  - **Ricambi originali obbligatori** sulle Valtena.
  - **Audit trimestrali**: un ispettore valuta pulizia, tempi, CSI. Bocciato = penali; bocciato due volte = contratto perso.
- **Obiettivo**: 2 audit superati consecutivamente, CSI ≥ 85, €500.000 per l'investimento nello showroom.

### Fase 6 — "Concessionario Autorizzato Valtena"

- **Situazione**: il sogno. Showroom con vetrate, auto nuove, inaugurazione col sindaco.
- **Novità**:
  - **Vendita del nuovo**: ordini a fabbrica, tempi di consegna, configuratore (colore, allestimento, optional).
  - **Stock e assegnazioni**: la casa madre ti assegna le auto (anche quelle che non vuoi…). Auto ferme in piazzale costano interessi.
  - **Target trimestrali**: raggiungili per ottenere **bonus** (spesso il vero margine); mancali e perdi bonus e posizione.
  - **Km zero, auto demo, test drive**, lanci di nuovi modelli (es. arriva la *e-Lumo* e devi installare le colonnine).
  - **Reparti**: Vendita nuovo, Usato, Officina, Carrozzeria, Ricambi — ognuno con il suo bilancio.
- **Obiettivo**: chiudere un anno con tutti e 4 i target trimestrali raggiunti.

### Fase 7 (endgame) — "Gruppo [Tuo Nome]"

- Apri nuove sedi in altre città (ogni sede con un direttore da scegliere).
- Premio **"Concessionario Valtena dell'Anno"** come traguardo finale.
- Modalità infinita: continui a gestire e crescere.

## 5. Sistemi principali

| Sistema | Descrizione |
|---|---|
| **Soldi** | Cassa, entrate/uscite giornaliere, affitto, bollette, stipendi, tasse a fine anno, prestiti bancari. |
| **Reputazione** | Stelle (0–5) dalle recensioni. Sblocca clienti migliori e prezzi più alti. |
| **CSI** | Soddisfazione clienti 0–100, rilevante dalla Fase 4 in poi per Valtena. |
| **Auto** | Ogni auto ha componenti (motore, cambio, freni, sospensioni, elettronica, carrozzeria, interni) con stato in %. I guasti sono legati ai componenti. |
| **Ricambi** | Aftermarket (economici, più rischio di ritorno) vs originali (costosi, affidabili). Tempi di consegna. Magazzino. |
| **Personale** | Abilità, stipendio, morale, stanchezza, crescita con esperienza e corsi. |
| **Strutture** | Ponti, attrezzature, piazzale, showroom: ciascuno sblocca lavori o capacità. |
| **Eventi casuali** | Grandinata (boom carrozzeria), ispezione della Finanza, cliente famoso, crisi carburante, guasto al compressore, nuova legge ambientale. |
| **Calendario** | Stagioni: gomme invernali a novembre, climatizzatori in estate, revisioni, fine anno fiscale. |

## 6. Progressione e ritmo

- Durata stimata partita completa (fino a Fase 6): **10–15 ore**.
- Ogni fase introduce **1–2 meccaniche nuove**, così il giocatore impara gradualmente.
- Salvataggio automatico nel browser (più slot di salvataggio).

## 7. Proposta tecnica (per l'avvio)

- **Frontend**: TypeScript + React + Vite (gioco gestionale = tanta interfaccia: tabelle, schede, pannelli).
- **Stato di gioco**: un "motore" in TypeScript puro, separato dalla grafica (facile da testare e da bilanciare).
- **Salvataggi**: `localStorage` del browser all'inizio; in futuro eventuale account online (es. Supabase).
- **Grafica**: stile 2D pulito, icone e illustrazioni semplici; vista dall'alto dell'officina come pannello principale.
- **Pubblicazione**: sito statico (GitHub Pages / Vercel), giocabile da PC e tablet.

## 8. Piano di costruzione (milestone)

1. **M1 – Prototipo Fase 1**: giorno/turno, clienti, diagnosi, preventivo, ricambi, lavoro, incasso, reputazione, salvataggio.
2. **M2 – Fase 2**: personale, più ponti, contratti flotta, eventi casuali.
3. **M3 – Fase 3**: compravendita usato e trattativa.
4. **M4 – Fasi 4–5**: CSI, venditori, rapporto con Valtena, audit.
5. **M5 – Fase 6**: concessionario, nuovo, target e bonus.
6. **M6 – Endgame**, bilanciamento, grafica e rifinitura.

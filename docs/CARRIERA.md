# Deal Da Car — Design della Carriera

> Gioco gestionale/carriera giocabile via browser.
> Dalla piccola officina di paese al vertice della rete **Valtena Automobili**, tra rivali, segreti e scelte che non si possono annullare.

---

## 1. Concept

Rilevi un'officina polverosa a **San Brunello**, paesino di collina, dal vecchio meccanico **Gino Bertola**. Auto dopo auto, cliente dopo cliente, costruisci un'attività che cresce fino a diventare un gruppo di concessionari **Valtena**.

Lungo la strada incontri rivali, alleati che tradiscono, rivali che diventano alleati, e un mistero: **perché Gino, un meccanico qualunque, ha in cantina un prototipo Valtena del 1967 che ufficialmente non è mai esistito?**

- **4 atti, 12 capitoli** più una modalità infinita dopo il finale.
- Durata stimata della carriera principale: **30–40 ore**.
- **Scelte morali** con conseguenze durature e **4 finali** diversi.

## 2. La casa automobilistica (inventata): Valtena Automobili

Marchio italiano fondato nel 1949 a Torre Valtena, famoso per auto affidabili e "con carattere". Logo: una V stilizzata dentro un ingranaggio.

| Modello | Segmento | Prezzo indicativo | Ruolo nel gioco |
|---|---|---|---|
| Valtena **Lumo** | City car | € 15.000 | Volume, margini bassi, tanti clienti |
| Valtena **Strada** | Berlina media | € 27.000 | Famiglie e aziende (flotte) |
| Valtena **Orsa** | SUV | € 36.000 | Il modello più richiesto, margini buoni |
| Valtena **Brezza** | Station wagon | € 31.000 | Professionisti, permute frequenti |
| Valtena **e-Lumo** | City car elettrica | € 24.000 | Incentivi statali, colonnine da installare |
| Valtena **Fulmine** | Sportiva | € 68.000 | Prestigio: pochi pezzi assegnati, attira clienti |
| Valtena **Saetta '67** | Prototipo storico | inestimabile | Il segreto di Gino (vedi trama) |

Nelle prime fasi arrivano anche auto di marchi generici inventati (*Korvan*, *Meridia*, *Stelvo*), usate e spesso malandate. Il marchio rivale di Valtena è **Draken Motors**, che conta nell'Atto IV.

## 3. Il ciclo di gioco base

Il tempo scorre a **giorni** (un giorno = un turno, con 8 ore di lavoro da riempire).

```
Arriva un cliente con un'auto
  → Diagnosi (rapida e incerta, oppure lenta e precisa)
  → Preventivo (prezzo giusto = cliente contento; troppo alto = rifiuta; troppo basso = perdi soldi)
  → Ordine ricambi (aftermarket economici vs originali: costo contro qualità)
  → Lavorazione (ore di manodopera, abilità del meccanico, rischio errore)
  → Consegna → incasso + recensione → reputazione
  → Reinvesti (attrezzi, ponti, personale, piazzale…)
```

Il ciclo si allarga capitolo dopo capitolo: usato, carrozzeria, soccorso stradale, vendita del nuovo, più sedi. Intanto i **rivali agiscono ogni giorno** (vedi §6).

---

## 4. I personaggi

### Alleati

| Personaggio | Chi è | Ruolo |
|---|---|---|
| **Gino Bertola** | Il vecchio proprietario dell'officina, burbero e saggio | Tutorial, mentore, custode del segreto |
| **Nadia Bertola** | Nipote di Gino, avvocata a Milano | Aiuto legale, è lei a riaprire il caso del passato di Gino |
| **Pina Ruggeri** | Cliente fissa, sa tutto di tutti in paese | Fonte di "voci di paese": soffiate sui rivali |
| **Tonio Martelli** | Fornitore di ricambi | Sconti e crediti se lo tratti bene, ma ha debiti con le persone sbagliate |
| **Elena Corradi** | Area manager Valtena, onesta e severa | La tua sostenitrice dentro la casa madre |

### Rivali

| Rivale | Atto | Stile | Arco narrativo |
|---|---|---|---|
| **Marco "Bullone" Sarti** | I | Ex apprendista di Gino, orgoglioso e veloce | Apre un'officina concorrente in paese. Puoi umiliarlo, comprarlo o farlo diventare il tuo capofficina |
| **Rino Rampini** (*AutoRampini*) | II | Commerciante di usato furbo e senza scrupoli | Recensioni false, km scalati, soffiate alla Finanza contro di te. Si può smascherare (vedi §5, capitolo 6) |
| **Ing. Valerio Mastrangelo** | III | Direttore rete Valtena, elegante e corrotto | Favorisce in segreto il gruppo Ferrante. Ostacola le tue pratiche e trucca gli audit |
| **Dario Ferrante** (*Gruppo Ferrante*) | III–IV | Grande imprenditore, freddo stratega | Vuole il mandato Valtena della provincia e poi della regione. È l'antagonista principale. È legato al passato di Gino |
| **Draken Motors** | IV | Marchio concorrente in forte crescita | Ti offre di passare a loro: tradire Valtena può pagare molto |

---

## 5. La carriera: 4 atti, 12 capitoli

Ogni capitolo ha **obiettivi principali** per andare avanti, **missioni secondarie** facoltative e almeno un **evento di trama**. Ogni capitolo aggiunge 1 o 2 meccaniche nuove.

### ATTO I — "Il Borgo" (circa 6–8 ore)

#### Cap. 1 — Il Garage del Borgo
- **Situazione**: €5.000, un ponte sollevatore, la cassetta degli attrezzi di Gino e un prestito bancario da restituire.
- **Meccaniche**: diagnosi, preventivo, ricambi, ore di lavoro, reputazione a stelle, rata del prestito.
- **Trama**: Gino ti fa promettere una cosa sola: *"La cantina non si apre. Mai."*
- **Obiettivi**: 20 lavori completati, reputazione ★★½, nessuna rata del prestito saltata.

#### Cap. 2 — La sfida di Bullone
- **Situazione**: Marco "Bullone" Sarti apre un'officina dall'altra parte della piazza, con prezzi più bassi.
- **Meccaniche**: **concorrenza diretta** (i clienti scelgono tra te e lui in base a prezzo, tempi e reputazione). Arrivano anche i **clienti ricorrenti**.
- **Trama**: la "Sfida della piazza" alla sagra del paese: chi ripara prima il trattore del sindaco. Se vinci, i clienti indecisi vengono da te.
- **Scelta**: quando Bullone è in difficoltà, puoi **affondarlo** (prenderti i suoi clienti), **comprare la sua officina** (più costoso, ti dà un secondo locale) o **offrirgli un posto** (diventa un ottimo meccanico, leale ma permaloso).
- **Obiettivi**: superare Bullone come quota di clienti del paese, €15.000 in cassa.

#### Cap. 3 — Autofficina [Tuo Nome]
- **Situazione**: ingrandisci il capannone, 2–3 ponti.
- **Meccaniche**: **personale** (abilità in meccanica, elettronica e carrozzeria; stipendio, morale, esperienza), **diagnosi elettronica**, **contratti flotta** (Comune, taxi, ditta di trasporti).
- **Trama**: Gino si ammala. Prima del ricovero ti dà una chiave e una foto sbiadita: lui giovane, in tuta Valtena, accanto a un'auto mai vista.
- **Obiettivi**: 2 dipendenti, 1 contratto flotta, prestito estinto, €40.000.
- **Fine dell'Atto I**: apri la cantina. Sotto un telo c'è la **Valtena Saetta '67**, smontata a metà. Da qui parte la missione permanente **"Il restauro della Saetta"**: ricambi rarissimi da trovare nel corso di tutta la carriera.

### ATTO II — "La Provinciale" (circa 8–10 ore)

#### Cap. 4 — Il piazzale dell'usato
- **Meccaniche**: **compravendita di usato** (privati, aste, permute). Ogni auto ha uno **stato nascosto** (km reali, motore, incidenti), quindi c'è il rischio di prendere un bidone. Si **ricondiziona** in officina per alzarne il valore. **Trattativa** con tipi di cliente diversi (pignolo, frettoloso, contrattatore, indeciso).
- **Rivale**: compare **AutoRampini** sulla provinciale, che vende le stesse auto a meno. Come? Le auto hanno i km scalati.
- **Obiettivi**: 15 auto vendute, margine medio sopra il 10%.

#### Cap. 5 — Carrozzeria e soccorso stradale
- **Meccaniche**: **carrozzeria completa** (cabina di verniciatura), **carro attrezzi** e chiamate di soccorso, **convenzioni con le assicurazioni**.
- **Intrigo**: troppi incidenti "strani" nella zona. Un perito assicurativo, **Sandro Velati**, ti propone di gonfiare le fatture insieme a lui.
- **Scelta**: **accetti** (tanti soldi facili, ma l'Indice di Integrità scende e un'indagine futura può colpirti), **rifiuti** (Velati porta le auto a Rampini) oppure **lo denunci** (serve raccogliere prove: fatture e foto dei danni).
- **Obiettivi**: 2 convenzioni assicurative, 10 interventi di soccorso.

#### Cap. 6 — La guerra con Rampini
- **Situazione**: Rampini passa all'attacco: recensioni false, un meccanico tuo portato via con un'offerta, una segnalazione anonima alla Finanza (ispezione: se i conti non sono in ordine, paghi una multa).
- **Meccaniche**: **azioni contro i rivali** (vedi §6), **marketing** (giornale locale, radio, social, eventi), **indice CSI** (soddisfazione dei clienti).
- **Svolta**: con Pina e Nadia raccogli le prove dei km scalati. Puoi:
  - **Denunciarlo**: Rampini chiude e tu compri il suo piazzale all'asta;
  - **Ricattarlo**: Rampini diventa tuo "socio occulto" e ti passa clienti, ma prima o poi presenta il conto;
  - **Batterlo sul mercato**, senza scorciatoie: più lento, ma conta per l'Integrità.
- **Obiettivi**: CSI ≥ 75, Rampini neutralizzato.

#### Cap. 7 — Centro Auto Multimarca
- **Meccaniche**: **venditori** con provvigioni, **finanziamenti e garanzie** (guadagni sulle pratiche, rischio di insolvenza), sede nuova sulla provinciale.
- **Trama**: Elena Corradi, area manager Valtena, prende un caffè da te "per caso". Ha visto la foto di Gino appesa in ufficio, e cambia espressione.
- **Fine dell'Atto II**: Nadia scopre che nel 1968 Gino fu licenziato da Valtena con l'accusa di aver **rubato i progetti della Saetta**. Chi lo accusò era un giovane dirigente: **Arturo Ferrante**, il padre di Dario.

### ATTO III — "Il Marchio" (circa 8–10 ore)

#### Cap. 8 — Service Partner Valtena
- **Meccaniche**: **standard del marchio** (insegna, divise, attrezzi certificati), **corsi di formazione**, **garanzie e richiami** pagati dalla casa madre, **ricambi originali obbligatori**, **audit trimestrali**.
- **Rivale**: l'ing. **Mastrangelo** ti fa trovare ostacoli: pratiche in ritardo, un audit a sorpresa il giorno peggiore possibile, ricambi in garanzia rimborsati a 90 giorni.
- **Obiettivi**: 2 audit superati, CSI ≥ 85.

#### Cap. 9 — La gara per il mandato
- **Situazione**: Valtena apre il bando per il **nuovo concessionario della provincia**. Partecipano tu e il **Gruppo Ferrante**.
- **Meccaniche**: **dossier di candidatura** da preparare su più fronti (solidità finanziaria, CSI, progetto dello showroom, piano di vendita, referenze), con un punteggio per ciascuno. Ogni settimana Ferrante fa una mossa e tu rispondi.
- **Intrigo**: Ferrante prova a comprare il tuo fornitore Tonio (ricambi bloccati), assume a peso d'oro il tuo miglior venditore e fa uscire sul giornale l'articolo *"Il garage del ladro di progetti"*, contro Gino.
- **Scelta chiave**: un dipendente di Ferrante ti offre la **bozza segreta del loro dossier**. Usarla ti fa quasi vincere, ma se si scopre sei squalificato.
- **Risultato**:
  - **vinci il mandato**: si va al cap. 10;
  - **lo perdi**: si va al **ramo alternativo** "Il Ribelle". Diventi un multimarca indipendente forte e dopo un anno (il cap. 10 alternativo) puoi riconquistare il mandato quando a Ferrante scoppia uno scandalo. La carriera continua, con un percorso diverso.

#### Cap. 10 — Concessionario Autorizzato Valtena
- **Meccaniche**: **vendita del nuovo** (ordini a fabbrica, configuratore, tempi di consegna), **stock assegnato** dalla casa madre (anche auto che non vuoi; le auto ferme in piazzale costano interessi), **target trimestrali e bonus**, km zero, auto demo, test drive, **reparti con bilanci separati** (Nuovo, Usato, Officina, Carrozzeria, Ricambi).
- **Evento**: inaugurazione dello showroom con il sindaco di San Brunello. Gino, in carrozzina, taglia il nastro.
- **Fine dell'Atto III**: Elena ti affida le **carte del caso 1968** dall'archivio Valtena. Arturo Ferrante non ha mai consegnato i progetti originali della Saetta: li ha **venduti alla Draken Motors**. Gino era innocente e ha nascosto il prototipo perché non venisse distrutto.

### ATTO IV — "L'Impero" (circa 8–12 ore)

#### Cap. 11 — Il Gruppo
- **Meccaniche**: **più sedi** in città diverse, ognuna con un **direttore** da scegliere (abilità, lealtà, ambizione); gestione centralizzata o autonoma; **trasferimenti di auto** tra sedi; dati regionali.
- **Rivale**: Ferrante, sostenuto da Mastrangelo, apre sedi accanto alle tue e fa una guerra di prezzi. Draken Motors ti propone di **cambiare marchio**, con condizioni d'oro.
- **Scelta**: **resti fedele a Valtena**, **passi a Draken** (molto più ricco, ma rinunci alla riabilitazione di Gino e ti metti contro Elena) oppure **giochi su due tavoli** (rischiosissimo).
- **Obiettivi**: 3 sedi attive, tutte in attivo per due trimestri.

#### Cap. 12 — Il Salone di Torre Valtena (finale)
- **Situazione**: al **Salone dell'Auto Valtena** si decide il premio **Concessionario dell'Anno** e la gestione della **rete regionale**.
- **Missione finale**: portare la **Saetta '67 restaurata** al Salone, insieme alle prove del 1968, per smascherare i Ferrante e Mastrangelo davanti al consiglio di Valtena.
- **Il finale dipende da**: Integrità, scelte fatte (Bullone, Velati, Rampini, il dossier, Draken), Saetta restaurata sì o no, risultati economici.

### Finali

| Finale | Condizioni (in sintesi) | Esito |
|---|---|---|
| **"Il Nome Pulito"** (il migliore) | Integrità alta, Saetta restaurata, fedele a Valtena | Gino riabilitato, la Saetta torna in produzione come serie limitata, tu guidi la rete regionale |
| **"Il Re della Provincia"** | Risultati economici eccellenti, Integrità media | Concessionario dell'Anno, ma il caso Gino resta senza giustizia piena |
| **"Il Traditore"** | Passato a Draken | Ricchezza enorme, Valtena in crisi; Elena e Gino non ti parlano più |
| **"Castello di carte"** | Integrità bassa | Al Salone escono i tuoi scheletri (fatture gonfiate, ricatti): indagine e caduta, con una possibile rinascita nel post-gioco |

### Post-gioco: modalità infinita
Gestione continua del gruppo, nuovi modelli Valtena ogni anno, eventi stagionali, rivali generati a caso, classifica personale (fatturato, CSI, auto vendute).

---

## 6. Sistema rivali

I rivali sono **simulati come concorrenti veri**: hanno cassa, reputazione, prezzi, personale e una "personalità" che decide quali mosse fanno.

**Mosse che i rivali possono fare contro di te**
- Guerra dei prezzi su lavori o modelli
- Portarti via un dipendente con un'offerta migliore
- Recensioni false o una campagna denigratoria sul giornale
- Segnalazioni anonime (Finanza, ASL, ispettorato del lavoro)
- Accordi con i fornitori per bloccarti i ricambi
- Pressioni dentro Valtena, tramite Mastrangelo

**Le tue risposte**
- **Pulite**: marketing, prezzi, fidelizzazione, contro-offerte ai dipendenti, avvocato (Nadia), raccolta prove con Pina o un investigatore
- **Sporche**: recensioni false, soffiate, spionaggio, alleanze sottobanco. Funzionano, ma fanno scendere l'**Integrità** e lasciano "prove" che possono tornare fuori

**Rapporti**: ogni personaggio ha un valore da −100 a +100 (fiducia/ostilità). Alcuni rivali possono diventare alleati, alcuni alleati possono tradire. Tonio, per esempio, se è pieno di debiti e tu lo hai trascurato, si vende a Ferrante.

## 7. Indice di Integrità

Valore nascosto da 0 a 100, che parte da 50. Le scorciatoie (fatture gonfiate, km scalati, ricatti, documenti rubati) lo abbassano; le scelte corrette lo alzano.
- Integrità bassa: più guadagni a breve, ma **eventi "scheletro nell'armadio"** possibili in ogni momento (indagini, multe, articoli, dipendenti che ti ricattano).
- Integrità alta: clienti più fedeli, alleati più forti, finale migliore disponibile.

## 8. Sistemi di gestione

| Sistema | Descrizione |
|---|---|
| **Soldi** | Cassa, entrate e uscite giornaliere, affitto, bollette, stipendi, tasse a fine anno, prestiti bancari |
| **Reputazione** | Stelle (0–5) dalle recensioni; sblocca clienti migliori e prezzi più alti |
| **CSI** | Soddisfazione dei clienti (0–100), decisiva dall'Atto II per Valtena |
| **Auto** | Componenti (motore, cambio, freni, sospensioni, elettronica, carrozzeria, interni) con stato in %; i guasti dipendono dai componenti |
| **Ricambi** | Aftermarket o originali; tempi di consegna; magazzino; ricambi rari per la Saetta |
| **Personale** | Abilità, stipendio, morale, stanchezza, lealtà, crescita con esperienza e corsi |
| **Strutture** | Ponti, attrezzature, cabina di verniciatura, piazzale, showroom, sedi |
| **Eventi casuali** | Grandinata (boom per la carrozzeria), cliente famoso, crisi del carburante, guasto al compressore, nuova legge ambientale, alluvione |
| **Calendario** | Stagioni (gomme invernali, climatizzatori d'estate), revisioni, fine dell'anno fiscale, sagra del paese, Salone di Torre Valtena |

## 9. Proposta tecnica

- **Frontend**: TypeScript + React + Vite (un gestionale è soprattutto interfaccia: tabelle, schede, pannelli).
- **Motore di gioco**: TypeScript puro, separato dalla grafica, testabile e facile da bilanciare. Include l'IA dei rivali e il sistema di eventi e trama.
- **Contenuti narrativi** (dialoghi, eventi, scelte) in file di dati (JSON/TS), così si aggiungono senza toccare il motore.
- **Salvataggi**: `localStorage` all'inizio, con più slot; in futuro eventuale salvataggio online.
- **Grafica**: 2D pulita, vista dall'alto dell'officina, ritratti dei personaggi per i dialoghi.
- **Pubblicazione**: sito statico (GitHub Pages o Vercel), giocabile da PC e tablet.

## 10. Piano di costruzione

1. **M1 – Motore e Cap. 1**: giorni, clienti, diagnosi, preventivo, ricambi, lavoro, incasso, reputazione, salvataggio, sistema dialoghi.
2. **M2 – Cap. 2–3**: rivale Bullone (prima IA dei rivali), personale, flotte, fine dell'Atto I.
3. **M3 – Atto II**: usato e trattativa, carrozzeria e soccorso, Rampini, Integrità, scelte morali.
4. **M4 – Atto III**: Valtena, audit, gara per il mandato, ramo "Il Ribelle", concessionario.
5. **M5 – Atto IV**: più sedi, Ferrante e Draken, restauro della Saetta, finali.
6. **M6 – Post-gioco**, bilanciamento, grafica, rifinitura.

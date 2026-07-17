# Guida al Funzionamento di H-Care Connect

Benvenuto nella documentazione ufficiale di **H-Care Connect**, la piattaforma full-stack enterprise progettata per supportare specialisti della riabilitazione (fisioterapisti e logopedisti) e facilitare il monitoraggio clinico dei pazienti domiciliari.

La piattaforma coniuga strumenti avanzati di **Generative AI (Gemini)** per la prescrizione clinica e un sistema rigido di **compliance GDPR** per la tutela dei dati sensibili della salute.

---

## 📌 Indice
1. [Visione d'Insieme](#1-visione-dinsieme)
2. [Flusso Clinico (Lato Medico/Specialista)](#2-flusso-clinico-lato-medicospecialista)
3. [Flusso Domiciliare (Lato Paziente/Simulatore)](#3-flusso-domiciliare-lato-pazientesimulatore)
4. [Integrazione AI con Gemini (EU AI Act Compliant)](#4-integrazione-ai-con-gemini-eu-ai-act-compliant)
5. [Sicurezza e Tracciabilità (GDPR Audit Logs)](#5-sicurezza-e-tracciabilità-gdpr-audit-logs)
6. [Architettura Tecnica e Database](#6-architettura-tecnica-e-database)

---

## 1. Visione d'Insieme

H-Care Connect risolve il divario di comunicazione tra la clinica e la casa del paziente. Molto spesso, i piani di riabilitazione domiciliare cartacei mancano di aderenza, monitoraggio del dolore ed evoluzione dinamica. 

L'applicazione si divide in due grandi ambienti integrati:
1. **Portale dello Specialista**: Consente al medico/terapista di gestire i pazienti, progettare ed approvare piani terapeutici personalizzati supportati dall'Intelligenza Artificiale, e monitorare l'efficacia del trattamento tramite il tracciamento del dolore.
2. **Simulatore del Paziente**: Un'interfaccia mobile-first ottimizzata per consentire al paziente di seguire le istruzioni terapeutiche passo-passo, utilizzare un timer integrato e inviare feedback clinici (scala del dolore VAS) al termine di ogni esercizio.

---

## 2. Flusso Clinico (Lato Medico/Specialista)

### 🔑 A. Accesso Sicuro
All'avvio, l'applicazione si presenta con una schermata di login. Lo specialista può scegliere il proprio profilo clinico pre-configurato:
*   **Dr. Marco Rossi** (Fisioterapista)
*   **Dr.ssa Laura Bianchi** (Logopedista)

Ogni azione intrapresa da questi profili viene autenticata e registrata a livello di server.

### 📋 B. Gestione dei Pazienti
Dal pannello principale dello specialista, è possibile:
*   **Ricercare Pazienti**: Tramite una barra di ricerca ad alte prestazioni che scansiona nomi e diagnosi.
*   **Registrare Nuovi Pazienti**: Inserendo dati anagrafici, contatti, età, tipo di terapia (Fisioterapia o Logopedia) e una diagnosi dettagliata.
*   **Modificare lo Stato Clinico**: Impostando il paziente su *Attivo*, *Sospeso* o *Completato* a seconda del decorso terapeutico.

### 🏋️ C. Gestione dei Piani Terapeutici
Selezionando una cartella clinica, lo specialista visualizza il piano di riabilitazione corrente. Qui ha due opzioni per l'assegnazione degli esercizi:
1.  **AI Therapy Designer**: Attiva il motore di intelligenza artificiale per generare una proposta adatta alla diagnosi (vedi [Sezione 4](#4-integrazione-ai-con-gemini-eu-ai-act-compliant)).
2.  **Libreria Template**: Una sezione dedicata dove creare ed organizzare esercizi standardizzati da riutilizzare rapidamente.

---

## 3. Flusso Domiciliare (Lato Paziente/Simulatore)

Cliccando su **"Simulatore Paziente"**, l'applicazione passa a una modalità di visualizzazione simulata dello smartphone del paziente.

### ⏱️ A. Player dell'Esercizio e Timer
Il paziente visualizza l'elenco esatto degli esercizi prescritti dal medico. Cliccando su *"Inizia Esercizio"*:
*   Viene avviato un **timer di conto alla rovescia** configurato con la durata esatta in minuti indicata dal medico.
*   Un'animazione grafica d'onda sinusoidale simula la respirazione o l'esecuzione guidata.
*   Il paziente può mettere in pausa, riavviare o completare anticipatamente la sessione.
*   In evidenza vengono mostrate le **istruzioni cliniche** e le **linee guida di sicurezza** inserite dal terapista.

### 📊 B. Monitoraggio del Dolore (Scala VAS)
Al completamento di un esercizio, l'app costringe il paziente a effettuare una **valutazione del dolore su scala VAS (Visual Analogue Scale) da 0 a 10**:
*   **VAS 0**: Nessun dolore (icona felice 😊).
*   **VAS 1-2**: Lieve fastidio.
*   **VAS 3-4**: Dolore moderato.
*   **VAS 5-6**: Dolore forte.
*   **VAS 7-8**: Dolore severo.
*   **VAS 9-10**: Dolore insopportabile (icona di pianto 😭).

Il paziente può aggiungere commenti testuali per descrivere fitte, stanchezza o rigidità. Questo riscontro viene istantaneamente registrato e mostrato sotto forma di **grafico ad andamento temporale clinico** sia nella schermata del paziente sia in tempo reale nella cartella clinica del medico per un rapido triage del dolore.

---

## 4. Integrazione AI con Gemini (EU AI Act Compliant)

H-Care Connect adotta criteri stringenti di **Human-in-the-Loop** prescritti dall'Articolo 14 del regolamento europeo sulle intelligenze artificiali (EU AI Act):

1.  **Generazione Clinica Context-Aware**: Inviando la diagnosi del paziente (e opzionalmente note cliniche addizionali come *"evitare sforzi intensi"*), l'AI di **Gemini (modello gemini-3.5-flash)** struttura un elenco di 3 esercizi su misura.
2.  **Interfaccia di Validazione Obbligatoria**: I piani terapeutici generati dall'AI entrano in uno stato di *"Bozza"*. Non vengono inviati direttamente al paziente.
3.  **Supervisione e Revisione Interattiva**: Il terapista visualizza la bozza in una card con bordo giallo contrassegnata. Può modificare ogni singolo parametro (titolo dell'esercizio, minuti, frequenza, descrizione) ed è **obbligato ad aggiungere note di sicurezza custom** prima di cliccare su *"Valida, Approva e Invia al Paziente"*.

*In assenza di chiave API valida, il server passa automaticamente a una modalità demo intelligente che serve template pre-configurati basati su specifiche diagnosi cliniche (es. riabilitazione post-ictus per emiparesi o lombalgia).*

---

## 5. Sicurezza e Tracciabilità (GDPR Audit Logs)

Per essere idoneo all'uso in ambiente clinico enterprise, ogni singolo accesso ai dati personali di salute (dati particolari ex Art. 9 GDPR) deve essere documentato.

H-Care Connect include un registro **immutabile di controllo (Audit Log)** nel database che traccia:
*   **Timestamp**: Data e ora esatta dell'evento.
*   **Operatore**: Nome ed email dello specialista che ha effettuato l'azione.
*   **Azione**: Tipologia di evento (es. *Creazione Paziente*, *Lettura Cartella Clinica*, *Aggiornamento Terapia*, *Generazione AI*).
*   **Paziente**: Nome del paziente associato all'azione.
*   **Dettagli Tecnici**: Indirizzo IP del richiedente ed estrazione specifica dell'operazione.

### 🔒 Tracciamento automatico di accesso:
Ai fini del rispetto del principio di trasparenza, ogni volta che un medico clicca sulla cartella clinica di un paziente, viene inviato in background un log di tipo **"Lettura Cartella Clinica"** che registra l'accesso ai file riservati.

---

## 6. Architettura Tecnica e Database

L'applicazione è interamente scritta in **TypeScript** ed è strutturata come applicazione Full-stack:

### ⚙️ Backend (Express + Node.js)
*   **File principale**: `/server.ts`
*   **Meccanismo di persistenza**: I dati vengono salvati localmente sul server in un file protetto `data-store.json`. Questo garantisce la persistenza reale dei dati inseriti, dei log GDPR e dei feedback VAS inseriti dal simulatore del paziente anche in caso di riavvio o disconnessione dei client.
*   **SDK Gemini**: Utilizza `@google/genai` per dialogare con i modelli linguistici avanzati di Google.

### 🎨 Frontend (React + Tailwind CSS)
*   **File principale**: `/src/App.tsx`
*   **Interfaccia e UI**: Costruita con design system **Sleek Interface**, utilizzando generosi spazi negativi, angoli arrotondati morbidi, e accostamenti cromatici professionali adatti a software clinico (colori slate, blu clinico, verde smeraldo per stato e rosso per scala del dolore).
*   **Componenti modulari**:
    *   `/src/components/AuthScreen.tsx`: Login specialista e accesso simulatore.
    *   `/src/components/SpecialistDashboard.tsx`: Dashboard medica, filtri di ricerca, form di creazione, editor di bozze AI e timeline dei feedback.
    *   `/src/components/PatientSimulator.tsx`: Applicazione mobile del paziente con grafici SVG dinamici dell'andamento clinico e player degli esercizi con conto alla rovescia.

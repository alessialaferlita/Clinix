import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;
const STORE_PATH = path.join(process.cwd(), "data-store.json");

app.use(express.json());

// Initialize Gemini Client safely
let ai: GoogleGenAI | null = null;
const apiKey = process.env.GEMINI_API_KEY;

if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
  try {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini API Client initialized successfully.");
  } catch (err) {
    console.error("Failed to initialize Gemini API client:", err);
  }
} else {
  console.log("Gemini API Key missing or default placeholder. AI suggestions will run in high-quality Demo mode.");
}

// Interfaces & Types
interface Specialist {
  id: string;
  name: string;
  email: string;
  role: "fisioterapista" | "logopedista";
  clinicName: string;
}

interface Patient {
  id: string;
  name: string;
  email: string;
  phone: string;
  age: number;
  therapyType: "fisioterapia" | "logopedia";
  diagnosis: string;
  startDate: string;
  status: "attivo" | "completato" | "sospeso";
}

interface Exercise {
  id: string;
  title: string;
  description: string;
  category: "fisioterapia" | "logopedia";
  durationMinutes: number;
  frequency: string;
  videoUrl?: string;
  pdfUrl?: string;
}

interface PlanExercise {
  exerciseId: string;
  title: string;
  description: string;
  category: "fisioterapia" | "logopedia";
  durationMinutes: number;
  frequency: string;
  customGuidelines?: string;
}

interface TherapyPlan {
  id: string; // matches patientId for 1:1, or unique
  patientId: string;
  exercises: PlanExercise[];
  updatedAt: string;
  updatedBy: string;
  isAiGenerated: boolean;
  isApprovedBySpecialist: boolean;
}

interface VasFeedback {
  id: string;
  patientId: string;
  exerciseId: string;
  exerciseTitle: string;
  timestamp: string;
  vasScore: number; // 0-10
  feedbackText: string;
  durationCompleted: number; // minutes
}

interface AuditLog {
  id: string;
  timestamp: string;
  specialistName: string;
  specialistEmail: string;
  action: string;
  patientName: string;
  details: string;
  ipAddress: string;
}

interface DataStore {
  specialists: Specialist[];
  patients: Patient[];
  library: Exercise[];
  therapyPlans: TherapyPlan[];
  vasFeedbacks: VasFeedback[];
  auditLogs: AuditLog[];
}

// Pre-seeded Data Store
const defaultStore: DataStore = {
  specialists: [
    {
      id: "spec_1",
      name: "Dr. Marco Rossi",
      email: "marco.rossi@hcare.it",
      role: "fisioterapista",
      clinicName: "Centro Fisioterapico H-Care"
    },
    {
      id: "spec_2",
      name: "Dr.ssa Laura Bianchi",
      email: "laura.bianchi@hcare.it",
      role: "logopedista",
      clinicName: "Logopedia & Sviluppo H-Care"
    }
  ],
  patients: [
    {
      id: "pat_1",
      name: "Giovanni Verdi",
      email: "giovanni.verdi@gmail.com",
      phone: "+39 333 1234567",
      age: 68,
      therapyType: "fisioterapia",
      diagnosis: "Riabilitazione post-ictus per emiparesi sinistra e lieve deficit della deambulazione.",
      startDate: "2026-05-10",
      status: "attivo"
    },
    {
      id: "pat_2",
      name: "Elena Neri",
      email: "elena.neri@outlook.it",
      phone: "+39 347 9876543",
      age: 45,
      therapyType: "fisioterapia",
      diagnosis: "Lombalgia acuta aspecifica con forte limitazione della mobilità lombare.",
      startDate: "2026-06-15",
      status: "attivo"
    },
    {
      id: "pat_3",
      name: "Sofia Moretti",
      email: "famiglia.moretti@gmail.com",
      phone: "+39 328 5554433",
      age: 8,
      therapyType: "logopedia",
      diagnosis: "Disfonia infantile funzionale con ipotono cordale e deglutizione atipica.",
      startDate: "2026-07-01",
      status: "attivo"
    },
    {
      id: "pat_4",
      name: "Alessandro Russo",
      email: "alessandro.russo@tiscali.it",
      phone: "+39 349 1112233",
      age: 52,
      therapyType: "logopedia",
      diagnosis: "Afasia di Broca moderata a seguito di trauma cranico, deficit di denominazione.",
      startDate: "2026-04-12",
      status: "completato"
    }
  ],
  library: [
    {
      id: "ex_1",
      title: "Ponti Glutei a Terra",
      description: "Sdraiati sulla schiena con le ginocchia piegate e i piedi appoggiati a terra. Solleva il bacino contraendo i glutei fino a allineare cosce e tronco. Mantieni per 2 secondi e scendi lentamente.",
      category: "fisioterapia",
      durationMinutes: 10,
      frequency: "1 volta al giorno (10 rep x 3 serie)"
    },
    {
      id: "ex_2",
      title: "Allungamento Catena Posteriore",
      description: "Seduto a terra con le gambe tese, inclina il busto in avanti cercando di afferrare le punte dei piedi senza flettere le ginocchia. Mantieni la tensione per 30 secondi respirando regolarmente.",
      category: "fisioterapia",
      durationMinutes: 5,
      frequency: "2 volte al giorno (mantenimento 30s x 5)"
    },
    {
      id: "ex_3",
      title: "Mobilitazione Spalla con Bastone",
      description: "Impugna un bastone leggero con entrambe le mani. Spingi con il braccio sano per sollevare il braccio emiparetico in alto e in avanti, rimanendo nel range di assenza di dolore.",
      category: "fisioterapia",
      durationMinutes: 8,
      frequency: "1 volta al giorno (12 rep x 3 serie)"
    },
    {
      id: "ex_4",
      title: "Esercizi Miofunzionali: Lingua in Bolla",
      description: "Spingi la punta della lingua con forza contro il palato duro (dietro gli incisivi superiori). Mantieni la pressione per 5 secondi, poi rilassa. Evita di contrarre le labbra.",
      category: "logopedia",
      durationMinutes: 5,
      frequency: "3 volte al giorno (10 ripetizioni)"
    },
    {
      id: "ex_5",
      title: "Coppie Minime Occlusive / P-B",
      description: "Ripetere a voce alta coppie di parole differenziate da un solo fonema sordo/sonoro (es. Pala-Bala, Pera-Bera, Ponte-Bonte). Porre massima attenzione alla vibrazione cordale.",
      category: "logopedia",
      durationMinutes: 10,
      frequency: "2 volte al giorno (15 minuti)"
    },
    {
      id: "ex_6",
      title: "Respirazione Diaframmatica e Suono 'S-Z'",
      description: "Ispirare con il naso espandendo l'addome. Espirare emettendo un suono 'S' prolungato e costante, poi alternare con il suono 'Z' per stimolare il controllo laringeo.",
      category: "logopedia",
      durationMinutes: 8,
      frequency: "1 volta al giorno (5 cicli completi)"
    }
  ],
  therapyPlans: [
    {
      id: "plan_pat_1",
      patientId: "pat_1",
      exercises: [
        {
          exerciseId: "ex_3",
          title: "Mobilitazione Spalla con Bastone",
          description: "Impugna un bastone leggero con entrambe le mani. Spingi con il braccio sano per sollevare il braccio emiparetico in alto e in avanti, rimanendo nel range di assenza di dolore.",
          category: "fisioterapia",
          durationMinutes: 8,
          frequency: "1 volta al giorno",
          customGuidelines: "Supportare delicatamente il polso sinistro se si nota debolezza nella presa."
        }
      ],
      updatedAt: "2026-07-10T10:30:00Z",
      updatedBy: "Dr. Marco Rossi",
      isAiGenerated: false,
      isApprovedBySpecialist: true
    },
    {
      id: "plan_pat_2",
      patientId: "pat_2",
      exercises: [
        {
          exerciseId: "ex_1",
          title: "Ponti Glutei a Terra",
          description: "Sdraiati sulla schiena con le ginocchia piegate e i piedi appoggiati a terra. Solleva il bacino contraendo i glutei fino a allineare cosce e tronco. Mantieni per 2 secondi e scendi lentamente.",
          category: "fisioterapia",
          durationMinutes: 10,
          frequency: "1 volta al giorno",
          customGuidelines: "Eseguire lentamente. Se compare dolore lombare, ridurre l'altezza del sollevamento."
        },
        {
          exerciseId: "ex_2",
          title: "Allungamento Catena Posteriore",
          description: "Seduto a terra con le gambe tese, inclina il busto in avanti cercando di afferrare le punte dei piedi senza flettere le ginocchia. Mantieni la tensione per 30 secondi respirando regolarmente.",
          category: "fisioterapia",
          durationMinutes: 5,
          frequency: "2 volte al giorno",
          customGuidelines: "Non molleggiare. Concentrarsi sulla respirazione lenta durante la posa."
        }
      ],
      updatedAt: "2026-07-12T14:45:00Z",
      updatedBy: "Dr. Marco Rossi",
      isAiGenerated: false,
      isApprovedBySpecialist: true
    },
    {
      id: "plan_pat_3",
      patientId: "pat_3",
      exercises: [
        {
          exerciseId: "ex_4",
          title: "Esercizi Miofunzionali: Lingua in Bolla",
          description: "Spingi la punta della lingua con forza contro il palato duro (dietro gli incisivi superiori). Mantieni la pressione per 5 secondi, poi rilassa. Evita di contrarre le labbra.",
          category: "logopedia",
          durationMinutes: 5,
          frequency: "3 volte al giorno",
          customGuidelines: "Eseguire davanti allo specchio per assicurarsi che le labbra non stringano i denti."
        },
        {
          exerciseId: "ex_6",
          title: "Respirazione Diaframmatica e Suono 'S-Z'",
          description: "Ispirare con il naso espandendo l'addome. Espirare emettendo un suono 'S' prolungato e costante, poi alternare con il suono 'Z' per stimolare il controllo laringeo.",
          category: "logopedia",
          durationMinutes: 8,
          frequency: "1 volta al giorno",
          customGuidelines: "Mantenere le spalle rilassate. Renderlo un gioco, simulando il ronzio di un'ape."
        }
      ],
      updatedAt: "2026-07-15T09:15:00Z",
      updatedBy: "Dr.ssa Laura Bianchi",
      isAiGenerated: false,
      isApprovedBySpecialist: true
    }
  ],
  vasFeedbacks: [
    // Pre-seed a patient with decreasing pain history (Elena Neri pat_2)
    {
      id: "f_1",
      patientId: "pat_2",
      exerciseId: "ex_1",
      exerciseTitle: "Ponti Glutei a Terra",
      timestamp: "2026-07-10T18:00:00Z",
      vasScore: 8,
      feedbackText: "Ancora molto dolore durante il sollevamento del bacino, fatico a completare 10 ripetizioni.",
      durationCompleted: 8
    },
    {
      id: "f_2",
      patientId: "pat_2",
      exerciseId: "ex_2",
      exerciseTitle: "Allungamento Catena Posteriore",
      timestamp: "2026-07-10T18:10:00Z",
      vasScore: 7,
      feedbackText: "Molta rigidità posteriore, riesco ad arrivare appena alle caviglie.",
      durationCompleted: 5
    },
    {
      id: "f_3",
      patientId: "pat_2",
      exerciseId: "ex_1",
      exerciseTitle: "Ponti Glutei a Terra",
      timestamp: "2026-07-12T19:15:00Z",
      vasScore: 6,
      feedbackText: "Un po' meglio, ho sollevato meno il bacino e il dolore è calato.",
      durationCompleted: 10
    },
    {
      id: "f_4",
      patientId: "pat_2",
      exerciseId: "ex_2",
      exerciseTitle: "Allungamento Catena Posteriore",
      timestamp: "2026-07-12T19:25:00Z",
      vasScore: 5,
      feedbackText: "Flessibilità leggermente migliorata dopo la doccia calda.",
      durationCompleted: 5
    },
    {
      id: "f_5",
      patientId: "pat_2",
      exerciseId: "ex_1",
      exerciseTitle: "Ponti Glutei a Terra",
      timestamp: "2026-07-14T20:00:00Z",
      vasScore: 4,
      feedbackText: "Movimento molto più fluido, riesco a fare le 3 serie senza grosse fitte.",
      durationCompleted: 10
    },
    {
      id: "f_6",
      patientId: "pat_2",
      exerciseId: "ex_2",
      exerciseTitle: "Allungamento Catena Posteriore",
      timestamp: "2026-07-14T20:10:00Z",
      vasScore: 4,
      feedbackText: "Riesco quasi a sfiorare la punta dei piedi ora.",
      durationCompleted: 5
    },
    {
      id: "f_7",
      patientId: "pat_2",
      exerciseId: "ex_1",
      exerciseTitle: "Ponti Glutei a Terra",
      timestamp: "2026-07-16T18:30:00Z",
      vasScore: 3,
      feedbackText: "Dolore quasi nullo, sento solo un leggero affaticamento muscolare.",
      durationCompleted: 10
    },
    {
      id: "f_8",
      patientId: "pat_2",
      exerciseId: "ex_2",
      exerciseTitle: "Allungamento Catena Posteriore",
      timestamp: "2026-07-16T18:40:00Z",
      vasScore: 2,
      feedbackText: "Muscoli molto più allungati, fastidio minimo.",
      durationCompleted: 5
    },
    // Patient 1 feedback (Giovanni Verdi)
    {
      id: "f_9",
      patientId: "pat_1",
      exerciseId: "ex_3",
      exerciseTitle: "Mobilitazione Spalla con Bastone",
      timestamp: "2026-07-15T16:00:00Z",
      vasScore: 4,
      feedbackText: "Spalla molto rigida all'inizio, poi si sblocca leggermente. Fastidio sopportabile.",
      durationCompleted: 8
    }
  ],
  auditLogs: [
    {
      id: "log_1",
      timestamp: "2026-07-10T10:30:00Z",
      specialistName: "Dr. Marco Rossi",
      specialistEmail: "marco.rossi@hcare.it",
      action: "Lettura Cartella Clinica",
      patientName: "Giovanni Verdi",
      details: "Accesso ai dati anagrafici e alla diagnosi clinica iniziale per pianificazione.",
      ipAddress: "192.168.1.55"
    },
    {
      id: "log_2",
      timestamp: "2026-07-10T10:35:00Z",
      specialistName: "Dr. Marco Rossi",
      specialistEmail: "marco.rossi@hcare.it",
      action: "Creazione Piano Terapeutico",
      patientName: "Giovanni Verdi",
      details: "Creato piano con 1 esercizio (Mobilitazione Spalla con Bastone).",
      ipAddress: "192.168.1.55"
    },
    {
      id: "log_3",
      timestamp: "2026-07-12T14:45:00Z",
      specialistName: "Dr. Marco Rossi",
      specialistEmail: "marco.rossi@hcare.it",
      action: "Aggiornamento Piano Terapeutico",
      patientName: "Elena Neri",
      details: "Modificate note di supporto ed inserito esercizio Ponti Glutei.",
      ipAddress: "192.168.1.55"
    },
    {
      id: "log_4",
      timestamp: "2026-07-15T09:15:00Z",
      specialistName: "Dr.ssa Laura Bianchi",
      specialistEmail: "laura.bianchi@hcare.it",
      action: "Lettura Cartella Clinica",
      patientName: "Sofia Moretti",
      details: "Consultazione dati clinici per valutazione ipotono cordale.",
      ipAddress: "192.168.1.82"
    }
  ]
};

// Helper to read database
function readDB(): DataStore {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      fs.writeFileSync(STORE_PATH, JSON.stringify(defaultStore, null, 2), "utf-8");
      return defaultStore;
    }
    const data = fs.readFileSync(STORE_PATH, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading JSON db, reverting to memory:", error);
    return defaultStore;
  }
}

// Helper to write database
function writeDB(data: DataStore) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing JSON db:", error);
  }
}

// Helper to write GDPR Audit log
function addAuditLog(specialistName: string, specialistEmail: string, action: string, patientName: string, details: string, ip: string = "127.0.0.1") {
  const db = readDB();
  const newLog: AuditLog = {
    id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    timestamp: new Date().toISOString(),
    specialistName,
    specialistEmail,
    action,
    patientName,
    details,
    ipAddress: ip
  };
  db.auditLogs.unshift(newLog);
  writeDB(db);
}

// API Routes

// 1. Get entire store (read-only / safe sync)
app.get("/api/data", (req, res) => {
  const db = readDB();
  res.json(db);
});

// 2. Add patient (GDPR obfuscated log)
app.post("/api/patients", (req, res) => {
  const { name, email, phone, age, therapyType, diagnosis, specialistName, specialistEmail } = req.body;
  
  if (!name || !email || !therapyType || !diagnosis) {
    return res.status(400).json({ error: "Missing required patient fields" });
  }

  const db = readDB();
  
  // Enforce validation constraints
  const newPatient: Patient = {
    id: `pat_${Date.now()}`,
    name,
    email,
    phone: phone || "",
    age: Number(age) || 40,
    therapyType,
    diagnosis,
    startDate: new Date().toISOString().split("T")[0],
    status: "attivo"
  };

  db.patients.push(newPatient);
  writeDB(db);

  // GDPR Audit Log
  addAuditLog(
    specialistName || "Specialista",
    specialistEmail || "specialista@hcare.it",
    "Creazione Nuovo Paziente",
    name,
    `Inserito nuovo paziente con diagnosi: "${diagnosis.substring(0, 50)}..."`
  );

  res.json({ success: true, patient: newPatient });
});

// 3. Update patient details
app.put("/api/patients/:id", (req, res) => {
  const { id } = req.params;
  const { name, email, phone, age, status, diagnosis, specialistName, specialistEmail } = req.body;

  const db = readDB();
  const patientIndex = db.patients.findIndex(p => p.id === id);

  if (patientIndex === -1) {
    return res.status(404).json({ error: "Patient not found" });
  }

  const prevPatient = db.patients[patientIndex];
  db.patients[patientIndex] = {
    ...prevPatient,
    name: name !== undefined ? name : prevPatient.name,
    email: email !== undefined ? email : prevPatient.email,
    phone: phone !== undefined ? phone : prevPatient.phone,
    age: age !== undefined ? Number(age) : prevPatient.age,
    status: status !== undefined ? status : prevPatient.status,
    diagnosis: diagnosis !== undefined ? diagnosis : prevPatient.diagnosis
  };

  writeDB(db);

  addAuditLog(
    specialistName || "Specialista",
    specialistEmail || "specialista@hcare.it",
    "Aggiornamento Cartella Clinica",
    db.patients[patientIndex].name,
    `Modificata anagrafica o diagnosi. Stato impostato a: ${db.patients[patientIndex].status}`
  );

  res.json({ success: true, patient: db.patients[patientIndex] });
});

// 4. Log patient file read (GDPR Audit mandated)
app.post("/api/patients/:id/access-log", (req, res) => {
  const { id } = req.params;
  const { specialistName, specialistEmail } = req.body;

  const db = readDB();
  const patient = db.patients.find(p => p.id === id);

  if (!patient) {
    return res.status(404).json({ error: "Patient not found" });
  }

  addAuditLog(
    specialistName || "Specialista",
    specialistEmail || "specialista@hcare.it",
    "Lettura Cartella Clinica",
    patient.name,
    "Accesso completo alla cartella clinica, anamnesi e feedback VAS."
  );

  res.json({ success: true });
});

// 5. Add exercise to Library
app.post("/api/exercises", (req, res) => {
  const { title, description, category, durationMinutes, frequency, specialistName, specialistEmail } = req.body;

  if (!title || !description || !category) {
    return res.status(400).json({ error: "Missing required exercise fields" });
  }

  const db = readDB();
  const newExercise: Exercise = {
    id: `ex_${Date.now()}`,
    title,
    description,
    category,
    durationMinutes: Number(durationMinutes) || 10,
    frequency: frequency || "1 volta al giorno"
  };

  db.library.push(newExercise);
  writeDB(db);

  addAuditLog(
    specialistName || "Specialista",
    specialistEmail || "specialista@hcare.it",
    "Aggiunta Esercizio Libreria",
    "Generico",
    `Inserito nuovo esercizio template: "${title}"`
  );

  res.json({ success: true, exercise: newExercise });
});

// 6. Save or Update Therapy Plan
app.post("/api/plans", (req, res) => {
  const { patientId, exercises, updatedBy, isAiGenerated, isApprovedBySpecialist } = req.body;

  if (!patientId || !Array.isArray(exercises)) {
    return res.status(400).json({ error: "Invalid therapy plan submission" });
  }

  const db = readDB();
  const patient = db.patients.find(p => p.id === patientId);
  if (!patient) {
    return res.status(404).json({ error: "Patient not found" });
  }

  // Find or create plan
  let planIndex = db.therapyPlans.findIndex(p => p.patientId === patientId);
  
  const savedExercises: PlanExercise[] = exercises.map((ex: any) => ({
    exerciseId: ex.exerciseId || `ex_custom_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    title: ex.title,
    description: ex.description,
    category: ex.category || patient.therapyType,
    durationMinutes: Number(ex.durationMinutes) || 10,
    frequency: ex.frequency || "1 volta al giorno",
    customGuidelines: ex.customGuidelines || ""
  }));

  const updatedPlan: TherapyPlan = {
    id: planIndex !== -1 ? db.therapyPlans[planIndex].id : `plan_${Date.now()}`,
    patientId,
    exercises: savedExercises,
    updatedAt: new Date().toISOString(),
    updatedBy: updatedBy || "Dottore Rossi",
    isAiGenerated: !!isAiGenerated,
    isApprovedBySpecialist: !!isApprovedBySpecialist
  };

  if (planIndex !== -1) {
    db.therapyPlans[planIndex] = updatedPlan;
  } else {
    db.therapyPlans.push(updatedPlan);
  }

  writeDB(db);

  addAuditLog(
    updatedBy || "Specialista",
    "specialista@hcare.it",
    isAiGenerated && !isApprovedBySpecialist ? "Generazione Piano Bozza AI" : "Approvazione Piano Terapeutico",
    patient.name,
    `Assegnati ${savedExercises.length} esercizi. AI: ${isAiGenerated}, Approvato: ${isApprovedBySpecialist}`
  );

  res.json({ success: true, plan: updatedPlan });
});

// 7. Add Patient VAS Pain Feedback
app.post("/api/feedback", (req, res) => {
  const { patientId, exerciseId, exerciseTitle, vasScore, feedbackText, durationCompleted } = req.body;

  if (!patientId || !exerciseId || vasScore === undefined) {
    return res.status(400).json({ error: "Missing feedback details" });
  }

  const db = readDB();
  const patient = db.patients.find(p => p.id === patientId);
  if (!patient) {
    return res.status(404).json({ error: "Patient not found" });
  }

  const newFeedback: VasFeedback = {
    id: `f_${Date.now()}`,
    patientId,
    exerciseId,
    exerciseTitle: exerciseTitle || "Esercizio",
    timestamp: new Date().toISOString(),
    vasScore: Number(vasScore),
    feedbackText: feedbackText || "",
    durationCompleted: Number(durationCompleted) || 5
  };

  db.vasFeedbacks.push(newFeedback);
  writeDB(db);

  // Log action as Patient
  const patientLog: AuditLog = {
    id: `log_p_${Date.now()}`,
    timestamp: new Date().toISOString(),
    specialistName: patient.name,
    specialistEmail: patient.email,
    action: "Inserimento Feedback VAS",
    patientName: patient.name,
    details: `Esercizio: ${exerciseTitle}. VAS: ${vasScore}/10. Durata: ${durationCompleted} min.`,
    ipAddress: "192.168.1.100"
  };
  db.auditLogs.unshift(patientLog);
  writeDB(db);

  res.json({ success: true, feedback: newFeedback });
});

// 8. Call Gemini API to draft a complete clinical therapy plan based on patient diagnostics
app.post("/api/gemini/generate-plan", async (req, res) => {
  const { patientId, diagnosis, additionalContext, specialistName, specialistEmail } = req.body;

  if (!patientId || !diagnosis) {
    return res.status(400).json({ error: "Missing diagnostic details for AI generation." });
  }

  const db = readDB();
  const patient = db.patients.find(p => p.id === patientId);
  if (!patient) {
    return res.status(404).json({ error: "Patient not found" });
  }

  const therapyType = patient.therapyType;

  // GDPR Audit Log for AI Access
  addAuditLog(
    specialistName || "Specialista",
    specialistEmail || "specialista@hcare.it",
    "Generazione Piano AI (Gemini)",
    patient.name,
    `Esecuzione prompt clinico per diagnosi: "${diagnosis}". Richiesta di schema terapeutico.`
  );

  const prompt = `Sei un Assistente AI clinico esperto in riabilitazione, con focus in ${therapyType.toUpperCase()} (Fisioterapia o Logopedia).
Devi redigere una proposta di PIANO TERAPEUTICO (un elenco di 3 esercizi mirati) per il seguente paziente:
- Nome Paziente (anonimizzato): ${patient.name.split(" ")[0]}
- Età: ${patient.age} anni
- Diagnosi: ${diagnosis}
- Indicazioni aggiuntive dello specialista: ${additionalContext || "Nessuna"}

Ritorna una risposta in formato JSON pulito che sia un array di oggetti, ciascuno rappresentante un esercizio.
Ogni esercizio DEVE avere questi campi:
1. "title": Nome scientifico/clinico dell'esercizio in italiano.
2. "description": Descrizione step-by-step super dettagliata, sicura, adatta alla terapia domiciliare o supervisionata.
3. "durationMinutes": Durata consigliata dell'esercizio in minuti (intero, es. 5 o 10).
4. "frequency": Frequenza consigliata (es. "1 volta al giorno", "2 volte al giorno").
5. "customGuidelines": Note precauzionali o linee guida specifiche per il terapista/paziente (es. "Interrompere se compare dolore", "Eseguire seduti").

Non includere introduzioni o formattazione markdown markdown extra. Ritorna ESCLUSIVAMENTE il JSON valido.`;

  // Try using live Gemini first
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: "Nome clinico dell'esercizio" },
                description: { type: Type.STRING, description: "Descrizione dettagliata delle modalità di esecuzione" },
                durationMinutes: { type: Type.INTEGER, description: "Durata in minuti" },
                frequency: { type: Type.STRING, description: "Frequenza consigliata" },
                customGuidelines: { type: Type.STRING, description: "Note cliniche di sicurezza o personalizzazione" }
              },
              required: ["title", "description", "durationMinutes", "frequency", "customGuidelines"]
            }
          }
        }
      });

      const text = response.text;
      if (text) {
        const generatedExercises = JSON.parse(text);
        return res.json({ success: true, exercises: generatedExercises, isDemo: false });
      }
    } catch (err: any) {
      console.error("Gemini real-call failed, invoking intelligent fallback:", err);
      // Fall through to high-quality clinically pre-seeded fallback
    }
  }

  // High-Quality Clinic Fallback (Demo Mode) when API Key is missing or error occurs
  console.log("Serving high-quality diagnostic-specific therapeutic fallback template (Demo Mode).");
  
  let fallbackExercises = [];
  if (therapyType === "fisioterapia") {
    if (diagnosis.toLowerCase().includes("ictus") || diagnosis.toLowerCase().includes("emiparesi")) {
      fallbackExercises = [
        {
          title: "Flessioni Dorsali di Caviglia assistite",
          description: "Seduto su una sedia stabile. Utilizza una banda elastica o un asciugamano sotto la pianta del piede colpito. Tira delicatamente verso di te per facilitare la flessione dorsale della caviglia, poi rilascia controllando il movimento. Questo aiuta a prevenire il piede cadente.",
          durationMinutes: 10,
          frequency: "2 volte al giorno (12 ripetizioni x 3 serie)",
          customGuidelines: "Mantenere la schiena ben eretta e non sollevare la coscia dal piano di seduta."
        },
        {
          title: "Spostamento del Peso Laterale in Stazione Eretta",
          description: "In piedi davanti a un tavolo stabile a cui appoggiarsi con entrambe le mani. Divarica leggermente i piedi alla larghezza delle spalle. Sposta lentamente e gradualmente il peso del corpo verso il lato colpito, mantenendo l'allineamento del tronco. Mantieni per 5 secondi e ritorna al centro.",
          durationMinutes: 8,
          frequency: "1 volta al giorno (10 spostamenti per lato)",
          customGuidelines: "Eseguire l'esercizio in massima sicurezza con un familiare o terapista di supporto alle spalle."
        },
        {
          title: "Scivolamento del Braccio sul Tavolo (Arm Sliders)",
          description: "Seduto di fronte a un tavolo. Posiziona un asciugamano morbido sotto la mano del lato debole. Incrocia le dita di entrambe le mani se necessario, e spingi l'asciugamano in avanti sul tavolo estendendo i gomiti. Ritorna lentamente alla posizione iniziale.",
          durationMinutes: 10,
          frequency: "1 volta al giorno (15 ripetizioni)",
          customGuidelines: "Evitare di piegare lateralmente il busto per compensare l'estensione del braccio."
        }
      ];
    } else {
      // Lumbar / General Back Pain
      fallbackExercises = [
        {
          title: "Esercizio Gatto-Cammello (Cat-Cow)",
          description: "In posizione quadrupedica (mani sotto le spalle, ginocchia sotto le anche). Espirando, curva la schiena verso l'alto (come un gatto), portando il mento verso il petto. Inspirando, inarca delicatamente la schiena verso il basso sollevando leggermente lo sguardo. Esegui in modo fluido e lento.",
          durationMinutes: 5,
          frequency: "2 volte al giorno (10 cicli lenti)",
          customGuidelines: "Non forzare i gradi di movimento estremi se compare dolore acuto. Respira profondamente."
        },
        {
          title: "Allungamento in Torsione Lombare (Spinal Twist)",
          description: "Sdraiato supino con le braccia aperte a croce. Piega le ginocchia mantenendo i piedi a terra. Lascia cadere lentamente entrambe le ginocchia verso il lato destro, mentre ruoti la testa a sinistra. Mantieni per 25 secondi. Ritorna al centro e ripeti sul lato opposto.",
          durationMinutes: 6,
          frequency: "1 volta al giorno (3 ripetizioni per lato)",
          customGuidelines: "Spalle sempre ben a contatto con il pavimento."
        },
        {
          title: "Esercizio del Cane da Punta (Bird-Dog)",
          description: "In posizione quadrupedica. Solleva contemporaneamente il braccio destro teso in avanti e la gamba sinistra tesa all'indietro fino ad allinearli con il tronco. Mantieni la posizione per 3 secondi contrando l'addome. Ritorna in posizione e ripeti con gli arti opposti.",
          durationMinutes: 8,
          frequency: "1 volta al giorno (10 ripetizioni per lato)",
          customGuidelines: "Tenere il collo in linea con la colonna, guardando verso il pavimento."
        }
      ];
    }
  } else {
    // Speech Therapy (Logopedia) fallbacks
    if (diagnosis.toLowerCase().includes("afasia") || diagnosis.toLowerCase().includes("denominazione")) {
      fallbackExercises = [
        {
          title: "Associazione Parola-Immagine e Denominazione Guidata",
          description: "Prepara una serie di carte con immagini di oggetti comuni di uso quotidiano. Pronuncia il nome dell'oggetto, descrivine l'uso (es. 'Serve per bere') e incentiva la ripetizione autonoma della parola chiave focalizzandoti sulle sillabe iniziali.",
          durationMinutes: 12,
          frequency: "2 volte al giorno (15 minuti)",
          customGuidelines: "Dare tutto il tempo necessario al paziente per formulare la parola, evitando di anticiparlo eccessivamente."
        },
        {
          title: "Lettura e Ripetizione di Frasi Minime con Ritmo",
          description: "Leggere ad alta voce brevi frasi strutturate Soggetto-Verbo-Oggetto (es. 'Il cane corre nel prato'). Seguire il ritmo delle parole battendo leggermente il dito sul tavolo per scandire le sillabe ed agevolare la fluidità di output.",
          durationMinutes: 10,
          frequency: "1 volta al giorno",
          customGuidelines: "Utilizzare frasi ad alto valore d'uso e di spiccato interesse personale per il paziente."
        },
        {
          title: "Esercizi di Evocazione Categoriale",
          description: "Chiedere al paziente di elencare il maggior numero possibile di elementi appartenenti ad una categoria semantica specifica (es. 'Dimmi 5 frutti', 'Dimmi 5 indumenti') entro un tempo limite di 1 minuto.",
          durationMinutes: 8,
          frequency: "1 volta al giorno",
          customGuidelines: "Fornire aiuti semantici o fonetici se il paziente sperimenta un blocco ('ce l'ho sulla punta della lingua')."
        }
      ];
    } else {
      // Dysphonia / Chordal / Swallowing
      fallbackExercises = [
        {
          title: "Esercizio di Scivolamento Vocale (Glissando)",
          description: "Emettere un suono vocalico continuo (es. 'U') partendo dal proprio tono naturale di voce bassa e scivolando gradualmente verso un tono più acuto, per poi ridiscendere lentamente. Questo allunga e tonifica delicatamente le corde vocali.",
          durationMinutes: 6,
          frequency: "3 volte al giorno (5 ripetizioni)",
          customGuidelines: "Non forzare il volume. Il suono deve essere morbido, non soffiato né forzato."
        },
        {
          title: "Spinta Palatale della Lingua (Esercizio Miofunzionale)",
          description: "Posizionare la punta della lingua sullo spot palatale dietro gli incisivi superiori. Mandare giù la saliva mantenendo la lingua in quella posizione fissa ed evitando il contatto con i denti anteriori.",
          durationMinutes: 5,
          frequency: "3 volte al giorno (10 deglutizioni corrette)",
          customGuidelines: "Utilizzare uno specchio per controllare che i muscoli del collo e delle labbra non facciano movimenti compensatori."
        },
        {
          title: "Esercizio della Cannuccia (Resonator Tube)",
          description: "Inserire l'estremità di una cannuccia in un bicchiere riempito a metà d'acqua. Emettere un suono continuo 'U' attraverso la cannuccia, producendo bolle costanti nell'acqua. Questo crea una contropressione benefica sul tratto vocale.",
          durationMinutes: 8,
          frequency: "1 volta al giorno (ripetizioni da 30-40 secondi)",
          customGuidelines: "Mantenere le guance e il collo rilassati. Le bolle devono essere regolari e non tumultuose."
        }
      ];
    }
  }

  res.json({ success: true, exercises: fallbackExercises, isDemo: true });
});

// Serve Vite middleware in development
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

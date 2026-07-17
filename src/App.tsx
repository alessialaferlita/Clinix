import { useState, useEffect } from "react";
import { Specialist, Patient, Exercise, TherapyPlan, VasFeedback, AuditLog } from "./types";
import AuthScreen from "./components/AuthScreen";
import SpecialistDashboard from "./components/SpecialistDashboard";
import PatientSimulator from "./components/PatientSimulator";
import { Activity, RefreshCw } from "lucide-react";

export default function App() {
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [library, setLibrary] = useState<Exercise[]>([]);
  const [therapyPlans, setTherapyPlans] = useState<TherapyPlan[]>([]);
  const [vasFeedbacks, setVasFeedbacks] = useState<VasFeedback[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const [currentSpecialist, setCurrentSpecialist] = useState<Specialist | null>(null);
  const [viewMode, setViewMode] = useState<"auth" | "specialist" | "patient">("auth");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Sync state with server-side database on boot and after writes
  const refreshState = async () => {
    try {
      const res = await fetch("/api/data");
      if (!res.ok) {
        throw new Error("Errore nel caricamento del database.");
      }
      const data = await res.json();
      setSpecialists(data.specialists || []);
      setPatients(data.patients || []);
      setLibrary(data.library || []);
      setTherapyPlans(data.therapyPlans || []);
      setVasFeedbacks(data.vasFeedbacks || []);
      setAuditLogs(data.auditLogs || []);
      setError("");
    } catch (err: any) {
      setError(err.message || "Impossibile connettersi al server locale.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshState();
  }, []);

  // Login handler
  const handleLogin = (spec: Specialist) => {
    setCurrentSpecialist(spec);
    setViewMode("specialist");
  };

  const handleLogout = () => {
    setCurrentSpecialist(null);
    setViewMode("auth");
  };

  // Create Patient API handler
  const handleAddPatient = async (patientData: any) => {
    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patientData)
      });
      if (!res.ok) throw new Error("Errore nella registrazione del paziente.");
      await refreshState();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Add Exercise Template API handler
  const handleAddExercise = async (exerciseData: any) => {
    try {
      const res = await fetch("/api/exercises", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exerciseData)
      });
      if (!res.ok) throw new Error("Errore nella creazione dell'esercizio.");
      await refreshState();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Update or Save Therapy Plan API handler
  const handleSavePlan = async (planData: any) => {
    try {
      const res = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(planData)
      });
      if (!res.ok) throw new Error("Errore nel salvataggio del piano riabilitativo.");
      await refreshState();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Submit Patient VAS Pain Feedback API handler
  const handleAddFeedback = async (feedbackData: any) => {
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(feedbackData)
      });
      if (!res.ok) throw new Error("Errore nell'invio del riscontro clinico.");
      await refreshState();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Checking if actual Gemini API key is active or default is used
  const isDemoMode = !process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "MY_GEMINI_API_KEY";

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center p-3.5 bg-blue-600 rounded-2xl text-white shadow-md animate-pulse">
            <Activity className="h-8 w-8" />
          </div>
          <p className="text-sm font-semibold text-slate-700 flex items-center gap-2 justify-center">
            <RefreshCw className="h-4 w-4 animate-spin text-blue-500" />
            Caricamento portale clinico H-Care Connect...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-6">
        <div className="max-w-md w-full bg-white p-6 rounded-2xl shadow-xl border border-red-100 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto text-xl font-bold">
            ⚠️
          </div>
          <h3 className="text-lg font-bold text-slate-900">Errore di Connessione</h3>
          <p className="text-xs text-slate-500 leading-relaxed">{error}</p>
          <button
            onClick={() => { setLoading(true); refreshState(); }}
            className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold cursor-pointer"
          >
            Riprova Connessione
          </button>
        </div>
      </div>
    );
  }

  // Application Routing Switches
  switch (viewMode) {
    case "auth":
      return (
        <AuthScreen 
          specialists={specialists} 
          onLogin={handleLogin} 
          onSkipToPatient={() => setViewMode("patient")}
        />
      );
    case "specialist":
      return currentSpecialist ? (
        <SpecialistDashboard
          specialist={currentSpecialist}
          patients={patients}
          library={library}
          therapyPlans={therapyPlans}
          vasFeedbacks={vasFeedbacks}
          auditLogs={auditLogs}
          onAddPatient={handleAddPatient}
          onAddExercise={handleAddExercise}
          onSavePlan={handleSavePlan}
          onLogout={handleLogout}
          onGoToPatientSim={() => setViewMode("patient")}
          isDemoMode={isDemoMode}
        />
      ) : (
        <AuthScreen 
          specialists={specialists} 
          onLogin={handleLogin} 
          onSkipToPatient={() => setViewMode("patient")}
        />
      );
    case "patient":
      return (
        <PatientSimulator
          patients={patients}
          therapyPlans={therapyPlans}
          vasFeedbacks={vasFeedbacks}
          onAddFeedback={handleAddFeedback}
          onBackToPortal={() => setViewMode(currentSpecialist ? "specialist" : "auth")}
        />
      );
    default:
      return (
        <AuthScreen 
          specialists={specialists} 
          onLogin={handleLogin} 
          onSkipToPatient={() => setViewMode("patient")}
        />
      );
  }
}

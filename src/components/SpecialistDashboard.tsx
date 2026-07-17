import React, { useState, useEffect } from "react";
import { Specialist, Patient, Exercise, TherapyPlan, VasFeedback, AuditLog, PlanExercise } from "../types";
import { 
  Users, BookOpen, ShieldCheck, Activity, Plus, Search, FileText, 
  Sparkles, Check, AlertTriangle, LogOut, ChevronRight, Clock, PlusCircle, 
  Info, Shield, User, RefreshCw, ThumbsUp, Calendar, Heart
} from "lucide-react";

interface SpecialistDashboardProps {
  specialist: Specialist;
  patients: Patient[];
  library: Exercise[];
  therapyPlans: TherapyPlan[];
  vasFeedbacks: VasFeedback[];
  auditLogs: AuditLog[];
  onAddPatient: (patientData: any) => Promise<void>;
  onAddExercise: (exerciseData: any) => Promise<void>;
  onSavePlan: (planData: any) => Promise<void>;
  onLogout: () => void;
  onGoToPatientSim: () => void;
  isDemoMode: boolean;
}

export default function SpecialistDashboard({
  specialist,
  patients,
  library,
  therapyPlans,
  vasFeedbacks,
  auditLogs,
  onAddPatient,
  onAddExercise,
  onSavePlan,
  onLogout,
  onGoToPatientSim,
  isDemoMode
}: SpecialistDashboardProps) {
  // Tabs
  const [activeTab, setActiveTab] = useState<"patients" | "library" | "gdpr">("patients");

  // Filter and search states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);

  // New Patient Form
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [newPatientName, setNewPatientName] = useState("");
  const [newPatientEmail, setNewPatientEmail] = useState("");
  const [newPatientPhone, setNewPatientPhone] = useState("");
  const [newPatientAge, setNewPatientAge] = useState(40);
  const [newPatientDiagnosis, setNewPatientDiagnosis] = useState("");
  const [newPatientType, setNewPatientType] = useState<"fisioterapia" | "logopedia">(specialist.role);

  // New Exercise Form
  const [showAddExercise, setShowAddExercise] = useState(false);
  const [newExTitle, setNewExTitle] = useState("");
  const [newExDesc, setNewExDesc] = useState("");
  const [newExCategory, setNewExCategory] = useState<"fisioterapia" | "logopedia">(specialist.role);
  const [newExDuration, setNewExDuration] = useState(10);
  const [newExFrequency, setNewExFrequency] = useState("1 volta al giorno");

  // AI Plan Generation states
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiDraft, setAiDraft] = useState<PlanExercise[] | null>(null);
  const [hasEditedAiDraft, setHasEditedAiDraft] = useState(false);
  const [aiCustomContext, setAiCustomContext] = useState("");
  const [aiIsDemoResult, setAiIsDemoResult] = useState(false);
  const [aiError, setAiError] = useState("");

  const selectedPatient = patients.find(p => p.id === selectedPatientId);
  const selectedPlan = therapyPlans.find(p => p.patientId === selectedPatientId);
  const selectedFeedbacks = vasFeedbacks
    .filter(f => f.patientId === selectedPatientId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // Log audit accesses when viewing a patient cartella
  useEffect(() => {
    if (selectedPatientId) {
      fetch(`/api/patients/${selectedPatientId}/access-log`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          specialistName: specialist.name,
          specialistEmail: specialist.email
        })
      }).catch(err => console.error("Access log err:", err));
      
      // Reset AI Drafts when switching patients
      setAiDraft(null);
      setHasEditedAiDraft(false);
      setAiCustomContext("");
      setAiError("");
    }
  }, [selectedPatientId]);

  // Handle forms
  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientName || !newPatientEmail || !newPatientDiagnosis) return;
    try {
      await onAddPatient({
        name: newPatientName,
        email: newPatientEmail,
        phone: newPatientPhone,
        age: newPatientAge,
        therapyType: newPatientType,
        diagnosis: newPatientDiagnosis,
        specialistName: specialist.name,
        specialistEmail: specialist.email
      });
      // Reset
      setShowAddPatient(false);
      setNewPatientName("");
      setNewPatientEmail("");
      setNewPatientPhone("");
      setNewPatientDiagnosis("");
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExTitle || !newExDesc) return;
    try {
      await onAddExercise({
        title: newExTitle,
        description: newExDesc,
        category: newExCategory,
        durationMinutes: newExDuration,
        frequency: newExFrequency,
        specialistName: specialist.name,
        specialistEmail: specialist.email
      });
      setShowAddExercise(false);
      setNewExTitle("");
      setNewExDesc("");
    } catch (err) {
      console.error(err);
    }
  };

  // Generate Therapy Plan using server-side Gemini API
  const handleGenerateAiPlan = async () => {
    if (!selectedPatient) return;
    setAiGenerating(true);
    setAiError("");
    setAiDraft(null);
    setHasEditedAiDraft(false);

    try {
      const response = await fetch("/api/gemini/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: selectedPatient.id,
          diagnosis: selectedPatient.diagnosis,
          additionalContext: aiCustomContext,
          specialistName: specialist.name,
          specialistEmail: specialist.email
        })
      });
      const resData = await response.json();
      if (resData.success && Array.isArray(resData.exercises)) {
        setAiDraft(resData.exercises);
        setAiIsDemoResult(!!resData.isDemo);
      } else {
        setAiError(resData.error || "Errore nella generazione del piano.");
      }
    } catch (err) {
      setAiError("Connessione instabile o errore di configurazione server.");
      console.error(err);
    } finally {
      setAiGenerating(false);
    }
  };

  // Edit draft exercise fields directly
  const handleUpdateDraftExercise = (index: number, key: string, value: any) => {
    if (!aiDraft) return;
    const updated = [...aiDraft];
    updated[index] = { ...updated[index], [key]: value };
    setAiDraft(updated);
    setHasEditedAiDraft(true); // Flag to satisfy clinical interactive review requirement
  };

  // Approve AI-drafted plan or manually build
  const handleApproveAndSavePlan = async () => {
    if (!selectedPatient || !aiDraft) return;
    try {
      await onSavePlan({
        patientId: selectedPatient.id,
        exercises: aiDraft,
        updatedBy: specialist.name,
        isAiGenerated: true,
        isApprovedBySpecialist: true
      });
      setAiDraft(null);
      setAiCustomContext("");
      // Refresh page context through parent State updates
    } catch (err) {
      console.error(err);
    }
  };

  // Filter patients by search or spec role
  const filteredPatients = patients.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.diagnosis.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#F1F5F9] flex flex-col font-sans justify-between">
      
      {/* Clinician Platform Header */}
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-6 py-4 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-xl text-white shadow-md shadow-blue-500/10">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black tracking-tight text-slate-900">H-Care Connect</h1>
                <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200">
                  v1.2 Enterprise
                </span>
                {isDemoMode && (
                  <span className="text-[10px] font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                    <Info className="h-3 w-3" />
                    Demo Mode (AI)
                  </span>
                )}
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Portale Clinico di Monitoraggio e Terapie Generative</p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-3">
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2 flex items-center gap-2.5 text-xs shadow-xs">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <div className="text-slate-800 leading-tight">
                <span className="font-bold block text-slate-900">{specialist.name}</span>
                <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider mt-0.5">
                  {specialist.role === "fisioterapista" ? "Fisioterapista" : "Logopedista"} • {specialist.clinicName}
                </span>
              </div>
            </div>

            <button
              onClick={onGoToPatientSim}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm hover:shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <User className="h-4 w-4" />
              Simulatore Paziente
            </button>

            <button
              onClick={onLogout}
              className="p-2.5 hover:bg-slate-100 text-slate-500 hover:text-slate-900 rounded-xl border border-slate-200 transition-all cursor-pointer"
              title="Disconnetti"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>

        </div>
      </header>

      {/* Main Content Workspace */}
      <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col md:flex-row gap-6 p-6">
        
        {/* Navigation Sidebar */}
        <aside className="w-full md:w-64 shrink-0 flex flex-col gap-2.5">
          <button
            onClick={() => { setActiveTab("patients"); setSelectedPatientId(null); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "patients" 
                ? "bg-slate-900 text-white shadow-md shadow-slate-900/10" 
                : "text-slate-600 hover:bg-white hover:text-slate-900 border border-slate-200/40 bg-white/40 hover:shadow-sm"
            }`}
          >
            <Users className="h-4 w-4" />
            Gestione Pazienti
          </button>

          <button
            onClick={() => setActiveTab("library")}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "library" 
                ? "bg-slate-900 text-white shadow-md shadow-slate-900/10" 
                : "text-slate-600 hover:bg-white hover:text-slate-900 border border-slate-200/40 bg-white/40 hover:shadow-sm"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Libreria Esercizi
          </button>

          <button
            onClick={() => setActiveTab("gdpr")}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "gdpr" 
                ? "bg-slate-900 text-white shadow-md shadow-slate-900/10" 
                : "text-slate-600 hover:bg-white hover:text-slate-900 border border-slate-200/40 bg-white/40 hover:shadow-sm"
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            Registro GDPR Audit
          </button>

          {/* Quick Stats Widget */}
          <div className="bg-white rounded-2xl p-4.5 border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Rapporto Clinico</h3>
            
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">Pazienti</span>
                <span className="text-xl font-bold tracking-tight text-slate-800">{patients.length}</span>
              </div>
              <div className="bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">Libreria</span>
                <span className="text-xl font-bold tracking-tight text-slate-800">{library.length}</span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200/60 p-3 rounded-xl text-xs text-slate-600">
              <div className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-blue-600" />
                Data Protection
              </div>
              I dati sensibili sono cifrati a riposo e filtrati in base alla specializzazione medica di competenza.
            </div>
          </div>
        </aside>

        {/* Dynamic Workspace Panel */}
        <main className="flex-1 min-w-0 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          
          {/* TAB 1: PATIENTS MANAGEMENT */}
          {activeTab === "patients" && (
            <div className="h-full flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-slate-200/80 min-h-[500px]">
              
              {/* Left Column: Patients list */}
              <div className="w-full md:w-80 shrink-0 p-5 flex flex-col gap-4 bg-slate-50/70">
                <div className="flex items-center justify-between pb-1.5">
                  <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Cartelle Cliniche</h2>
                  <button
                    onClick={() => setShowAddPatient(true)}
                    className="px-3 py-1.5 bg-gradient-to-tr from-blue-600 to-indigo-500 text-white rounded-xl hover:shadow-md transition-all flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    Nuovo
                  </button>
                </div>

                {/* Search Bar */}
                <div className="relative">
                  <Search className="absolute left-3.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cerca paziente o diagnosi..."
                    className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl bg-white text-xs focus:outline-hidden focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 font-medium text-slate-800 transition-all placeholder:text-slate-400"
                  />
                </div>

                {/* Patients List Grid */}
                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[550px]">
                  {filteredPatients.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs font-medium bg-white rounded-xl border border-dashed border-slate-200">Nessun paziente trovato.</div>
                  ) : (
                    filteredPatients.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setSelectedPatientId(p.id)}
                        className={`w-full text-left p-4 rounded-xl border transition-all flex items-start justify-between cursor-pointer ${
                          selectedPatientId === p.id 
                            ? "bg-white border-blue-600 ring-2 ring-blue-600/10 shadow-md transform scale-[1.01]" 
                            : "bg-white hover:bg-slate-50 border-slate-200 shadow-xs hover:border-slate-300"
                        }`}
                      >
                        <div className="space-y-1 pr-2">
                          <span className="font-bold text-slate-900 block text-xs tracking-tight">{p.name}</span>
                          <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider font-mono">Età: {p.age} • Stato: {p.status}</span>
                          <span className="text-[10px] text-slate-500 block line-clamp-1 italic font-serif">"{p.diagnosis}"</span>
                        </div>
                        <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                          p.therapyType === "fisioterapia" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-purple-50 text-purple-700 border border-purple-100"
                        }`}>
                          {p.therapyType === "fisioterapia" ? "Fisiorx" : "Logorx"}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Right Column: Active Patient File View */}
              <div className="flex-1 p-6 overflow-y-auto space-y-6">
                {showAddPatient ? (
                  /* Form: Add Patient */
                  <form onSubmit={handleCreatePatient} className="space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">Registra Nuovo Fascicolo Paziente</h3>
                        <p className="text-xs text-slate-500">I dati saranno tutelati secondo le regole di confidenzialità clinica.</p>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => setShowAddPatient(false)}
                        className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
                      >
                        Annulla
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Nome e Cognome</label>
                        <input
                          type="text"
                          required
                          value={newPatientName}
                          onChange={(e) => setNewPatientName(e.target.value)}
                          placeholder="es. Mario Rossi"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-hidden"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Email del Paziente</label>
                        <input
                          type="email"
                          required
                          value={newPatientEmail}
                          onChange={(e) => setNewPatientEmail(e.target.value)}
                          placeholder="es. mario.rossi@gmail.com"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-hidden"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Telefono</label>
                        <input
                          type="text"
                          value={newPatientPhone}
                          onChange={(e) => setNewPatientPhone(e.target.value)}
                          placeholder="es. +39 333 ..."
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-hidden"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Età</label>
                        <input
                          type="number"
                          value={newPatientAge}
                          onChange={(e) => setNewPatientAge(Number(e.target.value))}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-hidden"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Disciplina Riabilitativa</label>
                        <div className="flex gap-4">
                          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                            <input
                              type="radio"
                              name="therapyType"
                              checked={newPatientType === "fisioterapia"}
                              onChange={() => setNewPatientType("fisioterapia")}
                              className="accent-blue-600"
                            />
                            Fisioterapia (Riabilitazione motoria)
                          </label>
                          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                            <input
                              type="radio"
                              name="therapyType"
                              checked={newPatientType === "logopedia"}
                              onChange={() => setNewPatientType("logopedia")}
                              className="accent-blue-600"
                            />
                            Logopedia (Riabilitazione del linguaggio)
                          </label>
                        </div>
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Diagnosi Clinica / Anamnesi</label>
                        <textarea
                          required
                          rows={3}
                          value={newPatientDiagnosis}
                          onChange={(e) => setNewPatientDiagnosis(e.target.value)}
                          placeholder="es. Riabilitazione a seguito di trauma cranico, deficit di deambulazione e instabilità dell'equilibrio lombare..."
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-hidden"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer"
                    >
                      Salva Fascicolo Paziente
                    </button>
                  </form>
                ) : selectedPatient ? (
                  /* Detail View of Selected Patient */
                  <div className="space-y-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-100 pb-4 gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-sm bg-blue-50 text-blue-700 border border-blue-100">
                            Fascicolo ID: {selectedPatient.id}
                          </span>
                          <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-sm ${
                            selectedPatient.therapyType === "fisioterapia" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-purple-50 text-purple-700 border border-purple-100"
                          }`}>
                            {selectedPatient.therapyType === "fisioterapia" ? "Fisioterapia" : "Logopedia"}
                          </span>
                        </div>
                        <h2 className="text-2xl font-bold text-slate-900 mt-1">{selectedPatient.name}</h2>
                        <p className="text-xs text-slate-500">Iscritto il: {selectedPatient.startDate} • Stato: <strong className="text-slate-800">{selectedPatient.status}</strong></p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={selectedPatient.status}
                          onChange={(e) => {
                            fetch(`/api/patients/${selectedPatient.id}`, {
                              method: "PUT",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                status: e.target.value,
                                specialistName: specialist.name,
                                specialistEmail: specialist.email
                              })
                            }).then(() => window.location.reload());
                          }}
                          className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-800"
                        >
                          <option value="attivo">Attivo</option>
                          <option value="completato">Completato</option>
                          <option value="sospeso">Sospeso</option>
                        </select>
                      </div>
                    </div>

                    {/* Diagnostics card */}
                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80">
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-blue-600" />
                        Diagnosi Clinica Strutturata
                      </h4>
                      <p className="text-xs leading-relaxed text-slate-700 font-sans">{selectedPatient.diagnosis}</p>
                      <div className="mt-3 pt-3 border-t border-slate-200/50 grid grid-cols-2 gap-4 text-[11px] text-slate-500">
                        <span>Email: <strong className="text-slate-800">{selectedPatient.email}</strong></span>
                        <span>Telefono: <strong className="text-slate-800">{selectedPatient.phone || "N/A"}</strong></span>
                      </div>
                    </div>

                    {/* Therapy Plan Block */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                          Piano Riabilitativo Assegnato
                        </h3>
                        
                        {/* Gemini Plan trigger */}
                        <button
                          onClick={handleGenerateAiPlan}
                          disabled={aiGenerating}
                          className="px-3.5 py-1.5 bg-yellow-500 hover:bg-yellow-600 disabled:opacity-50 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs border border-yellow-400"
                        >
                          <Sparkles className="h-4 w-4 fill-slate-950" />
                          {aiGenerating ? "Analisi clinica AI..." : "Genera Piano con AI"}
                        </button>
                      </div>

                      {/* Loading status */}
                      {aiGenerating && (
                        <div className="bg-amber-50/50 border border-amber-200 rounded-2xl p-8 text-center space-y-3">
                          <RefreshCw className="h-8 w-8 text-amber-500 animate-spin mx-auto" />
                          <div className="text-xs text-amber-900 space-y-1">
                            <span className="font-semibold block">🧠 Consultazione Clinica Gemini in corso...</span>
                            <p className="max-w-md mx-auto text-slate-500">Generazione di esercizi fisici posturali o miofunzionali adatti a: <strong className="text-slate-700">"{selectedPatient.diagnosis.substring(0, 40)}..."</strong></p>
                          </div>
                        </div>
                      )}

                      {aiError && (
                        <div className="bg-red-50 border border-red-200 p-4 rounded-xl text-xs text-red-700">
                          ⚠️ {aiError}
                        </div>
                      )}

                      {/* AI Plan Review Draft Section (Compliance with EU AI Act) */}
                      {aiDraft && (
                        <div className="border-2 border-yellow-500 bg-amber-50/30 rounded-2xl p-5 space-y-4 shadow-sm relative">
                          <div className="absolute top-4 right-4 bg-yellow-500 text-slate-950 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm">
                            Bozza AI Generata
                          </div>
                          
                          <div className="flex items-start gap-2 text-amber-900">
                            <AlertTriangle className="h-5 w-5 text-yellow-500 shrink-0 mt-0.5" />
                            <div>
                              <span className="text-xs font-bold uppercase tracking-wider block">⚠️ Conforme a EU AI Act (Art. 14 - Supervisione Umana)</span>
                              <p className="text-[11px] text-slate-600 leading-relaxed">
                                I contenuti qui sotto sono una proposta generata dal modello <strong>Gemini-3.5-Flash</strong>. Lo specialista clinico <strong>deve obbligatoriamente rivedere</strong>, modificare se necessario, e validare manualmente gli esercizi prima di procedere all'invio finale al paziente.
                              </p>
                            </div>
                          </div>

                          {/* Exercise edits list */}
                          <div className="space-y-3 pt-2">
                            {aiDraft.map((ex, idx) => (
                              <div key={idx} className="bg-white p-4 rounded-xl border border-amber-200/60 space-y-2">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-[10px] font-bold text-slate-500 uppercase">Titolo Esercizio</label>
                                    <input
                                      type="text"
                                      value={ex.title}
                                      onChange={(e) => handleUpdateDraftExercise(idx, "title", e.target.value)}
                                      className="w-full font-bold text-slate-950 border-b border-slate-200 py-1 focus:outline-hidden text-xs"
                                    />
                                  </div>
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <label className="block text-[10px] font-bold text-slate-500 uppercase">Minuti</label>
                                      <input
                                        type="number"
                                        value={ex.durationMinutes}
                                        onChange={(e) => handleUpdateDraftExercise(idx, "durationMinutes", Number(e.target.value))}
                                        className="w-full text-slate-700 border-b border-slate-200 py-1 focus:outline-hidden text-xs"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-bold text-slate-500 uppercase">Frequenza</label>
                                      <input
                                        type="text"
                                        value={ex.frequency}
                                        onChange={(e) => handleUpdateDraftExercise(idx, "frequency", e.target.value)}
                                        className="w-full text-slate-700 border-b border-slate-200 py-1 focus:outline-hidden text-xs"
                                      />
                                    </div>
                                  </div>
                                </div>
                                
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-500 uppercase">Descrizione Clinica</label>
                                  <textarea
                                    value={ex.description}
                                    rows={2}
                                    onChange={(e) => handleUpdateDraftExercise(idx, "description", e.target.value)}
                                    className="w-full text-xs text-slate-600 border border-slate-100 rounded-lg p-2 focus:outline-hidden bg-slate-50"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[10px] font-bold text-slate-500 uppercase">Direttive di Sicurezza / Precauzioni Custom</label>
                                  <input
                                    type="text"
                                    value={ex.customGuidelines || ""}
                                    onChange={(e) => handleUpdateDraftExercise(idx, "customGuidelines", e.target.value)}
                                    placeholder="Aggiungi linee guida precauzionali..."
                                    className="w-full text-xs text-amber-700 border border-amber-100 bg-amber-50/50 rounded-lg p-2 focus:outline-hidden"
                                  />
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="flex justify-end gap-2.5 pt-2">
                            <button
                              type="button"
                              onClick={() => setAiDraft(null)}
                              className="px-4 py-2 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
                            >
                              Scarta Bozza
                            </button>
                            <button
                              type="button"
                              onClick={handleApproveAndSavePlan}
                              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="h-4 w-4" />
                              Valida, Approva e Invia al Paziente
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Custom contextual instructions input for AI */}
                      {!aiDraft && !aiGenerating && (
                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs flex gap-2">
                          <input
                            type="text"
                            value={aiCustomContext}
                            onChange={(e) => setAiCustomContext(e.target.value)}
                            placeholder="Indicazioni opzionali per l'AI (es: 'Focus su mobilizzazione gomito, no sforzi intensi')"
                            className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800"
                          />
                        </div>
                      )}

                      {/* Existing therapy plan display */}
                      {!aiDraft && (
                        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                          <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex justify-between items-center text-xs">
                            <span className="text-slate-500">
                              Ultima revisione: <strong>{selectedPlan ? new Date(selectedPlan.updatedAt).toLocaleDateString("it-IT") : "Nessuna"}</strong>
                            </span>
                            <span className="text-slate-500">
                              Redatto da: <strong>{selectedPlan ? selectedPlan.updatedBy : "N/A"}</strong>
                            </span>
                          </div>

                          {!selectedPlan || selectedPlan.exercises.length === 0 ? (
                            <div className="p-8 text-center text-slate-400 text-xs">
                              <Info className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                              Nessun esercizio terapeutico assegnato a questo paziente.
                              <p className="text-[11px] text-slate-400 mt-1">Usa l'assistente AI Gemini sopra per suggerire un programma in un click, o aggiungi template.</p>
                            </div>
                          ) : (
                            <div className="divide-y divide-slate-100">
                              {selectedPlan.exercises.map((ex, i) => (
                                <div key={ex.exerciseId || i} className="p-4 space-y-2">
                                  <div className="flex justify-between">
                                    <h4 className="text-xs font-bold text-slate-900">{ex.title}</h4>
                                    <span className="text-[10px] text-slate-500 font-mono bg-slate-100 px-2 py-0.5 rounded-full">{ex.durationMinutes} Minuti • {ex.frequency}</span>
                                  </div>
                                  <p className="text-[11px] leading-relaxed text-slate-600">{ex.description}</p>
                                  {ex.customGuidelines && (
                                    <div className="bg-amber-50 border border-amber-100/60 p-2.5 rounded-lg text-[10px] text-amber-800 leading-relaxed">
                                      <strong className="block mb-0.5">Note Cliniche di Sicurezza:</strong>
                                      {ex.customGuidelines}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Patient feedback timeline (VAS Scale Monitor) */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                        Cronologia Monitoraggio Dolore (Scala VAS)
                      </h3>

                      {selectedFeedbacks.length === 0 ? (
                        <div className="p-6 bg-slate-50 rounded-xl border border-slate-100 text-center text-slate-400 text-xs">
                          Nessun feedback registrato dal paziente su questi esercizi.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {selectedFeedbacks.map((fb) => (
                            <div key={fb.id} className="bg-white border border-slate-100 p-4 rounded-xl shadow-xs flex justify-between gap-4">
                              <div className="space-y-1">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                                  <span>{fb.exerciseTitle}</span>
                                </div>
                                <p className="text-xs text-slate-600">"{fb.feedbackText || "Nessun commento fornito"}"</p>
                                <div className="flex items-center gap-3 text-[10px] text-slate-400 pt-1 font-mono">
                                  <span>Completato in: {fb.durationCompleted} min</span>
                                  <span>•</span>
                                  <span>Data: {new Date(fb.timestamp).toLocaleString("it-IT")}</span>
                                </div>
                              </div>

                              <div className="shrink-0 flex flex-col items-center justify-center">
                                <span className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${
                                  fb.vasScore >= 7 ? "bg-red-50 text-red-700 border border-red-100" :
                                  fb.vasScore >= 4 ? "bg-amber-50 text-amber-700 border border-amber-100" :
                                  "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                }`}>
                                  {fb.vasScore}
                                </span>
                                <span className="text-[9px] text-slate-400 font-mono mt-1 font-bold">VAS</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                  </div>
                ) : (
                  /* Standard Empty State when no patient is selected */
                  <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400">
                    <Users className="h-12 w-12 text-slate-300 mb-3" />
                    <h3 className="text-sm font-bold text-slate-700">Seleziona un Paziente</h3>
                    <p className="text-xs text-slate-500 max-w-sm mt-1">Scegli una cartella clinica dalla colonna sinistra per vederne i dettagli clinici, prescrivere terapie ed avviare la generazione AI.</p>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 2: EXERCISE TEMPLATE LIBRARY */}
          {activeTab === "library" && (
            <div className="p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Libreria Template Esercizi</h2>
                  <p className="text-xs text-slate-500">Catalogo degli esercizi pronti da prescrivere ai pazienti.</p>
                </div>
                <button
                  onClick={() => setShowAddExercise(true)}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <PlusCircle className="h-4 w-4" />
                  Nuovo Template
                </button>
              </div>

              {showAddExercise && (
                <form onSubmit={handleCreateExercise} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Inserisci Nuovo Template Esercizio</h3>
                    <button type="button" onClick={() => setShowAddExercise(false)} className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer">Annulla</button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Titolo Esercizio</label>
                      <input
                        type="text"
                        required
                        value={newExTitle}
                        onChange={(e) => setNewExTitle(e.target.value)}
                        placeholder="es. Esercizio di Estensione Lombare"
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Frequenza Consigliata</label>
                      <input
                        type="text"
                        required
                        value={newExFrequency}
                        onChange={(e) => setNewExFrequency(e.target.value)}
                        placeholder="es. 1 volta al giorno (10 rep x 3 serie)"
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Durata Consigliata (Minuti)</label>
                      <input
                        type="number"
                        value={newExDuration}
                        onChange={(e) => setNewExDuration(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Categoria Clinica</label>
                      <select
                        value={newExCategory}
                        onChange={(e: any) => setNewExCategory(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-hidden text-slate-800"
                      >
                        <option value="fisioterapia">Fisioterapia</option>
                        <option value="logopedia">Logopedia</option>
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Descrizione Dettagliata per il Paziente</label>
                      <textarea
                        required
                        rows={3}
                        value={newExDesc}
                        onChange={(e) => setNewExDesc(e.target.value)}
                        placeholder="Fornisci istruzioni passo-passo chiare e comprensibili per l'esecuzione a domicilio..."
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Salva Template Esercizio
                  </button>
                </form>
              )}

              {/* Grid representation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {library.map((ex) => (
                  <div key={ex.id} className="bg-white p-4 border border-slate-200 rounded-xl space-y-2 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-sm ${
                          ex.category === "fisioterapia" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-purple-50 text-purple-700 border border-purple-100"
                        }`}>
                          {ex.category === "fisioterapia" ? "Fisioterapia" : "Logopedia"}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">{ex.durationMinutes} min</span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">{ex.title}</h4>
                      <p className="text-xs text-slate-600 leading-relaxed font-sans mt-1">{ex.description}</p>
                    </div>
                    
                    <div className="pt-3 border-t border-slate-100 mt-2 text-[10px] text-slate-400 flex justify-between items-center">
                      <span>Frequenza: <strong>{ex.frequency}</strong></span>
                      <span>ID: {ex.id}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: GDPR AUDIT LOG (REGISTRO ACCESSI) */}
          {activeTab === "gdpr" && (
            <div className="p-6 space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-blue-600" />
                  Registro Audit di Controllo GDPR
                </h2>
                <p className="text-xs text-slate-500">
                  Registro immutabile a norma del Regolamento UE 2016/679. Traccia ogni lettura dei dati anagrafici e cartelle cliniche dei pazienti.
                </p>
              </div>

              {/* Informative text */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 text-xs text-slate-600 flex items-start gap-2.5">
                <Shield className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold block text-slate-800">Conformità alla Minimizzazione e Tracciabilità</span>
                  Questo log traccia in tempo reale gli indirizzi IP e l'identità del clinico per prevenire accessi abusivi a dati sanitari sensibili. I log non sono eliminabili e garantiscono l'integrità dei dati personali (Data Integrity).
                </div>
              </div>

              {/* Logs table list */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 grid grid-cols-4 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <span>Data & Ora</span>
                  <span>Operatore Clinico</span>
                  <span>Azione Eseguita</span>
                  <span>Paziente Interessato</span>
                </div>
                
                <div className="divide-y divide-slate-100 max-h-[400px] overflow-y-auto">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="px-4 py-3.5 grid grid-cols-4 text-xs hover:bg-slate-50/50 transition-all font-mono">
                      <div className="text-slate-500 text-[10px]">
                        {new Date(log.timestamp).toLocaleString("it-IT")}
                      </div>
                      <div className="text-slate-800">
                        <span className="font-semibold block">{log.specialistName}</span>
                        <span className="text-[9px] text-slate-400">{log.specialistEmail}</span>
                      </div>
                      <div className="text-slate-700">
                        <span className="inline-flex items-center gap-1 font-semibold text-blue-700 bg-blue-50/70 border border-blue-100 px-1.5 py-0.5 rounded-sm text-[10px]">
                          {log.action}
                        </span>
                        <span className="text-[9px] text-slate-400 block mt-1 leading-relaxed">{log.details}</span>
                      </div>
                      <div className="text-slate-900 font-semibold flex items-center gap-1 text-[11px]">
                        {log.patientName}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

        </main>

      </div>

      <footer className="bg-slate-900 text-slate-400 h-10 px-6 flex items-center justify-between text-[10px] uppercase tracking-widest font-bold font-mono border-t border-slate-800 shrink-0 w-full">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>H-Care Connect Portal v1.2 • Connessione Sicura SSL</span>
        </div>
        <div>
          <span>Stato: Online • GDPR UE 2016/679</span>
        </div>
      </footer>

    </div>
  );
}

import React, { useState, useEffect } from "react";
import { Patient, TherapyPlan, VasFeedback, PlanExercise } from "../types";
import { 
  Play, Pause, RotateCcw, CheckCircle, ArrowLeft, Clock, Info, 
  Heart, AlertCircle, Calendar, Smile, AlertTriangle, HelpCircle, Flame, Star
} from "lucide-react";

interface PatientSimulatorProps {
  patients: Patient[];
  therapyPlans: TherapyPlan[];
  vasFeedbacks: VasFeedback[];
  onAddFeedback: (feedback: {
    patientId: string;
    exerciseId: string;
    exerciseTitle: string;
    vasScore: number;
    feedbackText: string;
    durationCompleted: number;
  }) => Promise<void>;
  onBackToPortal: () => void;
}

export default function PatientSimulator({
  patients,
  therapyPlans,
  vasFeedbacks,
  onAddFeedback,
  onBackToPortal
}: PatientSimulatorProps) {
  // Set default simulated patient
  const [activePatientId, setActivePatientId] = useState<string>(patients[0]?.id || "");
  const [activeExercise, setActiveExercise] = useState<PlanExercise | null>(null);
  
  // Timer states
  const [timeLeft, setTimeLeft] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [totalDuration, setTotalDuration] = useState(0);

  // Completion / VAS states
  const [showVasScreen, setShowVasScreen] = useState(false);
  const [vasScore, setVasScore] = useState(3);
  const [feedbackText, setFeedbackText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const activePatient = patients.find((p) => p.id === activePatientId);
  const activePlan = therapyPlans.find((p) => p.patientId === activePatientId);
  const patientFeedbacks = vasFeedbacks
    .filter((f) => f.patientId === activePatientId)
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  // Handle countdown timer
  useEffect(() => {
    let interval: any = null;
    if (timerRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && timerRunning) {
      setTimerRunning(false);
      handleExerciseCompletion();
    }
    return () => clearInterval(interval);
  }, [timerRunning, timeLeft]);

  const handleStartExercise = (exercise: PlanExercise) => {
    setActiveExercise(exercise);
    setTimeLeft(exercise.durationMinutes * 60);
    setTotalDuration(exercise.durationMinutes);
    setTimerRunning(true);
    setShowVasScreen(false);
    setSuccessMsg("");
  };

  const handleExerciseCompletion = () => {
    setTimerRunning(false);
    setShowVasScreen(true);
    setVasScore(3);
    setFeedbackText("");
  };

  const submitFeedback = async () => {
    if (!activePatient || !activeExercise) return;
    setSubmitting(true);
    try {
      const minutesCompleted = Math.ceil((totalDuration * 60 - timeLeft) / 60) || 1;
      await onAddFeedback({
        patientId: activePatient.id,
        exerciseId: activeExercise.exerciseId,
        exerciseTitle: activeExercise.title,
        vasScore,
        feedbackText,
        durationCompleted: minutesCompleted
      });
      setSuccessMsg("Esercizio completato con successo! Il tuo terapista è stato notificato.");
      setShowVasScreen(false);
      setActiveExercise(null);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  // Helper to format remaining time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Helper for pain visual scale details
  const getVasDetails = (score: number) => {
    if (score === 0) return { label: "Nessun Dolore", color: "text-emerald-600 bg-emerald-50 border-emerald-100", bgSlider: "bg-emerald-500", icon: "😊" };
    if (score <= 2) return { label: "Lieve fastidio", color: "text-green-600 bg-green-50 border-green-100", bgSlider: "bg-green-500", icon: "🙂" };
    if (score <= 4) return { label: "Dolore moderato", color: "text-yellow-600 bg-yellow-50 border-yellow-100", bgSlider: "bg-yellow-500", icon: "😐" };
    if (score <= 6) return { label: "Dolore forte", color: "text-orange-600 bg-orange-50 border-orange-100", bgSlider: "bg-orange-500", icon: "😟" };
    if (score <= 8) return { label: "Dolore severo", color: "text-red-600 bg-red-50 border-red-100", bgSlider: "bg-red-500", icon: "😫" };
    return { label: "Dolore insopportabile", color: "text-purple-700 bg-purple-50 border-purple-100", bgSlider: "bg-purple-600", icon: "😭" };
  };

  const vasDetails = getVasDetails(vasScore);

  // SVG Custom Line Chart generator
  const renderVasChart = () => {
    if (patientFeedbacks.length < 2) {
      return (
        <div className="h-44 bg-slate-50 border border-slate-100 rounded-xl flex flex-col items-center justify-center p-4 text-center">
          <Info className="h-6 w-6 text-slate-400 mb-2" />
          <p className="text-xs font-medium text-slate-500">I dati storici appariranno qui dopo che avrai completato almeno 2 esercizi.</p>
        </div>
      );
    }

    const width = 500;
    const height = 150;
    const padding = 25;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    const maxVAS = 10;
    const pointsCount = patientFeedbacks.length;

    // Coordinate calculation
    const points = patientFeedbacks.map((item, index) => {
      const x = padding + (index / (pointsCount - 1)) * chartWidth;
      const y = padding + chartHeight - (item.vasScore / maxVAS) * chartHeight;
      return { x, y, score: item.vasScore, label: item.exerciseTitle.substring(0, 10) + "..." };
    });

    // Create Path SVG d attribute
    let pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < pointsCount; i++) {
      pathD += ` L ${points[i].x} ${points[i].y}`;
    }

    // Create Gradient area path
    const areaD = `${pathD} L ${points[pointsCount - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

    return (
      <div className="bg-white p-4 border border-slate-100 rounded-xl shadow-xs">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-blue-500" />
          Andamento Clinico del Dolore (Scala VAS)
        </h4>
        <div className="relative">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
            <defs>
              <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#ef4444" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {[0, 2.5, 5, 7.5, 10].map((val, i) => {
              const y = padding + chartHeight - (val / maxVAS) * chartHeight;
              return (
                <g key={i}>
                  <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="#f1f5f9" strokeWidth="1" />
                  <text x={padding - 6} y={y + 3} fill="#94a3b8" fontSize="8" textAnchor="end">{val}</text>
                </g>
              );
            })}

            {/* Area under the curve */}
            <path d={areaD} fill="url(#chartGrad)" />

            {/* Main trend line */}
            <path d={pathD} fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />

            {/* Data points */}
            {points.map((p, i) => (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r="4" fill="#ffffff" stroke="#ef4444" strokeWidth="2" />
                <circle cx={p.x} cy={p.y} r="1.5" fill="#ef4444" />
                {/* Labels */}
                <text x={p.x} y={p.y - 8} fill="#0f172a" fontSize="8" fontWeight="bold" textAnchor="middle">VAS {p.score}</text>
                <text x={p.x} y={height - 6} fill="#94a3b8" fontSize="7" textAnchor="middle">{i + 1}° es.</text>
              </g>
            ))}
          </svg>
        </div>
        <div className="flex justify-between mt-2 text-[10px] text-slate-400">
          <span>Inizio Trattamento</span>
          <span>Esercizi completati ({pointsCount})</span>
          <span>Recente</span>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex justify-center">
      <div className="w-full max-w-md bg-slate-950 flex flex-col shadow-2xl relative border-x border-slate-800">
        
        {/* Mobile Header */}
        <header className="px-4 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between sticky top-0 z-10">
          <button 
            onClick={onBackToPortal}
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          
          <div className="text-center flex-1 mx-2">
            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">Vista Paziente Domiciliare</span>
            <select
              value={activePatientId}
              onChange={(e) => {
                setActivePatientId(e.target.value);
                setActiveExercise(null);
                setTimerRunning(false);
                setShowVasScreen(false);
                setSuccessMsg("");
              }}
              className="bg-transparent text-sm font-bold text-white focus:outline-hidden text-center cursor-pointer max-w-xs"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id} className="bg-slate-900 text-slate-200 text-left">
                  {p.name} ({p.therapyType === "fisioterapia" ? "Fisiorx" : "Logorx"})
                </option>
              ))}
            </select>
          </div>

          <div className="w-8 h-8 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center font-bold text-xs uppercase border border-blue-500/30">
            {activePatient?.name.substring(0, 2)}
          </div>
        </header>

        {/* Scrollable Container */}
        <main className="flex-1 overflow-y-auto px-4 py-5 space-y-5 pb-20">
          {successMsg && (
            <div className="bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs rounded-xl p-3.5 flex items-start gap-2.5">
              <CheckCircle className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block">Ottimo lavoro!</span>
                {successMsg}
              </div>
            </div>
          )}

          {/* Diagnosis & Program Overview */}
          <section className="bg-slate-900/60 rounded-2xl p-4 border border-slate-800">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
              <Heart className="h-3.5 w-3.5 text-rose-500" />
              La Tua Cartella Riabilitativa
            </h3>
            <p className="text-lg font-bold text-white mb-2">{activePatient?.name}</p>
            <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800 text-xs space-y-2">
              <div>
                <span className="text-slate-500 block font-medium">Diagnosi Clinica:</span>
                <span className="text-slate-300 leading-relaxed font-sans">{activePatient?.diagnosis}</span>
              </div>
              <div className="flex justify-between items-center text-[11px] pt-1 border-t border-slate-900">
                <span className="text-slate-400">Terapia: <strong className="text-blue-400 uppercase">{activePatient?.therapyType}</strong></span>
                <span className="text-slate-400">Inizio: <strong>{activePatient?.startDate}</strong></span>
              </div>
            </div>
          </section>

          {/* Active Exercise Player */}
          {activeExercise && (
            <section className="bg-blue-950/40 border border-blue-800/80 rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">In Esecuzione</span>
                  <h4 className="text-lg font-bold text-white">{activeExercise.title}</h4>
                </div>
                <button 
                  onClick={() => {
                    setActiveExercise(null);
                    setTimerRunning(false);
                  }}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Annulla
                </button>
              </div>

              {/* Timer & Video Mockup */}
              <div className="bg-slate-950 rounded-xl p-6 border border-slate-800 flex flex-col items-center space-y-3 relative overflow-hidden">
                <div className="absolute inset-0 bg-radial from-blue-500/5 to-transparent opacity-50 pointer-events-none" />
                
                {/* Simulated Waveform / Video placeholder */}
                <div className="w-full h-12 flex items-center justify-center gap-1 mb-2">
                  {[1, 2, 3, 4, 5, 4, 3, 2, 1, 3, 5, 6, 4, 2, 3, 5].map((val, i) => (
                    <div 
                      key={i} 
                      className={`w-1 rounded-full ${timerRunning ? "bg-blue-500 animate-pulse" : "bg-slate-700"}`} 
                      style={{ 
                        height: `${val * 6}px`,
                        animationDelay: `${i * 100}ms`
                      }} 
                    />
                  ))}
                </div>

                <div className="text-4xl font-mono font-bold text-white tracking-widest">
                  {formatTime(timeLeft)}
                </div>
                <p className="text-[11px] text-slate-400">Durata programmata: {totalDuration} min</p>

                {/* Controls */}
                <div className="flex items-center gap-4 mt-2">
                  <button
                    onClick={() => {
                      setTimeLeft(totalDuration * 60);
                    }}
                    className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-300 transition-all cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setTimerRunning(!timerRunning)}
                    className="p-3 bg-blue-600 hover:bg-blue-500 text-white rounded-full transition-all shadow-md cursor-pointer"
                  >
                    {timerRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 fill-white ml-0.5" />}
                  </button>
                  <button
                    onClick={handleExerciseCompletion}
                    className="p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-all flex items-center gap-1 text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle className="h-4 w-4" />
                    Completa
                  </button>
                </div>
              </div>

              {/* Step instructions */}
              <div className="space-y-2">
                <div className="text-xs text-slate-300">
                  <span className="font-semibold block text-white mb-1">📋 Come fare:</span>
                  <p className="leading-relaxed text-slate-400">{activeExercise.description}</p>
                </div>
                {activeExercise.customGuidelines && (
                  <div className="bg-amber-950/40 border border-amber-900 p-3 rounded-xl text-xs text-amber-300 flex items-start gap-2">
                    <Info className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">💡 Note del Medico:</span>
                      {activeExercise.customGuidelines}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* VAS Pain Rating Screen */}
          {showVasScreen && activeExercise && (
            <section className="bg-slate-900 rounded-2xl p-5 border border-slate-800 space-y-4">
              <div className="text-center">
                <span className="text-xl font-bold block text-white">Valutazione Clinica del Dolore</span>
                <span className="text-xs text-slate-400">Seleziona l'intensità del dolore riscontrato durante l'esercizio:</span>
                <p className="mt-1 text-sm font-semibold text-blue-400">"{activeExercise.title}"</p>
              </div>

              {/* Slider VAS */}
              <div className="space-y-4 py-2">
                <div className="flex justify-between items-center px-2">
                  <span className="text-xs text-slate-500">Nessuno (0)</span>
                  <span className="text-xs text-slate-500">Insopportabile (10)</span>
                </div>
                
                <div className="px-2">
                  <input
                    type="range"
                    min="0"
                    max="10"
                    step="1"
                    value={vasScore}
                    onChange={(e) => setVasScore(Number(e.target.value))}
                    className="w-full h-2.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-red-500"
                  />
                </div>

                {/* Pain Descriptor */}
                <div className={`p-4 rounded-xl border text-center transition-all duration-300 ${vasDetails.color}`}>
                  <span className="text-3xl block mb-1">{vasDetails.icon}</span>
                  <span className="text-2xl font-mono font-bold block">VAS {vasScore}</span>
                  <span className="text-xs font-semibold uppercase tracking-wider">{vasDetails.label}</span>
                </div>
              </div>

              {/* Text feedback */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">Note di autovalutazione o fatiche riscontrate:</label>
                <textarea
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Es: Sentivo un po' di rigidità nei primi minuti ma è passata / Sforzo moderato..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                  rows={3}
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setShowVasScreen(false)}
                  className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-semibold text-slate-300 cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  onClick={submitFeedback}
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 rounded-xl text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Invio in corso..." : "Invia Riscontri Clinici"}
                </button>
              </div>
            </section>
          )}

          {/* Exercise Program Menu */}
          {!activeExercise && !showVasScreen && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-blue-400" />
                I Tuoi Esercizi Prescritti
              </h3>
              
              {!activePlan || activePlan.exercises.length === 0 ? (
                <div className="bg-slate-900 border border-dashed border-slate-800 rounded-2xl p-6 text-center text-slate-400">
                  <p className="text-sm font-medium">Nessun piano terapeutico attivo.</p>
                  <p className="text-xs text-slate-500 mt-1">Lo specialista deve prescriverti una sequenza terapeutica.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {activePlan.exercises.map((ex, i) => (
                    <div 
                      key={ex.exerciseId || i} 
                      className="bg-slate-900 rounded-2xl p-4 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-blue-400 bg-blue-950/60 border border-blue-900/40 px-1.5 py-0.5 rounded-sm mb-2">
                            <Clock className="h-2 w-2" />
                            {ex.durationMinutes} Minuti
                          </span>
                          <h4 className="text-sm font-bold text-white mb-1">{ex.title}</h4>
                          <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-3">{ex.description}</p>
                        </div>
                      </div>

                      {ex.customGuidelines && (
                        <div className="mb-3 bg-slate-950/80 px-3 py-2 rounded-lg border border-slate-800 text-[11px] text-amber-300/90 leading-relaxed">
                          <span className="font-bold text-amber-400 block mb-0.5">Note cliniche:</span>
                          {ex.customGuidelines}
                        </div>
                      )}

                      <button
                        onClick={() => handleStartExercise(ex)}
                        className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5 fill-white" />
                        Inizia Esercizio
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Historical recovery chart */}
          {!activeExercise && !showVasScreen && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Storico e Progressi di Recupero
              </h3>
              {renderVasChart()}

              {/* Feedbacks list */}
              {patientFeedbacks.length > 0 && (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {patientFeedbacks.slice().reverse().map((f) => (
                    <div key={f.id} className="bg-slate-900/40 border border-slate-800 rounded-xl p-3 text-xs flex justify-between gap-3">
                      <div className="space-y-1">
                        <span className="font-semibold text-white block">{f.exerciseTitle}</span>
                        <p className="text-slate-400 text-[11px] italic">"{f.feedbackText || "Nessun commento scritto"}"</p>
                        <span className="text-[10px] text-slate-500 font-mono block">
                          {new Date(f.timestamp).toLocaleDateString("it-IT", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                      <div className="shrink-0 flex flex-col items-center justify-center">
                        <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                          f.vasScore >= 7 ? "bg-red-950 text-red-400 border border-red-800" :
                          f.vasScore >= 4 ? "bg-amber-950 text-amber-400 border border-amber-800" :
                          "bg-emerald-950 text-emerald-400 border border-emerald-800"
                        }`}>
                          {f.vasScore}
                        </span>
                        <span className="text-[9px] text-slate-500 mt-1 uppercase font-semibold">VAS</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </main>

        {/* Footer simulation */}
        <footer className="absolute bottom-0 inset-x-0 bg-slate-900 border-t border-slate-800 px-4 py-2 text-center text-[10px] text-slate-500">
          H-Care Connect Patient App v1.0 • Connessione Protetta SSL • GDPR compliant
        </footer>
      </div>
    </div>
  );
}

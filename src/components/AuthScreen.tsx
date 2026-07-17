import React, { useState } from "react";
import { Specialist } from "../types";
import { Shield, Activity, Lock, Mail, ChevronRight, User } from "lucide-react";

interface AuthScreenProps {
  specialists: Specialist[];
  onLogin: (specialist: Specialist) => void;
  onSkipToPatient: () => void;
}

export default function AuthScreen({ specialists, onLogin, onSkipToPatient }: AuthScreenProps) {
  const [selectedSpecId, setSelectedSpecId] = useState(specialists[0]?.id || "");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const spec = specialists.find((s) => s.id === selectedSpecId);
    if (spec) {
      if (password.trim().length < 4) {
        setError("La password deve contenere almeno 4 caratteri.");
        return;
      }
      onLogin(spec);
    } else {
      setError("Seleziona uno specialista valido.");
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-50 via-slate-100 to-slate-200/60 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center p-3.5 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-2xl shadow-md shadow-blue-500/15 text-white mb-4">
          <Activity className="h-8 w-8" />
        </div>
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 font-sans">
          H-Care Connect
        </h2>
        <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Piattaforma Enterprise per Specialisti della Riabilitazione
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl shadow-slate-200/50 rounded-2xl sm:px-10 border border-slate-200/40">
          <div className="mb-6 bg-slate-50 border border-slate-200/60 rounded-xl p-4 text-xs text-slate-700 leading-relaxed">
            <span className="font-bold text-slate-900 block mb-1 flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-blue-600" />
              🔒 Accesso Clinico Sicuro (GDPR Compliant)
            </span>
            Ogni accesso, lettura dati e prescrizione terapeutica sarà registrato nel registro dei log di controllo (Audit Log) a norma di legge.
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="specialist" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Seleziona Profilo Clinico
              </label>
              <div className="relative rounded-xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="h-4 w-4" />
                </div>
                <select
                  id="specialist"
                  value={selectedSpecId}
                  onChange={(e) => {
                    setSelectedSpecId(e.target.value);
                    setError("");
                  }}
                  className="block w-full pl-10 pr-3 py-2.5 border border-slate-200/80 rounded-xl focus:outline-hidden focus:ring-4 focus:ring-blue-500/10 focus:border-blue-600 text-xs font-semibold text-slate-800 bg-white transition-all cursor-pointer"
                >
                  {specialists.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.role === "fisioterapista" ? "Fisioterapista" : "Logopedista"})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Password di Accesso
              </label>
              <div className="relative rounded-xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 border border-slate-200/80 rounded-xl focus:outline-hidden focus:ring-4 focus:ring-blue-500/10 focus:border-blue-600 text-xs font-semibold text-slate-800 bg-white transition-all"
                  placeholder="Inserisci password"
                />
              </div>
            </div>

            {error && (
              <div className="text-red-600 text-xs font-semibold bg-red-50/50 border border-red-100 p-2.5 rounded-xl flex items-center gap-1.5">
                ⚠️ {error}
              </div>
            )}

            <div>
              <button
                type="submit"
                className="w-full flex justify-center items-center py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/10 focus:outline-hidden focus:ring-4 focus:ring-blue-500/10 transition-all cursor-pointer"
              >
                Accedi al Portale Clinico
                <ChevronRight className="ml-1.5 h-4 w-4" />
              </button>
            </div>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200/80" />
              </div>
              <div className="relative flex justify-center text-[10px] font-bold uppercase tracking-wider">
                <span className="px-3.5 bg-white text-slate-400">Oppure</span>
              </div>
            </div>

            <div className="mt-4">
              <button
                onClick={onSkipToPatient}
                className="w-full flex justify-center items-center py-2.5 px-4 border border-dashed border-slate-300 rounded-xl bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 focus:outline-hidden focus:ring-4 focus:ring-slate-500/10 transition-all cursor-pointer"
              >
                Simula Accesso come Paziente Domiciliare
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400 max-w-sm mx-auto leading-relaxed">
        Conforme al regolamento GDPR UE 2016/679.<br />Crittografia dei dati sensibili in transito e log di audit immutabili.
      </div>
    </div>
  );
}

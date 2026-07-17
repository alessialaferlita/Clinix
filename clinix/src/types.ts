export interface Specialist {
  id: string;
  name: string;
  email: string;
  role: "fisioterapista" | "logopedista";
  clinicName: string;
}

export interface Patient {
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

export interface Exercise {
  id: string;
  title: string;
  description: string;
  category: "fisioterapia" | "logopedia";
  durationMinutes: number;
  frequency: string;
  videoUrl?: string;
  pdfUrl?: string;
}

export interface PlanExercise {
  exerciseId: string;
  title: string;
  description: string;
  category: "fisioterapia" | "logopedia";
  durationMinutes: number;
  frequency: string;
  customGuidelines?: string;
}

export interface TherapyPlan {
  id: string;
  patientId: string;
  exercises: PlanExercise[];
  updatedAt: string;
  updatedBy: string;
  isAiGenerated: boolean;
  isApprovedBySpecialist: boolean;
}

export interface VasFeedback {
  id: string;
  patientId: string;
  exerciseId: string;
  exerciseTitle: string;
  timestamp: string;
  vasScore: number; // 0-10
  feedbackText: string;
  durationCompleted: number; // minutes
}

export interface AuditLog {
  id: string;
  timestamp: string;
  specialistName: string;
  specialistEmail: string;
  action: string;
  patientName: string;
  details: string;
  ipAddress: string;
}

export interface AppState {
  specialists: Specialist[];
  patients: Patient[];
  library: Exercise[];
  therapyPlans: TherapyPlan[];
  vasFeedbacks: VasFeedback[];
  auditLogs: AuditLog[];
}

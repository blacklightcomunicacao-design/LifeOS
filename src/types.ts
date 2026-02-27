export interface HabitTask {
  id: string;
  category: string;
  subarea: string;
  name: string;
  frequency: string;
  status: number; // 0 or 1
  score_quality: number; // 1, 3, 5
  evidence_url?: string;
  date: string;
  context?: string;
  smart_meta?: string;
  tactical_plan?: string; // JSON string or text
  checklist?: string; // JSON string or text
  metrics?: string;
}

export interface GlobalStats {
  year: number;
  month: string;
  protocol: string;
  streak: string;
  overall_ritmo: number;
}

export interface FinanceEntry {
  id: number;
  date: string;
  amount: number;
  category: string;
  subcategory: string;
  type: 'income' | 'expense';
  status_auditoria: string;
}

export interface CRMLead {
  id: number;
  name: string;
  company: string;
  funnel_status: string;
  expected_value: number;
  last_contact: string;
  next_step: string;
}

export interface DailyMetrics {
  id: number;
  date: string;
  mood: string;
  total_score: number;
  ia_insights: string;
  sleep_hours: number;
}

export interface Message {
  role: 'user' | 'model';
  text: string;
}

export type AppointmentType = 'escritorio' | 'audiencia' | 'religioso' | 'saude' | 'exercicio' | 'outro';
export type LegalArea = 'trabalhista' | 'previdenciaria' | 'civel' | 'criminal' | 'empresarial' | 'outra';
export type DeadlineStatus = 'pendente' | 'em_andamento' | 'concluido' | 'atrasado';

export interface Appointment {
  id: string;
  title: string;
  type: AppointmentType;
  date: string;
  start_time: string;
  end_time: string | null;
  location: string | null;
  process_number: string | null;
  legal_area: LegalArea | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AppointmentAttachment {
  id: string;
  appointment_id: string;
  file_name: string;
  file_url: string;
  created_at: string;
}

export interface Deadline {
  id: string;
  process_number: string;
  party_name: string | null;
  writing_deadline: string;
  filing_deadline: string | null;
  status: DeadlineStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeadlineAttachment {
  id: string;
  deadline_id: string;
  file_name: string;
  file_url: string;
  created_at: string;
}

export interface AppointmentInput {
  title: string;
  type: AppointmentType;
  date: string;
  start_time: string;
  end_time?: string | null;
  location?: string | null;
  process_number?: string | null;
  legal_area?: LegalArea | null;
  notes?: string | null;
}

export interface DeadlineInput {
  process_number: string;
  party_name?: string | null;
  writing_deadline: string;
  filing_deadline?: string | null;
  status: DeadlineStatus;
  notes?: string | null;
}

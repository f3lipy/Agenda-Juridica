import { AppointmentType, LegalArea, DeadlineStatus } from '@/types';

export const APPOINTMENT_TYPES: Record<AppointmentType, { label: string; color: string; bg: string; border: string; dot: string; ring: string }> = {
  escritorio: { label: 'Escritório', color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200', dot: 'bg-blue-500', ring: 'ring-blue-200' },
  audiencia: { label: 'Audiência', color: 'text-gold-800', bg: 'bg-gold-50', border: 'border-gold-200', dot: 'bg-gold-500', ring: 'ring-gold-200' },
  religioso: { label: 'Religioso', color: 'text-violet-700', bg: 'bg-violet-50', border: 'border-violet-200', dot: 'bg-violet-500', ring: 'ring-violet-200' },
  saude: { label: 'Saúde', color: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200', dot: 'bg-rose-500', ring: 'ring-rose-200' },
  exercicio: { label: 'Exercício', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', dot: 'bg-emerald-500', ring: 'ring-emerald-200' },
  outro: { label: 'Outro', color: 'text-ink-700', bg: 'bg-ink-100', border: 'border-ink-200', dot: 'bg-ink-500', ring: 'ring-ink-200' },
};

export const LEGAL_AREAS: Record<LegalArea, string> = {
  trabalhista: 'Trabalhista',
  previdenciaria: 'Previdenciária',
  civel: 'Cível',
  criminal: 'Criminal',
  empresarial: 'Empresarial',
  outra: 'Outra',
};

export const DEADLINE_STATUS: Record<DeadlineStatus, { label: string; color: string; bg: string; border: string; dot: string }> = {
  pendente: { label: 'Pendente', color: 'text-ink-700', bg: 'bg-ink-100', border: 'border-ink-200', dot: 'bg-ink-400' },
  em_andamento: { label: 'Em Andamento', color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200', dot: 'bg-blue-500' },
  concluido: { label: 'Concluído', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', dot: 'bg-emerald-500' },
  atrasado: { label: 'Atrasado', color: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200', dot: 'bg-rose-500' },
};

export const ALL_APPOINTMENT_TYPES = Object.keys(APPOINTMENT_TYPES) as AppointmentType[];
export const ALL_LEGAL_AREAS = Object.keys(LEGAL_AREAS) as LegalArea[];
export const ALL_DEADLINE_STATUSES = Object.keys(DEADLINE_STATUS) as DeadlineStatus[];
export const BRAZIL_TIME_ZONE = 'America/Sao_Paulo';

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export { WEEKDAYS, MONTHS };

export function dateFromString(date: string): Date {
  return new Date(`${date}T12:00:00`);
}

export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? dateFromString(date) : date;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: BRAZIL_TIME_ZONE });
}

export function formatDateLong(date: string | Date): string {
  const d = typeof date === 'string' ? dateFromString(date) : date;
  const weekday = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'][d.getDay()];
  return `${weekday}, ${d.getDate()} de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}`;
}

export function formatTime(time: string): string {
  const [h, m] = time.split(':');
  return `${h}:${m}`;
}

export function daysUntil(date: string | Date): number {
  const d = typeof date === 'string' ? new Date(date + 'T00:00:00') : date;
  const today = dateFromString(todayString());
  const diff = d.getTime() - today.getTime();
  return Math.round(diff / (1000 * 60 * 60 * 24));
}

export function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayString(): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: BRAZIL_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values: Record<string, string> = {};
  for (const part of parts) values[part.type] = part.value;
  return `${values.year}-${values.month}-${values.day}`;
}

export function isSameDay(a: string, b: string): boolean {
  return a === b;
}

export function getCalendarDays(year: number, month: number): (Date | null)[] {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startWeekday = firstDay.getDay();
  const daysInMonth = lastDay.getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  const remaining = 42 - cells.length;
  for (let i = 0; i < remaining; i++) cells.push(null);
  return cells;
}

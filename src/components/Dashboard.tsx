import { Appointment, Deadline } from '@/types';
import { APPOINTMENT_TYPES, DEADLINE_STATUS, daysUntil, formatTime, formatDateLong, formatDate, todayString } from '@/lib/constants';
import { AlertTriangle, Clock, Calendar, TrendingUp, CheckCircle2 } from 'lucide-react';

interface DashboardProps {
  appointments: Appointment[];
  deadlines: Deadline[];
  onSelectDate: (date: string) => void;
  onGoToDeadlines: () => void;
}

export function Dashboard({ appointments, deadlines, onSelectDate, onGoToDeadlines }: DashboardProps) {
  const today = todayString();
  const todayAppts = appointments.filter((a) => a.date === today).sort((a, b) => a.start_time.localeCompare(b.start_time));
  const upcomingAppts = appointments
    .filter((a) => a.date > today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time))
    .slice(0, 5);

  const activeDeadlines = deadlines.filter((d) => d.status !== 'concluido');
  const urgentDeadlines = activeDeadlines
    .filter((d) => {
      const days = daysUntil(d.filing_deadline ?? d.writing_deadline);
      return days <= 7;
    })
    .sort((a, b) => (a.filing_deadline ?? a.writing_deadline).localeCompare(b.filing_deadline ?? b.writing_deadline));

  const overdueCount = activeDeadlines.filter((d) => daysUntil(d.filing_deadline ?? d.writing_deadline) < 0).length;
  const completedCount = deadlines.filter((d) => d.status === 'concluido').length;

  const typeCounts: Record<string, number> = {};
  appointments.forEach((a) => { typeCounts[a.type] = (typeCounts[a.type] ?? 0) + 1; });

  const stats = [
    { label: 'Compromissos hoje', value: todayAppts.length, icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Prazos ativos', value: activeDeadlines.length, icon: Calendar, color: 'text-gold-700', bg: 'bg-gold-50' },
    { label: 'Atrasados', value: overdueCount, icon: AlertTriangle, color: 'text-rose-600', bg: 'bg-rose-50' },
    { label: 'Concluídos', value: completedCount, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-ink-900">Painel</h2>
        <p className="text-sm text-ink-500 mt-1 capitalize">{formatDateLong(today)}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-ink-100 p-5 shadow-sm shadow-ink-950/5">
            <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center mb-3`}>
              <s.icon size={20} className={s.color} />
            </div>
            <div className="text-2xl font-bold font-serif text-ink-900">{s.value}</div>
            <div className="text-sm text-ink-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {urgentDeadlines.length > 0 && (
        <div className="bg-gradient-to-r from-gold-50 to-rose-50 rounded-2xl border border-gold-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={18} className="text-gold-700" />
            <h3 className="font-semibold text-ink-900">Avisos de protocolo</h3>
          </div>
          <div className="space-y-2">
            {urgentDeadlines.slice(0, 4).map((d) => {
              const days = daysUntil(d.filing_deadline ?? d.writing_deadline);
              const isOverdue = days < 0;
              return (
                <button
                  key={d.id}
                  onClick={onGoToDeadlines}
                  className="w-full flex items-center justify-between gap-3 bg-white/80 rounded-xl px-4 py-2.5 text-left hover:bg-white transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`shrink-0 w-2 h-2 rounded-full ${isOverdue ? 'bg-rose-500' : 'bg-gold-500'}`} />
                    <span className="font-mono text-sm text-ink-700 truncate">{d.process_number}</span>
                    {d.party_name && <span className="text-sm text-ink-500 truncate hidden sm:inline">— {d.party_name}</span>}
                  </div>
                  <span className={`shrink-0 text-xs font-medium ${isOverdue ? 'text-rose-600' : 'text-gold-700'}`}>
                    {isOverdue ? `${Math.abs(days)} dias atrás` : days === 0 ? 'Hoje' : `${days} dias`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-ink-100 shadow-sm shadow-ink-950/5">
          <div className="flex items-center justify-between px-5 py-4 border-b border-ink-100">
            <h3 className="font-serif text-lg font-semibold text-ink-900">Agenda de hoje</h3>
            <span className="text-xs text-ink-400">{todayAppts.length} itens</span>
          </div>
          <div className="p-4 space-y-2 max-h-[400px] overflow-y-auto scrollbar-thin">
            {todayAppts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-12 h-12 rounded-xl bg-ink-50 flex items-center justify-center mb-2">
                  <Clock size={20} className="text-ink-300" />
                </div>
                <p className="text-sm text-ink-400">Nenhum compromisso hoje</p>
              </div>
            ) : (
              todayAppts.map((appt) => {
                const cfg = APPOINTMENT_TYPES[appt.type];
                return (
                  <div
                    key={appt.id}
                    className={`flex items-center gap-3 rounded-xl ${cfg.bg} border ${cfg.border} px-4 py-3`}
                  >
                    <div className="text-sm font-semibold text-ink-700 tabular-nums">
                      {formatTime(appt.start_time)}
                    </div>
                    <div className={`w-1 h-8 rounded-full ${cfg.dot}`} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-ink-900 truncate">{appt.title}</div>
                      <div className={`text-xs ${cfg.color}`}>{cfg.label}</div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-ink-100 shadow-sm shadow-ink-950/5">
          <div className="flex items-center justify-between px-5 py-4 border-b border-ink-100">
            <h3 className="font-serif text-lg font-semibold text-ink-900">Próximos compromissos</h3>
            <TrendingUp size={18} className="text-ink-300" />
          </div>
          <div className="p-4 space-y-2 max-h-[400px] overflow-y-auto scrollbar-thin">
            {upcomingAppts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-12 h-12 rounded-xl bg-ink-50 flex items-center justify-center mb-2">
                  <Calendar size={20} className="text-ink-300" />
                </div>
                <p className="text-sm text-ink-400">Nada agendado</p>
              </div>
            ) : (
              upcomingAppts.map((appt) => {
                const cfg = APPOINTMENT_TYPES[appt.type];
                const d = daysUntil(appt.date);
                return (
                  <button
                    key={appt.id}
                    onClick={() => onSelectDate(appt.date)}
                    className="w-full flex items-center gap-3 rounded-xl border border-ink-100 px-4 py-3 hover:bg-ink-50 transition-colors text-left"
                  >
                    <div className="text-sm font-semibold text-ink-700 tabular-nums">
                      {formatTime(appt.start_time)}
                    </div>
                    <div className={`w-1 h-8 rounded-full ${cfg.dot}`} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-ink-900 truncate">{appt.title}</div>
                      <div className="text-xs text-ink-400">{formatDate(appt.date)} • {cfg.label}</div>
                    </div>
                    <span className="shrink-0 text-xs text-ink-400">
                      {d === 1 ? 'Amanhã' : `${d} dias`}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

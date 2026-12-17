import { Appointment } from '@/types';
import { APPOINTMENT_TYPES, LEGAL_AREAS, formatTime, formatDateLong } from '@/lib/constants';
import { Clock, MapPin, FileText, Gavel, Trash2, Pencil } from 'lucide-react';

interface DayViewProps {
  date: string;
  appointments: Appointment[];
  onEdit: (appt: Appointment) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}

export function DayView({ date, appointments, onEdit, onDelete, onAdd }: DayViewProps) {
  const dayAppts = appointments.filter((a) => a.date === date).sort((a, b) => a.start_time.localeCompare(b.start_time));

  return (
    <div className="bg-white rounded-2xl border border-ink-100 shadow-sm shadow-ink-950/5">
      <div className="flex items-center justify-between px-5 py-4 border-b border-ink-100">
        <div>
          <h2 className="font-serif text-lg font-semibold text-ink-900 capitalize">
            {formatDateLong(date)}
          </h2>
          <p className="text-sm text-ink-500 mt-0.5">
            {dayAppts.length} {dayAppts.length === 1 ? 'compromisso' : 'compromissos'}
          </p>
        </div>
        <button
          onClick={onAdd}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 px-4 py-2 text-sm font-semibold text-ink-950 hover:brightness-110 transition-all shadow-sm shadow-gold-900/20"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
          Adicionar
        </button>
      </div>

      <div className="p-4 space-y-2.5 max-h-[600px] overflow-y-auto scrollbar-thin">
        {dayAppts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-14 h-14 rounded-2xl bg-ink-50 flex items-center justify-center mb-3">
              <Clock size={24} className="text-ink-300" />
            </div>
            <p className="text-sm text-ink-400">Nenhum compromisso neste dia</p>
          </div>
        ) : (
          dayAppts.map((appt) => {
            const cfg = APPOINTMENT_TYPES[appt.type];
            return (
              <div
                key={appt.id}
                className={`group rounded-xl border ${cfg.border} ${cfg.bg} p-4 hover:shadow-md hover:shadow-ink-950/5 transition-all`}
              >
                <div className="flex items-start gap-3">
                  <div className={`shrink-0 w-1 self-stretch rounded-full ${cfg.dot}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs font-medium ${cfg.color} uppercase tracking-wide`}>{cfg.label}</span>
                          {appt.type === 'audiencia' && appt.legal_area && (
                            <span className="text-xs text-ink-500">• {LEGAL_AREAS[appt.legal_area]}</span>
                          )}
                        </div>
                        <h3 className="font-medium text-ink-900 truncate">{appt.title}</h3>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => onEdit(appt)}
                          className="w-7 h-7 flex items-center justify-center rounded-lg text-ink-500 hover:bg-white/60 transition-colors"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => onDelete(appt.id)}
                          className="w-7 h-7 flex items-center justify-center rounded-lg text-ink-500 hover:text-rose-600 hover:bg-white/60 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-ink-600">
                      <span className="flex items-center gap-1.5">
                        <Clock size={14} className="text-ink-400" />
                        {formatTime(appt.start_time)}
                        {appt.end_time && ` – ${formatTime(appt.end_time)}`}
                      </span>
                      {appt.location && (
                        <span className="flex items-center gap-1.5">
                          <MapPin size={14} className="text-ink-400" />
                          {appt.location}
                        </span>
                      )}
                    </div>

                    {appt.type === 'audiencia' && appt.process_number && (
                      <div className="flex items-center gap-1.5 mt-2 text-sm text-ink-600">
                        <Gavel size={14} className="text-ink-400" />
                        <span className="font-mono text-xs">{appt.process_number}</span>
                      </div>
                    )}

                    {appt.notes && (
                      <p className="mt-2 text-sm text-ink-500 line-clamp-2">{appt.notes}</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

import { Appointment } from '@/types';
import { APPOINTMENT_TYPES, WEEKDAYS, MONTHS, dateFromString, getCalendarDays, toDateString, todayString } from '@/lib/constants';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CalendarProps {
  appointments: Appointment[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  month: Date;
  onMonthChange: (date: Date) => void;
}

export function Calendar({ appointments, selectedDate, onSelectDate, month, onMonthChange }: CalendarProps) {
  const year = month.getFullYear();
  const monthIdx = month.getMonth();
  const cells = getCalendarDays(year, monthIdx);

  const apptsByDate = new Map<string, Appointment[]>();
  for (const appt of appointments) {
    const list = apptsByDate.get(appt.date) ?? [];
    list.push(appt);
    apptsByDate.set(appt.date, list);
  }

  const today = todayString();

  return (
    <div className="bg-white rounded-2xl border border-ink-100 shadow-sm shadow-ink-950/5">
      <div className="flex items-center justify-between px-5 py-4 border-b border-ink-100">
        <h2 className="font-serif text-lg font-semibold text-ink-900">
          {MONTHS[monthIdx]} <span className="text-ink-400 font-normal">{year}</span>
        </h2>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onMonthChange(new Date(year, monthIdx - 1, 1))}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100 transition-colors"
            aria-label="Mês anterior"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={() => {
              const now = dateFromString(today);
              onMonthChange(new Date(now.getFullYear(), now.getMonth(), 1));
              onSelectDate(today);
            }}
            className="px-3 h-8 rounded-lg text-xs font-medium text-ink-600 hover:bg-ink-100 transition-colors"
          >
            Hoje
          </button>
          <button
            onClick={() => onMonthChange(new Date(year, monthIdx + 1, 1))}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100 transition-colors"
            aria-label="Próximo mês"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className="p-3">
        <div className="grid grid-cols-7 mb-1">
          {WEEKDAYS.map((day) => (
            <div key={day} className="text-center text-xs font-semibold text-ink-400 py-2">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((date, i) => {
            if (!date) return <div key={i} className="aspect-square" />;
            const dateStr = toDateString(date);
            const dayAppts = apptsByDate.get(dateStr) ?? [];
            const isToday = dateStr === today;
            const isSelected = dateStr === selectedDate;
            const types = [...new Set(dayAppts.map((a) => a.type))];

            return (
              <button
                key={i}
                onClick={() => onSelectDate(dateStr)}
                className={`aspect-square rounded-xl flex flex-col items-center justify-center gap-1 transition-all relative ${
                  isSelected
                    ? 'bg-ink-900 text-white shadow-lg shadow-ink-950/20'
                    : isToday
                    ? 'bg-gold-50 text-ink-900 ring-1 ring-gold-300'
                    : 'hover:bg-ink-50 text-ink-700'
                }`}
              >
                <span className={`text-sm font-semibold ${isSelected ? 'text-white' : isToday ? 'text-gold-800' : ''}`}>
                  {date.getDate()}
                </span>
                {types.length > 0 && (
                  <div className="flex gap-0.5 flex-wrap justify-center max-w-[80%]">
                    {types.slice(0, 4).map((t) => (
                      <span
                        key={t}
                        className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white/80' : APPOINTMENT_TYPES[t].dot}`}
                      />
                    ))}
                  </div>
                )}
                {dayAppts.length > 4 && (
                  <span className={`text-[10px] leading-none ${isSelected ? 'text-white/60' : 'text-ink-400'}`}>
                    +{dayAppts.length - 4}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-5 py-3 border-t border-ink-100 flex flex-wrap gap-x-4 gap-y-1.5">
        {Object.entries(APPOINTMENT_TYPES).map(([key, cfg]) => (
          <div key={key} className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
            <span className="text-xs text-ink-500">{cfg.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

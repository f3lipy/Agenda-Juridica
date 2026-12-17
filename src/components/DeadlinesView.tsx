import { Deadline } from '@/types';
import { DEADLINE_STATUS, daysUntil, formatDate } from '@/lib/constants';
import { FileText, Trash2, Pencil, AlertTriangle, Calendar, User, Gavel, Plus } from 'lucide-react';
import { useState } from 'react';

interface DeadlinesViewProps {
  deadlines: Deadline[];
  onEdit: (d: Deadline) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
  onUpdateStatus: (id: string, status: Deadline['status']) => void;
}

type Filter = 'all' | 'urgent' | 'pending' | 'completed';

export function DeadlinesView({ deadlines, onEdit, onDelete, onAdd, onUpdateStatus }: DeadlinesViewProps) {
  const [filter, setFilter] = useState<Filter>('all');

  const sorted = [...deadlines].sort((a, b) => {
    const aDate = a.filing_deadline ?? a.writing_deadline;
    const bDate = b.filing_deadline ?? b.writing_deadline;
    return aDate.localeCompare(bDate);
  });

  const filtered = sorted.filter((d) => {
    if (filter === 'all') return true;
    if (filter === 'completed') return d.status === 'concluido';
    if (filter === 'pending') return d.status !== 'concluido';
    if (filter === 'urgent') {
      const days = daysUntil(d.filing_deadline ?? d.writing_deadline);
      return days <= 7 && d.status !== 'concluido';
    }
    return true;
  });

  const filters: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: 'Todos', count: sorted.length },
    { key: 'urgent', label: 'Urgentes', count: sorted.filter((d) => daysUntil(d.filing_deadline ?? d.writing_deadline) <= 7 && d.status !== 'concluido').length },
    { key: 'pending', label: 'Pendentes', count: sorted.filter((d) => d.status !== 'concluido').length },
    { key: 'completed', label: 'Concluídos', count: sorted.filter((d) => d.status === 'concluido').length },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-ink-900">Prazos e Processos</h2>
          <p className="text-sm text-ink-500 mt-1">Controle de prazos de elaboração e protocolo</p>
        </div>
        <button
          onClick={onAdd}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 px-4 py-2.5 text-sm font-semibold text-ink-950 hover:brightness-110 transition-all shadow-sm shadow-gold-900/20"
        >
          <Plus size={16} />
          Novo prazo
        </button>
      </div>

      <div className="flex gap-2">
        {filters.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={
                active
                  ? 'flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold bg-gradient-to-br from-gold-400 to-gold-600 text-ink-950 shadow-sm shadow-gold-900/20 transition-all'
                  : 'flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium bg-white text-ink-600 border border-ink-200 hover:bg-ink-50 transition-colors'
              }
            >
              {f.label}
              <span className={active ? 'text-xs rounded-full px-1.5 py-0.5 bg-ink-950/15 text-ink-900' : 'text-xs rounded-full px-1.5 py-0.5 bg-ink-100 text-ink-500'}>
                {f.count}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-ink-100 flex flex-col items-center justify-center py-20 text-center">
          <div className="w-14 h-14 rounded-2xl bg-ink-50 flex items-center justify-center mb-3">
            <FileText size={24} className="text-ink-300" />
          </div>
          <p className="text-sm text-ink-400">Nenhum prazo encontrado</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((d) => {
            const cfg = DEADLINE_STATUS[d.status];
            const filingDays = d.filing_deadline ? daysUntil(d.filing_deadline) : null;
            const writingDays = daysUntil(d.writing_deadline);
            const isOverdue = (filingDays !== null && filingDays < 0 && d.status !== 'concluido') || (writingDays < 0 && d.status !== 'concluido');
            const isUrgent = (filingDays !== null && filingDays >= 0 && filingDays <= 7 && d.status !== 'concluido') || (filingDays === null && writingDays >= 0 && writingDays <= 7 && d.status !== 'concluido');

            return (
              <div
                key={d.id}
                className={`group bg-white rounded-2xl border p-5 transition-all hover:shadow-md hover:shadow-ink-950/5 ${
                  isOverdue ? 'border-rose-300 ring-1 ring-rose-100' : isUrgent ? 'border-gold-300' : 'border-ink-100'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-lg ${cfg.bg} ${cfg.color} ${cfg.border} border px-2.5 py-1 text-xs font-medium`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                        {cfg.label}
                      </span>
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600">
                          <AlertTriangle size={13} />
                          Atrasado
                        </span>
                      )}
                      {isUrgent && !isOverdue && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-gold-700">
                          <AlertTriangle size={13} />
                          {filingDays !== null ? `${filingDays} ${filingDays === 1 ? 'dia' : 'dias'} para protocolo` : `${writingDays} ${writingDays === 1 ? 'dia' : 'dias'} para elaboração`}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mb-2">
                      <Gavel size={16} className="text-ink-400 shrink-0" />
                      <span className="font-mono text-sm font-medium text-ink-900">{d.process_number}</span>
                    </div>

                    {d.party_name && (
                      <div className="flex items-center gap-2 mb-3 text-sm text-ink-500">
                        <User size={14} />
                        {d.party_name}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 mt-3">
                      <div className="rounded-xl bg-ink-50 border border-ink-100 px-3 py-2.5">
                        <div className="text-xs text-ink-400 mb-0.5">Elaboração</div>
                        <div className="flex items-center gap-1.5 text-sm font-medium text-ink-800">
                          <Calendar size={14} className="text-ink-400" />
                          {formatDate(d.writing_deadline)}
                        </div>
                        {d.status !== 'concluido' && (
                          <div className={`text-xs mt-1 ${writingDays < 0 ? 'text-rose-600' : writingDays <= 3 ? 'text-gold-700' : 'text-ink-400'}`}>
                            {writingDays < 0 ? `${Math.abs(writingDays)} dias atrás` : writingDays === 0 ? 'Hoje' : `${writingDays} dias restantes`}
                          </div>
                        )}
                      </div>
                      <div className="rounded-xl bg-ink-50 border border-ink-100 px-3 py-2.5">
                        <div className="text-xs text-ink-400 mb-0.5">Protocolo</div>
                        {d.filing_deadline ? (
                          <>
                            <div className="flex items-center gap-1.5 text-sm font-medium text-ink-800">
                              <Calendar size={14} className="text-ink-400" />
                              {formatDate(d.filing_deadline)}
                            </div>
                            {d.status !== 'concluido' && filingDays !== null && (
                              <div className={`text-xs mt-1 ${filingDays < 0 ? 'text-rose-600' : filingDays <= 3 ? 'text-gold-700' : 'text-ink-400'}`}>
                                {filingDays < 0 ? `${Math.abs(filingDays)} dias atrás` : filingDays === 0 ? 'Hoje' : `${filingDays} dias restantes`}
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="text-sm text-ink-400">Não definido</div>
                        )}
                      </div>
                    </div>

                    {d.notes && (
                      <p className="mt-3 text-sm text-ink-500 line-clamp-2">{d.notes}</p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => onEdit(d)}
                        className="w-8 h-8 flex items-center justify-center rounded-lg text-ink-500 hover:bg-ink-50 transition-colors"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => onDelete(d.id)}
                        className="w-8 h-8 flex items-center justify-center rounded-lg text-ink-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    {d.status !== 'concluido' && (
                      <button
                        onClick={() => onUpdateStatus(d.id, 'concluido')}
                        className="text-xs text-emerald-600 font-medium hover:text-emerald-700 transition-colors whitespace-nowrap"
                      >
                        Marcar concluído
                      </button>
                    )}
                    {d.status === 'concluido' && (
                      <button
                        onClick={() => onUpdateStatus(d.id, 'pendente')}
                        className="text-xs text-ink-500 font-medium hover:text-ink-700 transition-colors whitespace-nowrap"
                      >
                        Reabrir
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

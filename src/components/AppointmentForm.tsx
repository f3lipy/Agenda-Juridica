import { Appointment, AppointmentType, AppointmentInput, LegalArea } from '@/types';
import { ALL_APPOINTMENT_TYPES, ALL_LEGAL_AREAS, APPOINTMENT_TYPES, LEGAL_AREAS, todayString } from '@/lib/constants';
import { useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/hooks/useToast';

interface AppointmentFormProps {
  initial?: Appointment | null;
  defaultDate?: string;
  onSubmit: (input: AppointmentInput) => Promise<{ id: string } | null>;
  onClose: () => void;
}

export function AppointmentForm({ initial, defaultDate, onSubmit, onClose }: AppointmentFormProps) {
  const { show } = useToast();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [type, setType] = useState<AppointmentType>(initial?.type ?? 'escritorio');
  const [date, setDate] = useState(initial?.date ?? defaultDate ?? todayString());
  const [startTime, setStartTime] = useState(initial?.start_time ?? '09:00');
  const [endTime, setEndTime] = useState(initial?.end_time ?? '');
  const [location, setLocation] = useState(initial?.location ?? '');
  const [processNumber, setProcessNumber] = useState(initial?.process_number ?? '');
  const [legalArea, setLegalArea] = useState<LegalArea | ''>(initial?.legal_area ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [attachments, setAttachments] = useState<{ file_name: string; file_url: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const isAudience = type === 'audiencia';

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newAttachments: { file_name: string; file_url: string }[] = [];
    for (const file of Array.from(files)) {
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}-${file.name}`;
      const { error } = await supabase.storage.from('attachments').upload(fileName, file);
      if (error) {
        show('Erro ao enviar arquivo: ' + file.name, 'error');
        continue;
      }
      const { data: urlData } = supabase.storage.from('attachments').getPublicUrl(fileName);
      newAttachments.push({ file_name: file.name, file_url: urlData.publicUrl });
    }
    setAttachments((prev) => [...prev, ...newAttachments]);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      show('Informe um título', 'error');
      return;
    }
    setSaving(true);
    const input: AppointmentInput = {
      title: title.trim(),
      type,
      date,
      start_time: startTime,
      end_time: endTime || null,
      location: location.trim() || null,
      process_number: isAudience ? processNumber.trim() || null : null,
      legal_area: isAudience && legalArea ? (legalArea as LegalArea) : null,
      notes: notes.trim() || null,
    };
    const result = await onSubmit(input);
    setSaving(false);
    if (result) {
      if (attachments.length > 0) {
        const parentId = initial?.id ?? result.id;
        if (navigator.onLine) {
          await supabase.from('appointment_attachments').insert(
            attachments.map((a) => ({ appointment_id: parentId, ...a }))
          );
        }
      }
      show(initial ? 'Compromisso atualizado' : 'Compromisso criado', 'success');
      onClose();
    } else {
      show('Erro ao salvar compromisso', 'error');
    }
  };

  const inputClass = 'w-full rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-sm text-ink-900 placeholder-ink-400 focus:border-gold-400 focus:ring-2 focus:ring-gold-100 focus:outline-none transition-all';
  const labelClass = 'block text-sm font-medium text-ink-700 mb-1.5';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className={labelClass}>Tipo de compromisso</label>
        <div className="grid grid-cols-3 gap-2">
          {ALL_APPOINTMENT_TYPES.map((t) => {
            const cfg = APPOINTMENT_TYPES[t];
            const active = type === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-all ${
                  active ? `${cfg.bg} ${cfg.color} ${cfg.border} ring-2 ${cfg.ring}` : 'bg-white text-ink-600 border-ink-200 hover:border-ink-300'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                {cfg.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className={labelClass}>Título</label>
        <input
          className={inputClass}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex: Audiência de conciliação, Missa dominical..."
          autoFocus
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className={labelClass}>Data</label>
          <input type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>Início</label>
          <input type="time" className={inputClass} value={startTime} onChange={(e) => setStartTime(e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>Fim (opc.)</label>
          <input type="time" className={inputClass} value={endTime} onChange={(e) => setEndTime(e.target.value)} />
        </div>
      </div>

      <div>
        <label className={labelClass}>Local</label>
        <input
          className={inputClass}
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Endereço ou nome do local"
        />
      </div>

      {isAudience && (
        <div className="rounded-xl bg-gold-50 border border-gold-200 p-4 space-y-4 animate-scale-in">
          <h3 className="text-sm font-semibold text-gold-900 flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1v14M1 8h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
            Detalhes da Audiência
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Número do processo</label>
              <input
                className={inputClass}
                value={processNumber}
                onChange={(e) => setProcessNumber(e.target.value)}
                placeholder="0000000-00.0000.0.00.0000"
              />
            </div>
            <div>
              <label className={labelClass}>Área jurídica</label>
              <select
                className={inputClass}
                value={legalArea}
                onChange={(e) => setLegalArea(e.target.value as LegalArea)}
              >
                <option value="">Selecionar...</option>
                {ALL_LEGAL_AREAS.map((a) => (
                  <option key={a} value={a}>{LEGAL_AREAS[a]}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      <div>
        <label className={labelClass}>Observações</label>
        <textarea
          className={`${inputClass} resize-none`}
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notas adicionais..."
        />
      </div>

      <div>
        <label className={labelClass}>Anexos</label>
        <div className="space-y-2">
          {attachments.map((a, i) => (
            <div key={i} className="flex items-center gap-2 rounded-lg bg-ink-50 border border-ink-200 px-3 py-2 text-sm">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-ink-400 shrink-0"><path d="M13 6.5L8 11.5a3 3 0 11-4-4l5-5a2 2 0 012.83-2.83" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
              <span className="truncate text-ink-700">{a.file_name}</span>
              <button type="button" onClick={() => setAttachments((prev) => prev.filter((_, j) => j !== i))} className="ml-auto text-ink-400 hover:text-rose-500 transition-colors">Remover</button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 rounded-xl border-2 border-dashed border-ink-200 px-4 py-3 text-sm text-ink-500 hover:border-gold-400 hover:text-gold-700 transition-colors w-full"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M9 3v9M4.5 7.5L9 3l4.5 4.5M3 12v2a1 1 0 001 1h10a1 1 0 001-1v-2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Adicionar arquivo
          </button>
          <input ref={fileRef} type="file" multiple className="hidden" onChange={handleFileSelect} />
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-xl border border-ink-200 px-4 py-2.5 text-sm font-medium text-ink-600 hover:bg-ink-50 transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={saving}
          className="flex-1 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 px-4 py-2.5 text-sm font-semibold text-ink-950 hover:brightness-110 disabled:opacity-50 transition-all shadow-sm shadow-gold-900/20"
        >
          {saving ? 'Salvando...' : initial ? 'Salvar alterações' : 'Criar compromisso'}
        </button>
      </div>
    </form>
  );
}

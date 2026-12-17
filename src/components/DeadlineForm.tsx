import { Deadline, DeadlineInput, DeadlineStatus } from '@/types';
import { ALL_DEADLINE_STATUSES, DEADLINE_STATUS, todayString } from '@/lib/constants';
import { useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/hooks/useToast';

interface DeadlineFormProps {
  initial?: Deadline | null;
  onSubmit: (input: DeadlineInput) => Promise<{ id: string } | null>;
  onClose: () => void;
}

export function DeadlineForm({ initial, onSubmit, onClose }: DeadlineFormProps) {
  const { show } = useToast();
  const [processNumber, setProcessNumber] = useState(initial?.process_number ?? '');
  const [partyName, setPartyName] = useState(initial?.party_name ?? '');
  const [writingDeadline, setWritingDeadline] = useState(initial?.writing_deadline ?? todayString());
  const [filingDeadline, setFilingDeadline] = useState(initial?.filing_deadline ?? '');
  const [status, setStatus] = useState<DeadlineStatus>(initial?.status ?? 'pendente');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [attachments, setAttachments] = useState<{ file_name: string; file_url: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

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
    if (!processNumber.trim()) {
      show('Informe o número do processo', 'error');
      return;
    }
    setSaving(true);
    const input: DeadlineInput = {
      process_number: processNumber.trim(),
      party_name: partyName.trim() || null,
      writing_deadline: writingDeadline,
      filing_deadline: filingDeadline || null,
      status,
      notes: notes.trim() || null,
    };
    const result = await onSubmit(input);
    setSaving(false);
    if (result) {
      if (attachments.length > 0) {
        const parentId = initial?.id ?? result.id;
        if (navigator.onLine) {
          await supabase.from('deadline_attachments').insert(
            attachments.map((a) => ({ deadline_id: parentId, ...a }))
          );
        }
      }
      show(initial ? 'Prazo atualizado' : 'Prazo criado', 'success');
      onClose();
    } else {
      show('Erro ao salvar prazo', 'error');
    }
  };

  const inputClass = 'w-full rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-sm text-ink-900 placeholder-ink-400 focus:border-gold-400 focus:ring-2 focus:ring-gold-100 focus:outline-none transition-all';
  const labelClass = 'block text-sm font-medium text-ink-700 mb-1.5';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Número do processo</label>
          <input
            className={inputClass}
            value={processNumber}
            onChange={(e) => setProcessNumber(e.target.value)}
            placeholder="0000000-00.0000.0.00.0000"
            autoFocus
          />
        </div>
        <div>
          <label className={labelClass}>Parte envolvida</label>
          <input
            className={inputClass}
            value={partyName}
            onChange={(e) => setPartyName(e.target.value)}
            placeholder="Nome da parte"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Prazo para elaboração</label>
          <input type="date" className={inputClass} value={writingDeadline} onChange={(e) => setWritingDeadline(e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>Prazo para protocolo</label>
          <input type="date" className={inputClass} value={filingDeadline} onChange={(e) => setFilingDeadline(e.target.value)} />
        </div>
      </div>

      <div>
        <label className={labelClass}>Status</label>
        <div className="grid grid-cols-4 gap-2">
          {ALL_DEADLINE_STATUSES.map((s) => {
            const cfg = DEADLINE_STATUS[s];
            const active = status === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-medium transition-all ${
                  active ? `${cfg.bg} ${cfg.color} ${cfg.border} ring-2 ring-offset-0` : 'bg-white text-ink-600 border-ink-200 hover:border-ink-300'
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
        <label className={labelClass}>Observações</label>
        <textarea
          className={`${inputClass} resize-none`}
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notas sobre o processo..."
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
          {saving ? 'Salvando...' : initial ? 'Salvar alterações' : 'Criar prazo'}
        </button>
      </div>
    </form>
  );
}

import { supabase } from '@/lib/supabase';

const CACHE_APPOINTMENTS = 'agenda_cache_appointments_v1';
const CACHE_DEADLINES = 'agenda_cache_deadlines_v1';
const CACHE_QUEUE = 'agenda_sync_queue_v1';

export type SyncTable = 'appointments' | 'deadlines';

export interface QueueOp {
  id: string;
  table: SyncTable;
  kind: 'insert' | 'update' | 'delete';
  row: Record<string, unknown>;
}

export const QUEUE_CHANGED_EVENT = 'agenda-queue-changed';

export function readCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeCache(key: string, data: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // storage full or unavailable — cache is best-effort
  }
}

export const CACHE_KEYS = {
  appointments: CACHE_APPOINTMENTS,
  deadlines: CACHE_DEADLINES,
};

function getQueue(): QueueOp[] {
  return readCache<QueueOp[]>(CACHE_QUEUE) ?? [];
}

function saveQueue(queue: QueueOp[]): void {
  writeCache(CACHE_QUEUE, queue);
  window.dispatchEvent(new Event(QUEUE_CHANGED_EVENT));
}

export function queueSize(): number {
  return getQueue().length;
}

export function enqueue(table: SyncTable, kind: QueueOp['kind'], row: Record<string, unknown>): void {
  const queue = getQueue();
  const rowId = row.id as string;

  if (kind === 'insert') {
    queue.push({ id: crypto.randomUUID(), table, kind, row });
  } else if (kind === 'update') {
    const pendingInsert = queue.find((q) => q.table === table && q.kind === 'insert' && (q.row.id as string) === rowId);
    if (pendingInsert) {
      pendingInsert.row = { ...pendingInsert.row, ...row };
    } else {
      const pendingUpdate = queue.find((q) => q.table === table && q.kind === 'update' && (q.row.id as string) === rowId);
      if (pendingUpdate) {
        pendingUpdate.row = { ...pendingUpdate.row, ...row };
      } else {
        queue.push({ id: crypto.randomUUID(), table, kind, row });
      }
    }
  } else {
    const insertIdx = queue.findIndex((q) => q.table === table && q.kind === 'insert' && (q.row.id as string) === rowId);
    if (insertIdx >= 0) {
      queue.splice(insertIdx, 1);
    } else {
      const updateIdx = queue.findIndex((q) => q.table === table && q.kind === 'update' && (q.row.id as string) === rowId);
      if (updateIdx >= 0) queue.splice(updateIdx, 1);
      queue.push({ id: crypto.randomUUID(), table, kind, row });
    }
  }

  saveQueue(queue);
}

export function cancelPendingInsert(table: SyncTable, rowId: string): boolean {
  const queue = getQueue();
  const idx = queue.findIndex((q) => q.table === table && q.kind === 'insert' && (q.row.id as string) === rowId);
  if (idx >= 0) {
    queue.splice(idx, 1);
    saveQueue(queue);
    return true;
  }
  return false;
}

export async function flushQueue(): Promise<{ ok: boolean; remaining: number }> {
  const queue = getQueue();
  if (queue.length === 0) return { ok: true, remaining: 0 };

  for (let i = 0; i < queue.length; i++) {
    const op = queue[i];
    try {
      if (op.kind === 'insert') {
        const { error } = await supabase.from(op.table).upsert(op.row);
        if (error) throw error;
      } else if (op.kind === 'update') {
        const { id, ...patch } = op.row;
        const { error } = await supabase.from(op.table).update(patch).eq('id', id as string);
        if (error) throw error;
      } else {
        const { error } = await supabase.from(op.table).delete().eq('id', op.row.id as string);
        if (error) throw error;
      }
    } catch {
      saveQueue(queue.slice(i));
      return { ok: false, remaining: queue.length - i };
    }
  }

  saveQueue([]);
  return { ok: true, remaining: 0 };
}

export function sortAppointments<T extends { date: string; start_time: string }>(list: T[]): T[] {
  return [...list].sort((a, b) => a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time));
}

export function sortDeadlines<T extends { filing_deadline: string | null; writing_deadline: string }>(list: T[]): T[] {
  return [...list].sort((a, b) => {
    const aDate = a.filing_deadline ?? a.writing_deadline;
    const bDate = b.filing_deadline ?? b.writing_deadline;
    return aDate.localeCompare(bDate);
  });
}

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Deadline, DeadlineInput } from '@/types';
import {
  readCache, writeCache, CACHE_KEYS, enqueue, cancelPendingInsert,
  QUEUE_CHANGED_EVENT, sortDeadlines,
} from '@/lib/offline';

export function useDeadlines() {
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('deadlines')
      .select('*')
      .order('filing_deadline', { ascending: true, nullsFirst: false });
    if (error) {
      console.error('Error fetching deadlines:', error);
      const cached = readCache<Deadline[]>(CACHE_KEYS.deadlines);
      setDeadlines(cached ? sortDeadlines(cached) : []);
    } else {
      const rows = (data as Deadline[]) ?? [];
      setDeadlines(sortDeadlines(rows));
      writeCache(CACHE_KEYS.deadlines, rows);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const cached = readCache<Deadline[]>(CACHE_KEYS.deadlines);
    if (cached) {
      setDeadlines(sortDeadlines(cached));
      setLoading(false);
    }
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    const refresh = () => fetchAll();
    window.addEventListener(QUEUE_CHANGED_EVENT, refresh);
    window.addEventListener('online', refresh);
    return () => {
      window.removeEventListener(QUEUE_CHANGED_EVENT, refresh);
      window.removeEventListener('online', refresh);
    };
  }, [fetchAll]);

  const create = useCallback(async (input: DeadlineInput): Promise<Deadline | null> => {
    if (navigator.onLine) {
      const { data, error } = await supabase
        .from('deadlines')
        .insert(input)
        .select()
        .single();
      if (error) {
        console.error('Error creating deadline:', error);
        return null;
      }
      await fetchAll();
      return data as Deadline;
    }

    const localId = crypto.randomUUID();
    const now = new Date().toISOString();
    const local: Deadline = {
      id: localId,
      ...input,
      party_name: input.party_name ?? null,
      filing_deadline: input.filing_deadline ?? null,
      notes: input.notes ?? null,
      created_at: now,
      updated_at: now,
    };
    setDeadlines((prev) => sortDeadlines([...prev, local]));
    writeCache(CACHE_KEYS.deadlines, [...readCache<Deadline[]>(CACHE_KEYS.deadlines) ?? [], local]);
    enqueue('deadlines', 'insert', local as unknown as Record<string, unknown>);
    return local;
  }, [fetchAll]);

  const update = useCallback(async (id: string, input: Partial<DeadlineInput>): Promise<boolean> => {
    if (navigator.onLine) {
      const { error } = await supabase
        .from('deadlines')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) {
        console.error('Error updating deadline:', error);
        return false;
      }
      await fetchAll();
      return true;
    }

    const now = new Date().toISOString();
    setDeadlines((prev) => sortDeadlines(
      prev.map((d) => (d.id === id ? { ...d, ...input, updated_at: now } as Deadline : d))
    ));
    const cached = readCache<Deadline[]>(CACHE_KEYS.deadlines) ?? [];
    writeCache(CACHE_KEYS.deadlines, cached.map((d) => (d.id === id ? { ...d, ...input, updated_at: now } : d)));
    enqueue('deadlines', 'update', { id, ...input, updated_at: now });
    return true;
  }, [fetchAll]);

  const remove = useCallback(async (id: string): Promise<boolean> => {
    if (navigator.onLine) {
      const { error } = await supabase
        .from('deadlines')
        .delete()
        .eq('id', id);
      if (error) {
        console.error('Error deleting deadline:', error);
        return false;
      }
      await fetchAll();
      return true;
    }

    setDeadlines((prev) => prev.filter((d) => d.id !== id));
    const cached = readCache<Deadline[]>(CACHE_KEYS.deadlines) ?? [];
    writeCache(CACHE_KEYS.deadlines, cached.filter((d) => d.id !== id));
    const isLocalOnly = cancelPendingInsert('deadlines', id);
    if (!isLocalOnly) enqueue('deadlines', 'delete', { id });
    return true;
  }, [fetchAll]);

  return { deadlines, loading, create, update, remove, refetch: fetchAll };
}

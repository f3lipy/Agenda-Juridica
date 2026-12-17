import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Appointment, AppointmentInput } from '@/types';
import {
  readCache, writeCache, CACHE_KEYS, enqueue, flushQueue,
  cancelPendingInsert, QUEUE_CHANGED_EVENT, sortAppointments,
} from '@/lib/offline';

export function useAppointments() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .order('date', { ascending: true })
      .order('start_time', { ascending: true });
    if (error) {
      console.error('Error fetching appointments:', error);
      const cached = readCache<Appointment[]>(CACHE_KEYS.appointments);
      setAppointments(cached ? sortAppointments(cached) : []);
    } else {
      const rows = (data as Appointment[]) ?? [];
      setAppointments(sortAppointments(rows));
      writeCache(CACHE_KEYS.appointments, rows);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const cached = readCache<Appointment[]>(CACHE_KEYS.appointments);
    if (cached) {
      setAppointments(sortAppointments(cached));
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

  const create = useCallback(async (input: AppointmentInput): Promise<Appointment | null> => {
    if (navigator.onLine) {
      const { data, error } = await supabase
        .from('appointments')
        .insert(input)
        .select()
        .single();
      if (error) {
        console.error('Error creating appointment:', error);
        return null;
      }
      await fetchAll();
      return data as Appointment;
    }

    const localId = crypto.randomUUID();
    const now = new Date().toISOString();
    const local: Appointment = {
      id: localId,
      ...input,
      end_time: input.end_time ?? null,
      location: input.location ?? null,
      process_number: input.process_number ?? null,
      legal_area: input.legal_area ?? null,
      notes: input.notes ?? null,
      created_at: now,
      updated_at: now,
    };
    setAppointments((prev) => sortAppointments([...prev, local]));
    writeCache(CACHE_KEYS.appointments, [...readCache<Appointment[]>(CACHE_KEYS.appointments) ?? [], local]);
    enqueue('appointments', 'insert', local as unknown as Record<string, unknown>);
    return local;
  }, [fetchAll]);

  const update = useCallback(async (id: string, input: Partial<AppointmentInput>): Promise<boolean> => {
    if (navigator.onLine) {
      const { error } = await supabase
        .from('appointments')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) {
        console.error('Error updating appointment:', error);
        return false;
      }
      await fetchAll();
      return true;
    }

    const now = new Date().toISOString();
    setAppointments((prev) => sortAppointments(
      prev.map((a) => (a.id === id ? { ...a, ...input, updated_at: now } as Appointment : a))
    ));
    const cached = readCache<Appointment[]>(CACHE_KEYS.appointments) ?? [];
    writeCache(CACHE_KEYS.appointments, cached.map((a) => (a.id === id ? { ...a, ...input, updated_at: now } : a)));
    enqueue('appointments', 'update', { id, ...input, updated_at: now });
    return true;
  }, [fetchAll]);

  const remove = useCallback(async (id: string): Promise<boolean> => {
    if (navigator.onLine) {
      const { error } = await supabase
        .from('appointments')
        .delete()
        .eq('id', id);
      if (error) {
        console.error('Error deleting appointment:', error);
        return false;
      }
      await fetchAll();
      return true;
    }

    setAppointments((prev) => prev.filter((a) => a.id !== id));
    const cached = readCache<Appointment[]>(CACHE_KEYS.appointments) ?? [];
    writeCache(CACHE_KEYS.appointments, cached.filter((a) => a.id !== id));
    const isLocalOnly = cancelPendingInsert('appointments', id);
    if (!isLocalOnly) enqueue('appointments', 'delete', { id });
    return true;
  }, [fetchAll]);

  return { appointments, loading, create, update, remove, refetch: fetchAll };
}

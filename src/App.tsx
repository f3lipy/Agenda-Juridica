import { useState, useEffect } from 'react';
import { Calendar } from '@/components/Calendar';
import { DayView } from '@/components/DayView';
import { Dashboard } from '@/components/Dashboard';
import { DeadlinesView } from '@/components/DeadlinesView';
import { Modal } from '@/components/Modal';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ConnectionBanner } from '@/components/ConnectionBanner';
import { AppointmentForm } from '@/components/AppointmentForm';
import { DeadlineForm } from '@/components/DeadlineForm';
import { ToastProvider, useToast } from '@/hooks/useToast';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { SignInPage } from '@/components/SignInPage';
import { PasswordResetPage } from '@/components/PasswordResetPage';
import { useAppointments } from '@/hooks/useAppointments';
import { useDeadlines } from '@/hooks/useDeadlines';
import { Appointment, Deadline, AppointmentInput, DeadlineInput, DeadlineStatus } from '@/types';
import { dateFromString, todayString } from '@/lib/constants';
import { flushQueue, queueSize } from '@/lib/offline';
import { Scale, Calendar as CalendarIcon, LayoutDashboard, FileClock, Plus, LogOut, Menu, X } from 'lucide-react';

type View = 'dashboard' | 'calendar' | 'deadlines';

function AppContent() {
  const { show } = useToast();
  const { user, signOut } = useAuth();
  const { appointments, create: createAppt, update: updateAppt, remove: removeAppt } = useAppointments();
  const { deadlines, create: createDeadline, update: updateDeadline, remove: removeDeadline } = useDeadlines();

  const [view, setView] = useState<View>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [calendarMonth, setCalendarMonth] = useState(() => dateFromString(todayString()));

  const [apptModal, setApptModal] = useState<{ open: boolean; edit?: Appointment | null }>({ open: false });
  const [deadlineModal, setDeadlineModal] = useState<{ open: boolean; edit?: Deadline | null }>({ open: false });
  const [confirm, setConfirm] = useState<{ open: boolean; message: string; action: () => void }>({ open: false, message: '', action: () => {} });

  useEffect(() => {
    const overdue = deadlines.filter((d) => {
      if (d.status === 'concluido') return false;
      const days = daysUntilCalc(d);
      return days < 0;
    });
    if (overdue.length > 0) {
      show(`${overdue.length} prazo${overdue.length > 1 ? 's' : ''} atrasado${overdue.length > 1 ? 's' : ''} — verifique a seção de Prazos`, 'error');
    }
  }, [deadlines, show]);

  const daysUntilCalc = (d: Deadline) => {
    const date = d.filing_deadline ?? d.writing_deadline;
    const target = dateFromString(date);
    const today = dateFromString(todayString());
    today.setHours(0, 0, 0, 0);
    return Math.round((target.getTime() - today.getTime()) / 86400000);
  };

  const handleCreateAppt = async (input: AppointmentInput) => {
    return await createAppt(input);
  };

  const handleUpdateAppt = async (input: AppointmentInput) => {
    if (!apptModal.edit) return null;
    const ok = await updateAppt(apptModal.edit.id, input);
    return ok ? { id: apptModal.edit.id } : null;
  };

  const handleCreateDeadline = async (input: DeadlineInput) => {
    return await createDeadline(input);
  };

  const handleUpdateDeadline = async (input: DeadlineInput) => {
    if (!deadlineModal.edit) return null;
    const ok = await updateDeadline(deadlineModal.edit.id, input);
    return ok ? { id: deadlineModal.edit.id } : null;
  };

  const handleDeleteAppt = (id: string) => {
    setConfirm({
      open: true,
      message: 'Excluir este compromisso? Esta ação não pode ser desfeita.',
      action: async () => {
        const ok = await removeAppt(id);
        show(ok ? 'Compromisso excluído' : 'Erro ao excluir', ok ? 'success' : 'error');
      },
    });
  };

  const handleDeleteDeadline = (id: string) => {
    setConfirm({
      open: true,
      message: 'Excluir este prazo? Esta ação não pode ser desfeita.',
      action: async () => {
        const ok = await removeDeadline(id);
        show(ok ? 'Prazo excluído' : 'Erro ao excluir', ok ? 'success' : 'error');
      },
    });
  };

  const handleUpdateStatus = async (id: string, status: DeadlineStatus) => {
    const ok = await updateDeadline(id, { status });
    show(ok ? 'Status atualizado' : 'Erro ao atualizar', ok ? 'success' : 'error');
  };

  useEffect(() => {
    const tryFlush = async () => {
      if (navigator.onLine && queueSize() > 0) {
        const result = await flushQueue();
        if (result.ok) {
          show('Alterações sincronizadas com sucesso', 'success');
        } else {
          show('Não foi possível sincronizar todas as alterações', 'error');
        }
      }
    };
    window.addEventListener('online', tryFlush);
    tryFlush();
    return () => window.removeEventListener('online', tryFlush);
  }, [show]);

  const navItems: { key: View; label: string; icon: typeof LayoutDashboard }[] = [
    { key: 'dashboard', label: 'Painel', icon: LayoutDashboard },
    { key: 'calendar', label: 'Calendário', icon: CalendarIcon },
    { key: 'deadlines', label: 'Prazos', icon: FileClock },
  ];

  return (
    <div className="min-h-screen bg-ink-50 flex flex-col">
      <ConnectionBanner />
      <div className="flex flex-1 min-h-0">
      {/* Sidebar */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-ink-800 bg-ink-950">
        <div className="px-5 py-6">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-ink-900 flex items-center justify-center">
              <Scale size={20} className="text-gold-400" />
            </div>
            <div>
              <h1 className="font-serif text-base font-bold text-white leading-tight">Agenda</h1>
              <p className="text-xs text-ink-300">Jurídica</p>
            </div>
          </div>
        </div>

        <nav className="px-3 flex-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setView(item.key)}
              className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all mb-1 ${
                view === item.key
                  ? 'bg-gradient-to-br from-gold-400 to-gold-600 text-ink-950 shadow-sm shadow-gold-900/20'
                  : 'text-ink-200 hover:bg-ink-900'
              }`}
            >
              <item.icon size={18} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-3">
          <button
            onClick={() => setApptModal({ open: true })}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 px-4 py-2.5 text-sm font-semibold text-ink-950 hover:brightness-110 transition-all shadow-sm shadow-gold-900/20"
          >
            <Plus size={16} />
            Novo compromisso
          </button>
          <button
            onClick={() => setDeadlineModal({ open: true })}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-ink-700 px-4 py-2.5 text-sm font-medium text-ink-200 hover:bg-ink-900 transition-colors mt-2"
          >
            <Plus size={16} />
            Novo prazo
          </button>
        </div>

        <div className="p-3 border-t border-ink-800">
          <div className="flex items-center gap-2.5 px-2 py-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-gold-400 flex items-center justify-center text-sm font-semibold text-ink-950">
              {(user?.email ?? 'A').charAt(0).toUpperCase()}
            </div>
            <span className="text-sm font-medium text-white truncate">{user?.email?.replace('@agenda.com', '') ?? 'Usuário'}</span>
          </div>
          <button
            onClick={() => signOut()}
            className="w-full flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink-300 hover:bg-rose-950/40 hover:text-rose-300 transition-colors"
          >
            <LogOut size={16} />
            Sair
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          onClick={() => setMobileMenuOpen(false)}
          className="md:hidden fixed inset-0 z-40 bg-ink-950/60 backdrop-blur-sm"
        />
      )}
      <aside
        className={`md:hidden fixed inset-y-0 left-0 z-50 flex w-[min(82vw,18rem)] flex-col bg-ink-950 shadow-2xl shadow-ink-950/40 transition-transform duration-300 ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}
        aria-hidden={!mobileMenuOpen}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-ink-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-ink-900 flex items-center justify-center">
              <Scale size={20} className="text-gold-400" />
            </div>
            <div>
              <h1 className="font-serif text-base font-bold text-white leading-tight">Agenda</h1>
              <p className="text-xs text-ink-300">Jurídica</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-ink-300 hover:bg-ink-900 hover:text-white transition-colors"
            aria-label="Fechar menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="px-3 py-5 flex-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => {
                setView(item.key);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all mb-1 ${
                view === item.key
                  ? 'bg-gradient-to-br from-gold-400 to-gold-600 text-ink-950 shadow-sm shadow-gold-900/20'
                  : 'text-ink-200 hover:bg-ink-900'
              }`}
            >
              <item.icon size={18} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-3">
          <button
            onClick={() => {
              setApptModal({ open: true });
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 px-4 py-3 text-sm font-semibold text-ink-950 hover:brightness-110 transition-all shadow-sm shadow-gold-900/20"
          >
            <Plus size={16} />
            Novo compromisso
          </button>
          <button
            onClick={() => {
              setDeadlineModal({ open: true });
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-ink-700 px-4 py-3 text-sm font-medium text-ink-200 hover:bg-ink-900 transition-colors mt-2"
          >
            <Plus size={16} />
            Novo prazo
          </button>
        </div>

        <div className="p-3 border-t border-ink-800">
          <div className="flex items-center gap-2.5 px-2 py-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-gold-400 flex items-center justify-center text-sm font-semibold text-ink-950">
              {(user?.email ?? 'A').charAt(0).toUpperCase()}
            </div>
            <span className="text-sm font-medium text-white truncate">{user?.email?.replace('@agenda.com', '') ?? 'Usuário'}</span>
          </div>
          <button
            onClick={() => signOut()}
            className="w-full flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink-300 hover:bg-rose-950/40 hover:text-rose-300 transition-colors"
          >
            <LogOut size={16} />
            Sair
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0 overflow-x-hidden">
        {/* Mobile header */}
        <div className="md:hidden flex items-center justify-between gap-3 px-5 py-4 border-b border-ink-100 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-ink-900 flex items-center justify-center">
              <Scale size={18} className="text-gold-400" />
            </div>
            <h1 className="font-serif text-lg font-bold text-ink-900">Agenda Jurídica</h1>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-ink-950 text-white hover:bg-ink-800 transition-colors"
            aria-label="Abrir menu"
          >
            <Menu size={20} />
          </button>
        </div>

        <div className="p-5 md:p-8 max-w-7xl mx-auto pb-8">
          {view === 'dashboard' && (
            <Dashboard
              appointments={appointments}
              deadlines={deadlines}
              onSelectDate={(date) => {
                setSelectedDate(date);
                setCalendarMonth(dateFromString(date));
                setView('calendar');
              }}
              onGoToDeadlines={() => setView('deadlines')}
            />
          )}

          {view === 'calendar' && (
            <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-5">
              <Calendar
                appointments={appointments}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                month={calendarMonth}
                onMonthChange={setCalendarMonth}
              />
              <DayView
                date={selectedDate}
                appointments={appointments}
                onEdit={(appt) => setApptModal({ open: true, edit: appt })}
                onDelete={handleDeleteAppt}
                onAdd={() => setApptModal({ open: true })}
              />
            </div>
          )}

          {view === 'deadlines' && (
            <DeadlinesView
              deadlines={deadlines}
              onEdit={(d) => setDeadlineModal({ open: true, edit: d })}
              onDelete={handleDeleteDeadline}
              onAdd={() => setDeadlineModal({ open: true })}
              onUpdateStatus={handleUpdateStatus}
            />
          )}
        </div>
      </main>

      {/* Modals */}
      <Modal
        open={apptModal.open}
        onClose={() => setApptModal({ open: false })}
        title={apptModal.edit ? 'Editar compromisso' : 'Novo compromisso'}
        subtitle={apptModal.edit ? 'Atualize os detalhes do compromisso' : 'Adicione um compromisso à agenda'}
        maxWidth="max-w-xl"
      >
        <AppointmentForm
          initial={apptModal.edit}
          defaultDate={selectedDate}
          onSubmit={apptModal.edit ? handleUpdateAppt : handleCreateAppt}
          onClose={() => setApptModal({ open: false })}
        />
      </Modal>

      <Modal
        open={deadlineModal.open}
        onClose={() => setDeadlineModal({ open: false })}
        title={deadlineModal.edit ? 'Editar prazo' : 'Novo prazo'}
        subtitle={deadlineModal.edit ? 'Atualize os detalhes do prazo' : 'Cadastre um prazo processual'}
        maxWidth="max-w-xl"
      >
        <DeadlineForm
          initial={deadlineModal.edit}
          onSubmit={deadlineModal.edit ? handleUpdateDeadline : handleCreateDeadline}
          onClose={() => setDeadlineModal({ open: false })}
        />
      </Modal>

      <ConfirmDialog
        open={confirm.open}
        title="Confirmar exclusão"
        message={confirm.message}
        confirmLabel="Excluir"
        onConfirm={confirm.action}
        onClose={() => setConfirm({ open: false, message: '', action: () => {} })}
      />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Root />
      </ToastProvider>
    </AuthProvider>
  );
}

function Root() {
  const { user, loading, recovery } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-ink-950 flex items-center justify-center">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center animate-pulse-soft">
          <Scale size={22} className="text-ink-950" />
        </div>
      </div>
    );
  }

  if (recovery) return <PasswordResetPage />;
  if (!user) return <SignInPage />;

  return <AppContent />;
}

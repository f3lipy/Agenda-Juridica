import { useEffect, useState } from 'react';
import { QUEUE_CHANGED_EVENT, queueSize } from '@/lib/offline';
import { WifiOff, CloudUpload } from 'lucide-react';

export function ConnectionBanner() {
  const [online, setOnline] = useState(navigator.onLine);
  const [pending, setPending] = useState(queueSize());

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine);
    const updateQueue = () => setPending(queueSize());
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    window.addEventListener(QUEUE_CHANGED_EVENT, updateQueue);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
      window.removeEventListener(QUEUE_CHANGED_EVENT, updateQueue);
    };
  }, []);

  if (online && pending === 0) return null;

  return (
    <div
      className={`flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium ${
        online ? 'bg-gold-100 text-gold-800' : 'bg-ink-800 text-white'
      }`}
    >
      {online ? (
        <>
          <CloudUpload size={14} />
          Sincronizando {pending} {pending === 1 ? 'alteração' : 'alterações'}...
        </>
      ) : (
        <>
          <WifiOff size={14} />
          Você está offline — as alterações serão sincronizadas quando a conexão voltar
          {pending > 0 && ` (${pending} pendente${pending === 1 ? '' : 's'})`}
        </>
      )}
    </div>
  );
}

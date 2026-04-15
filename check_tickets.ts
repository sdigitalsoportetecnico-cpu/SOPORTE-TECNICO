import React, { useState } from 'react';
import { Search, MapPin, User, Calendar, Clock, CheckCircle2, AlertCircle, ArrowLeft, History } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TicketTrackingProps {
  onBack?: () => void;
}

export default function TicketTracking({ onBack }: TicketTrackingProps) {
  const [ticketNumber, setTicketNumber] = useState('');
  const [ticket, setTicket] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketNumber.trim()) return;

    setLoading(true);
    setError(null);
    setTicket(null);

    try {
      const res = await fetch(`/api/tickets/track/${ticketNumber.trim().toUpperCase()}`);
      if (res.ok) {
        const data = await res.json();
        setTicket(data);
      } else {
        const data = await res.json();
        setError(data.error || 'No se pudo encontrar el ticket');
      }
    } catch (err) {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDIENTE': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      case 'EN_TALLER': return 'text-blue-500 bg-blue-500/10 border-blue-500/20';
      case 'RESUELTO': return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
      default: return 'text-zinc-500 bg-zinc-500/10 border-zinc-500/20';
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 font-sans">
      <div className="max-w-2xl mx-auto pt-12">
        <div className="flex items-center gap-4 mb-8">
          <button 
            onClick={() => {
              if (onBack) {
                onBack();
              } else {
                window.location.href = '/';
              }
            }}
            className="w-10 h-10 rounded-full bg-zinc-900 flex items-center justify-center hover:bg-zinc-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Seguimiento de Ticket</h1>
            <p className="text-zinc-500">Consulta el estado de tu reparación en tiempo real</p>
          </div>
        </div>

        <form onSubmit={handleTrack} className="relative mb-12">
          <input
            type="text"
            placeholder="Introduce tu número de ticket (ej. CAT-0001)"
            value={ticketNumber}
            onChange={(e) => setTicketNumber(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl px-6 py-4 pl-14 text-lg focus:outline-none focus:border-emerald-500/50 transition-all"
          />
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-500 w-5 h-5" />
          <button 
            type="submit"
            disabled={loading}
            className="absolute right-3 top-1/2 -translate-y-1/2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-xl font-bold transition-all disabled:opacity-50"
          >
            {loading ? 'Buscando...' : 'Consultar'}
          </button>
        </form>

        <AnimatePresence mode="wait">
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-center gap-3 text-red-500"
            >
              <AlertCircle className="w-5 h-5" />
              {error}
            </motion.div>
          )}

          {ticket && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Status Header */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1 block">Ticket #{ticket.ticketNumber}</span>
                    <h2 className="text-2xl font-bold">{ticket.centro}</h2>
                  </div>
                  <span className={`px-4 py-1.5 rounded-full text-xs font-bold border ${getStatusColor(ticket.estado)}`}>
                    {ticket.estado}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="flex items-center gap-3 text-zinc-400">
                    <User className="w-4 h-4" />
                    <span className="text-sm">{ticket.nombre}</span>
                  </div>
                  <div className="flex items-center gap-3 text-zinc-400">
                    <Calendar className="w-4 h-4" />
                    <span className="text-sm">{new Date(ticket.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              {/* Timeline / Audit Logs */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8">
                <div className="flex items-center gap-2 mb-8">
                  <History className="w-5 h-5 text-emerald-500" />
                  <h3 className="text-lg font-bold">Historial de Actividad</h3>
                </div>

                <div className="space-y-8 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-800">
                  {ticket.auditLogs && ticket.auditLogs.length > 0 ? (
                    ticket.auditLogs.map((log: any, idx: number) => (
                      <div key={idx} className="relative pl-10">
                        <div className={`absolute left-0 top-1.5 w-6 h-6 rounded-full border-4 border-black flex items-center justify-center ${idx === 0 ? 'bg-emerald-500' : 'bg-zinc-800'}`}>
                          {idx === 0 && <CheckCircle2 className="w-3 h-3 text-black" />}
                        </div>
                        <div>
                          <p className="font-bold text-white mb-1">{log.accion}</p>
                          <p className="text-sm text-zinc-400 mb-2">{log.detalles}</p>
                          <p className="text-[10px] text-zinc-600 font-mono uppercase">
                            {new Date(log.fecha).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-zinc-500 text-center py-4">No hay actividad registrada aún.</p>
                  )}
                </div>
              </div>

              {/* Technical Details if Resolved */}
              {ticket.estado === 'RESUELTO' && ticket.cierre && (
                <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-3xl p-8">
                  <h3 className="text-lg font-bold text-emerald-500 mb-4">Detalles de Resolución</h3>
                  <div className="space-y-4">
                    <div>
                      <span className="text-xs font-bold text-emerald-500/50 uppercase tracking-widest block mb-1">Trabajos Realizados</span>
                      <p className="text-zinc-300">{ticket.cierre.trabajosRealizados}</p>
                    </div>
                    {ticket.cierre.repuestos && (
                      <div>
                        <span className="text-xs font-bold text-emerald-500/50 uppercase tracking-widest block mb-1">Repuestos Utilizados</span>
                        <p className="text-zinc-300">{ticket.cierre.repuestos}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

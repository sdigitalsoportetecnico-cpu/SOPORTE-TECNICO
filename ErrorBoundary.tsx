import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { z } from 'zod';
import { 
  Ticket as TicketIcon, 
  Send, 
  CheckCircle2, 
  ArrowLeft, 
  Building2, 
  User, 
  Phone, 
  FileText,
  AlertCircle,
  ChevronDown
} from 'lucide-react';
import { CAPS_LIST } from '../constants';

const ticketSchema = z.object({
  centro: z.string().min(1, 'Por favor, selecciona un Centro / CAPS.'),
  nombre: z.string().min(3, 'El nombre debe tener al menos 3 caracteres.'),
  telefono: z.string().min(6, 'El teléfono debe tener al menos 6 caracteres.'),
  tipo: z.string(),
  descripcion: z.string().min(10, 'La descripción debe tener al menos 10 caracteres.')
});

interface PublicTicketFormProps {
  onBack: () => void;
  initialCentro?: string;
}

export default function PublicTicketForm({ onBack, initialCentro }: PublicTicketFormProps) {
  const [formData, setFormData] = useState({
    centro: initialCentro || '',
    nombre: '',
    telefono: '',
    tipo: 'SOFTWARE',
    descripcion: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Zod Validation
    const validation = ticketSchema.safeParse(formData);
    if (!validation.success) {
      setError(validation.error.issues[0].message);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      console.log('Ticket creation response:', data);

      if (res.ok) {
        if (data && data.ticketNumber) {
          setSuccess(data.ticketNumber);
          setFormData({
            centro: '',
            nombre: '',
            telefono: '',
            tipo: 'SOFTWARE',
            descripcion: ''
          });
        } else {
          console.error('Ticket created but ticketNumber is missing:', data);
          setError('El ticket fue creado pero no se recibió el número de seguimiento.');
        }
      } else {
        setError(data?.error || 'No se pudo crear el ticket. Inténtalo de nuevo.');
      }
    } catch (err) {
      console.error('Error in handleSubmit:', err);
      setError('Error de conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950 p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl p-8 text-center shadow-2xl"
        >
          <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="text-emerald-500 w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">¡Ticket Creado!</h2>
          <p className="text-zinc-400 mb-6">Tu solicitud ha sido registrada con éxito.</p>
          
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 mb-8">
            <p className="text-xs text-zinc-500 uppercase tracking-widest font-bold mb-1">Número de Seguimiento</p>
            <p className="text-3xl font-mono font-bold text-emerald-500 tracking-tighter">
              {typeof success === 'string' ? success : String(success)}
            </p>
          </div>

          <button 
            onClick={() => setSuccess(null)}
            className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-4 rounded-2xl transition-all mb-4"
          >
            Crear otro ticket
          </button>
          <button 
            onClick={onBack}
            className="text-zinc-500 hover:text-zinc-300 text-sm font-medium transition-all"
          >
            Volver al inicio
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 p-4 md:p-8 flex items-center justify-center">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl"
      >
        <div className="p-8 md:p-12">
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-zinc-500 hover:text-emerald-500 transition-all mb-8 group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span className="text-sm font-bold uppercase tracking-widest">Volver</span>
          </button>

          <div className="flex items-center gap-4 mb-10">
            <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center">
              <TicketIcon className="text-emerald-500 w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white uppercase tracking-tight">SOPORTE <span className="text-emerald-500">TÉCNICO</span></h1>
              <p className="text-zinc-400 mt-1">Dirección de Salud Digital - Ministerio de Salud - Catamarca</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Centro / CAPS</label>
                <div className="relative">
                  <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
                  <select
                    required
                    value={formData.centro}
                    onChange={(e) => setFormData({...formData, centro: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 pl-12 pr-10 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all appearance-none"
                  >
                    <option value="" disabled>Selecciona un centro</option>
                    {CAPS_LIST.map(caps => (
                      <option key={caps} value={caps}>{caps}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Tu Nombre</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
                  <input
                    required
                    type="text"
                    value={formData.nombre}
                    onChange={(e) => setFormData({...formData, nombre: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    placeholder="Nombre completo"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Teléfono de Contacto</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
                  <input
                    required
                    type="tel"
                    value={formData.telefono}
                    onChange={(e) => setFormData({...formData, telefono: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    placeholder="Ej: 11 2233-4455"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Tipo de Problema</label>
                <div className="relative">
                  <AlertCircle className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
                  <select
                    value={formData.tipo}
                    onChange={(e) => setFormData({...formData, tipo: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all appearance-none"
                  >
                    <option value="SOFTWARE">Software / Sistema</option>
                    <option value="HARDWARE">Hardware / PC</option>
                    <option value="REDES">Redes / Internet</option>
                    <option value="IMPRESORA">Impresora / Periférico</option>
                    <option value="OTRO">Otro</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Descripción del Problema</label>
              <div className="relative">
                <FileText className="absolute left-4 top-6 w-5 h-5 text-zinc-600" />
                <textarea
                  required
                  rows={4}
                  value={formData.descripcion}
                  onChange={(e) => setFormData({...formData, descripcion: e.target.value})}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all resize-none"
                  placeholder="Describe detalladamente el inconveniente..."
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-500 text-sm p-4 rounded-2xl flex items-center gap-3">
                <AlertCircle className="w-5 h-5 shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold py-5 rounded-2xl transition-all flex items-center justify-center gap-3 shadow-xl shadow-emerald-600/20 text-lg"
            >
              {loading ? (
                <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Enviar Solicitud
                </>
              )}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

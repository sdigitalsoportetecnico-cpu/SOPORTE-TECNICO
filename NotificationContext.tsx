import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LogIn, User, Lock, Loader2, Ticket, ShieldCheck, X, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LoginProps {
  onShowPublicForm: () => void;
  onShowTracking: () => void;
}

export default function Login({ onShowPublicForm, onShowTracking }: LoginProps) {
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario, password }),
      });
      const data = await res.json();
      if (res.ok) {
        login(data.token, data.user);
      } else {
        setError(data.error || 'Error al iniciar sesión');
      }
    } catch (err) {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Decoration */}
      <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-emerald-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Main Content: Support Ticket Focus */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-2xl text-center space-y-12 z-10"
      >
        <div className="space-y-4">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-500/10 rounded-3xl mb-4">
            <Ticket className="text-emerald-500 w-10 h-10" />
          </div>
          <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight">
            SOPORTE <span className="text-emerald-500">TÉCNICO</span>
          </h1>
          <p className="text-zinc-400 text-lg md:text-xl max-w-lg mx-auto leading-relaxed">
            Dirección de Salud Digital - Ministerio de Salud - Catamarca
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <button 
            onClick={onShowPublicForm}
            className="group relative bg-emerald-600 hover:bg-emerald-500 text-white p-8 rounded-[2.5rem] transition-all duration-300 shadow-2xl shadow-emerald-600/20 flex flex-col items-center gap-4 border border-emerald-400/20 overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <Ticket className="w-12 h-12 mb-2 group-hover:scale-110 transition-transform duration-300" />
            <div className="text-center">
              <span className="block text-2xl font-black uppercase tracking-wider">Crear Ticket</span>
              <span className="text-emerald-100/70 text-sm font-medium">Reportar fallas de Software o Hardware</span>
            </div>
          </button>

          <button 
            onClick={onShowTracking}
            className="group relative bg-zinc-900 hover:bg-zinc-800 text-white p-8 rounded-[2.5rem] transition-all duration-300 flex flex-col items-center gap-4 border border-zinc-800 overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <Search className="w-12 h-12 mb-2 group-hover:scale-110 transition-transform duration-300 text-emerald-500" />
            <div className="text-center">
              <span className="block text-2xl font-black uppercase tracking-wider">Seguimiento</span>
              <span className="text-zinc-500 text-sm font-medium">Consulta el estado de tu ticket</span>
            </div>
          </button>
        </div>
      </motion.div>

      {/* Bottom Left: Authorized Access */}
      <div className="absolute bottom-8 left-8 z-20">
        <button 
          onClick={() => setShowLoginModal(true)}
          className="flex items-center gap-3 px-5 py-3 bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800 rounded-2xl text-zinc-400 hover:text-white transition-all group"
        >
          <ShieldCheck className="w-5 h-5 text-zinc-600 group-hover:text-emerald-500 transition-colors" />
          <span className="text-sm font-bold uppercase tracking-widest">Acceso Autorizado</span>
        </button>
      </div>

      {/* Login Modal */}
      <AnimatePresence>
        {showLoginModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLoginModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-[2rem] p-8 shadow-2xl"
            >
              <button 
                onClick={() => setShowLoginModal(false)}
                className="absolute top-6 right-6 text-zinc-500 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="flex flex-col items-center mb-8">
                <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-4">
                  <LogIn className="text-emerald-500 w-7 h-7" />
                </div>
                <h2 className="text-2xl font-bold text-white">SOPORTE TÉCNICO</h2>
                <p className="text-zinc-400 text-sm mt-1">Dirección de Salud Digital</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Nombre de Usuario</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
                    <input
                      type="text"
                      required
                      value={usuario}
                      onChange={(e) => setUsuario(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                      placeholder="admin"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Contraseña</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                      placeholder="••••••••"
                    />
                  </div>
                </div>

                {error && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-500 text-sm p-4 rounded-2xl text-center font-medium">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-3 shadow-xl shadow-emerald-600/20"
                >
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Entrar al Panel'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

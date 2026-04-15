import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import PublicTicketForm from './components/PublicTicketForm';

import TicketTracking from './components/TicketTracking';
import { Toaster } from 'sonner';

import { ErrorBoundary } from './components/ErrorBoundary';

function AppContent() {
  const { user, loading } = useAuth();
  const [showPublicForm, setShowPublicForm] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const path = window.location.pathname;
    return params.get('form') === 'ticket' || path === '/solicitar';
  });
  const [showTracking, setShowTracking] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const path = window.location.pathname;
    return params.get('track') === 'true' || path === '/seguimiento';
  });
  const [preselectedCentro, setPreselectedCentro] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const centro = params.get('centro');
    if (centro) {
      setPreselectedCentro(decodeURIComponent(centro));
    }
  }, []);

  const handleBack = () => {
    setShowPublicForm(false);
    setShowTracking(false);
    window.history.pushState(null, '', '/');
  };

  if (showPublicForm) {
    return (
      <PublicTicketForm 
        onBack={handleBack} 
        initialCentro={preselectedCentro || undefined}
      />
    );
  }

  if (showTracking) {
    return <TicketTracking onBack={handleBack} />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (user) {
    return (
      <NotificationProvider>
        <Dashboard />
        <Toaster position="top-right" richColors />
      </NotificationProvider>
    );
  }

  return (
    <Login 
      onShowPublicForm={() => {
        setShowPublicForm(true);
        window.history.pushState(null, '', '/solicitar');
      }} 
      onShowTracking={() => {
        setShowTracking(true);
        window.history.pushState(null, '', '/seguimiento');
      }}
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ErrorBoundary>
        <AppContent />
      </ErrorBoundary>
    </AuthProvider>
  );
}

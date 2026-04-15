import React, { useState, useEffect, useRef } from 'react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { useAuth } from '../contexts/AuthContext';
import { 
  Plus, 
  Search, 
  Filter, 
  LogOut, 
  User as UserIcon, 
  Ticket as TicketIcon, 
  CheckCircle2, 
  Clock, 
  Wrench, 
  AlertCircle,
  ChevronRight,
  MoreVertical,
  Trash2,
  Users,
  ChevronDown,
  Phone,
  Info,
  Package,
  CheckSquare,
  Calendar,
  LayoutDashboard,
  History,
  Download,
  Printer,
  BarChart3,
  Bell,
  QrCode,
  CheckCircle,
  TrendingUp,
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
  Settings,
  X,
  Copy,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import { useNotifications } from '../contexts/NotificationContext';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  Cell, 
  PieChart as RePieChart, 
  Pie 
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { CAPS_LIST } from '../constants';

interface Ticket {
  id: number;
  ticketNumber: string;
  centro: string;
  nombre: string;
  telefono: string;
  tipo: string;
  descripcion: string;
  estado: 'PENDIENTE' | 'EN_PROCESO' | 'EN_TALLER' | 'RESUELTO';
  fecha: string;
  asignadoAId?: number;
  asignadoA?: { nombre: string };
  retiro?: {
    tipoEquipo: string;
    descripcion: string;
    inventario?: string;
    responsable: string;
    fecha: string;
    tecnico: { nombre: string };
  };
  cierre?: {
    trabajosRealizados: string[];
    observaciones: string;
    fecha: string;
    tecnico: { nombre: string };
  };
}

interface Technician {
  id: number;
  nombre: string;
  activo: boolean;
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead, preferences, subscribeToPush, updatePreferences, isSubscribed } = useNotifications();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState<Ticket | null>(null);
  const [selectedTechId, setSelectedTechId] = useState<string>('');
  const [filter, setFilter] = useState('TODOS');
  const [activeTab, setActiveTab] = useState<'TICKETS' | 'USERS' | 'STATS' | 'SPARE_PARTS' | 'QR_CODES' | 'NOTIFICATIONS_SETTINGS'>('TICKETS');
  const [stats, setStats] = useState<any>(null);
  const [spareParts, setSpareParts] = useState<any[]>([]);
  const [loadingStats, setLoadingStats] = useState(false);
  const [loadingParts, setLoadingParts] = useState(false);
  const [showPartModal, setShowPartModal] = useState<any>(null);
  const [partForm, setPartForm] = useState({ nombre: '', descripcion: '', stock: 0 });
  const [showLogsModal, setShowLogsModal] = useState<any>(null);
  const [repuestosUsados, setRepuestosUsados] = useState<{sparePartId: number, cantidad: number}[]>([]);
  const [selectedTicketLogs, setSelectedTicketLogs] = useState<any[]>([]);
  const [view, setView] = useState<'ALL' | 'MINE'>(user?.rol === 'TECNICO' ? 'MINE' : 'ALL');
  const [assigning, setAssigning] = useState(false);
  const [expandedTicketId, setExpandedTicketId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [techFilter, setTechFilter] = useState<string>('ALL');
  const [showWithdrawalModal, setShowWithdrawalModal] = useState<Ticket | null>(null);
  const [withdrawalData, setWithdrawalData] = useState({
    tipoEquipo: '',
    descripcion: '',
    inventario: '',
    responsable: ''
  });
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawalError, setWithdrawalError] = useState<string | null>(null);
  const [showClosureModal, setShowClosureModal] = useState<Ticket | null>(null);
  const [closureData, setClosureData] = useState({
    trabajosRealizados: [''],
    observaciones: ''
  });
  const [closing, setClosing] = useState(false);
  const [showClosureConfirm, setShowClosureConfirm] = useState(false);
  const [closureError, setClosureError] = useState<string | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [showNewUserModal, setShowNewUserModal] = useState(false);
  const [newUserData, setNewUserData] = useState({
    nombre: '',
    usuario: '',
    password: '',
    rol: 'TECNICO'
  });
  const [creatingUser, setCreatingUser] = useState(false);
  const [userError, setUserError] = useState<string | null>(null);
  const [showEditUserModal, setShowEditUserModal] = useState<any | null>(null);
  const [editUserData, setEditUserData] = useState({
    nombre: '',
    usuario: '',
    password: '',
    rol: 'TECNICO',
    activo: true
  });
  const [updatingUser, setUpdatingUser] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<number | null>(null);
  const [deletingUser, setDeletingUser] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState('ALL');
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [showWithdrawalReceipt, setShowWithdrawalReceipt] = useState<any | null>(null);
  const [showTicketPrint, setShowTicketPrint] = useState<any | null>(null);
  const [generatingPDF, setGeneratingPDF] = useState(false);
  const receiptRef = useRef<HTMLDivElement>(null);
  const ticketPrintRef = useRef<HTMLDivElement>(null);

  const handleDownloadTicketPDF = async () => {
    console.log('Iniciando descarga de PDF de Ticket...');
    if (!ticketPrintRef.current || !showTicketPrint) {
      console.error('Referencia o datos de ticket faltantes', { 
        ref: !!ticketPrintRef.current, 
        data: !!showTicketPrint 
      });
      return;
    }
    
    setGeneratingPDF(true);
    try {
      // Pequeña espera para asegurar que el DOM esté listo
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const element = ticketPrintRef.current;
      const dataUrl = await toPng(element, {
        quality: 0.95,
        backgroundColor: '#ffffff',
        pixelRatio: 2,
      });
      
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4'
      });
      
      const imgProps = pdf.getImageProperties(dataUrl);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      // Manejar múltiples páginas si el contenido es muy largo
      let heightLeft = pdfHeight;
      let position = 0;
      const pageHeight = 297;

      pdf.addImage(dataUrl, 'PNG', 0, position, pdfWidth, pdfHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - pdfHeight;
        pdf.addPage();
        pdf.addImage(dataUrl, 'PNG', 0, position, pdfWidth, pdfHeight);
        heightLeft -= pageHeight;
      }
      
      pdf.save(`ticket-${showTicketPrint.ticketNumber}.pdf`);
      console.log('PDF de Ticket generado con éxito');
    } catch (error) {
      console.error('Error al generar PDF de Ticket:', error);
      alert('Error al generar el PDF. Por favor intente de nuevo.');
    } finally {
      setGeneratingPDF(false);
    }
  };

  const handleDownloadPDF = async () => {
    console.log('Iniciando descarga de PDF de Comprobante...');
    if (!receiptRef.current || !showWithdrawalReceipt) {
      console.error('Referencia o datos de comprobante faltantes', { 
        ref: !!receiptRef.current, 
        data: !!showWithdrawalReceipt 
      });
      return;
    }
    
    setGeneratingPDF(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const element = receiptRef.current;
      const dataUrl = await toPng(element, {
        quality: 0.95,
        backgroundColor: '#ffffff',
        pixelRatio: 2,
      });
      
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4'
      });
      
      const imgProps = pdf.getImageProperties(dataUrl);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      let heightLeft = pdfHeight;
      let position = 0;
      const pageHeight = 297;

      pdf.addImage(dataUrl, 'PNG', 0, position, pdfWidth, pdfHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - pdfHeight;
        pdf.addPage();
        pdf.addImage(dataUrl, 'PNG', 0, position, pdfWidth, pdfHeight);
        heightLeft -= pageHeight;
      }
      
      pdf.save(`comprobante-retiro-${showWithdrawalReceipt.id}.pdf`);
      console.log('PDF de Comprobante generado con éxito');
    } catch (error) {
      console.error('Error al generar PDF de Comprobante:', error);
      alert('Error al generar el PDF. Por favor intente de nuevo.');
    } finally {
      setGeneratingPDF(false);
    }
  };

  const exportToCSV = () => {
    const headers = ['Ticket #', 'Centro', 'Nombre', 'Teléfono', 'Tipo', 'Estado', 'Fecha', 'Técnico Asignado'];
    const rows = tickets.map(t => [
      t.ticketNumber,
      t.centro,
      t.nombre,
      t.telefono,
      t.tipo,
      t.estado,
      new Date(t.fecha).toLocaleDateString(),
      t.asignadoA?.nombre || 'No asignado'
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `reporte-tickets-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  };

  const fetchTickets = async () => {
    try {
      const res = await fetch('/api/tickets', {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setTickets(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTechnicians = async () => {
    if (user?.rol !== 'ADMIN') return;
    try {
      const res = await fetch('/api/technicians', {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setTechnicians(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchUsers = async () => {
    if (user?.rol !== 'ADMIN') return;
    setLoadingUsers(true);
    try {
      const res = await fetch('/api/users', {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchStats = async () => {
    if (user?.rol !== 'ADMIN') return;
    setLoadingStats(true);
    try {
      const res = await fetch('/api/stats', {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchSpareParts = async () => {
    setLoadingParts(true);
    try {
      const res = await fetch('/api/spare-parts', {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setSpareParts(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingParts(false);
    }
  };

  const fetchAuditLogs = async (ticketId: number) => {
    try {
      const res = await fetch(`/api/tickets/track/${tickets.find(t => t.id === ticketId)?.ticketNumber}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedTicketLogs(data.auditLogs || []);
        setShowLogsModal(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTickets();
    fetchTechnicians();
    if (activeTab === 'USERS') fetchUsers();
    if (activeTab === 'STATS') fetchStats();
    if (activeTab === 'SPARE_PARTS') fetchSpareParts();
    if (user?.rol === 'TECNICO') setView('MINE');
  }, [user, activeTab]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    setUserError(null);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(newUserData),
      });
      if (res.ok) {
        await fetchUsers();
        await fetchTechnicians();
        setShowNewUserModal(false);
        setNewUserData({ nombre: '', usuario: '', password: '', rol: 'TECNICO' });
      } else {
        const data = await res.json();
        setUserError(data.error || 'Error al crear usuario');
      }
    } catch (err) {
      setUserError('Error de conexión');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showEditUserModal) return;
    setUpdatingUser(true);
    setUserError(null);
    try {
      const res = await fetch(`/api/users/${showEditUserModal.id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(editUserData),
      });
      if (res.ok) {
        await fetchUsers();
        await fetchTechnicians();
        setShowEditUserModal(null);
      } else {
        const data = await res.json();
        setUserError(data.error || 'Error al actualizar usuario');
      }
    } catch (err) {
      setUserError('Error de conexión');
    } finally {
      setUpdatingUser(false);
    }
  };

  const handleDeleteUser = async (id: number) => {
    setDeletingUser(true);
    setUserError(null);
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      if (res.ok) {
        await fetchUsers();
        await fetchTechnicians();
        setShowDeleteConfirm(null);
      } else {
        const data = await res.json();
        setUserError(data.error || 'Error al eliminar usuario');
      }
    } catch (err) {
      setUserError('Error de conexión');
    } finally {
      setDeletingUser(false);
    }
  };

  const handleSavePart = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const method = showPartModal === 'NEW' ? 'POST' : 'PATCH';
      const url = showPartModal === 'NEW' ? '/api/spare-parts' : `/api/spare-parts/${(showPartModal as any).id}`;
      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(partForm),
      });
      if (res.ok) {
        await fetchSpareParts();
        setShowPartModal(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePrint = () => {
    window.print();
  };
  const handleBulkUpdateUsers = async (activo: boolean) => {
    if (selectedUserIds.length === 0) return;
    setBulkUpdating(true);
    setUserError(null);
    try {
      const res = await fetch('/api/users/bulk-update', {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify({ ids: selectedUserIds, activo }),
      });
      if (res.ok) {
        await fetchUsers();
        await fetchTechnicians();
        setSelectedUserIds([]);
      } else {
        const data = await res.json();
        setUserError(data.error || 'Error en actualización masiva');
      }
    } catch (err) {
      setUserError('Error de conexión');
    } finally {
      setBulkUpdating(false);
    }
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.nombre.toLowerCase().includes(userSearchTerm.toLowerCase()) || 
                         u.usuario.toLowerCase().includes(userSearchTerm.toLowerCase());
    const matchesRole = userRoleFilter === 'ALL' || u.rol === userRoleFilter;
    const matchesStatus = userStatusFilter === 'ALL' || 
                         (userStatusFilter === 'ACTIVE' && u.activo) || 
                         (userStatusFilter === 'INACTIVE' && !u.activo);
    return matchesSearch && matchesRole && matchesStatus;
  });

  const handleAssign = async () => {
    if (!showAssignModal || !selectedTechId) return;
    setAssigning(true);
    try {
      const res = await fetch(`/api/tickets/${showAssignModal.id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify({ 
          asignadoAId: parseInt(selectedTechId),
          estado: showAssignModal.estado === 'PENDIENTE' ? 'EN_PROCESO' : showAssignModal.estado
        }),
      });
      if (res.ok) {
        await fetchTickets();
        setShowAssignModal(null);
        setSelectedTechId('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAssigning(false);
    }
  };

  const handleRegisterWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showWithdrawalModal) return;
    setWithdrawing(true);
    setWithdrawalError(null);
    try {
      const res = await fetch('/api/retiros', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify({
          ...withdrawalData,
          ticketId: showWithdrawalModal.id
        }),
      });
      if (res.ok) {
        const data = await res.json();
        await fetchTickets();
        setShowWithdrawalModal(null);
        setWithdrawalData({
          tipoEquipo: '',
          descripcion: '',
          inventario: '',
          responsable: ''
        });
        setShowWithdrawalReceipt(data);
      } else {
        const data = await res.json();
        setWithdrawalError(data.error || 'Error al registrar retiro');
      }
    } catch (err) {
      setWithdrawalError('Error de conexión');
    } finally {
      setWithdrawing(false);
    }
  };

  const handleRegisterClosure = async () => {
    if (!showClosureModal) return;
    setClosing(true);
    setClosureError(null);
    try {
      const res = await fetch('/api/cierres', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify({
          ...closureData,
          trabajosRealizados: closureData.trabajosRealizados.filter(t => t.trim() !== ''),
          ticketId: showClosureModal.id,
          repuestosUsados: repuestosUsados.filter(r => r.sparePartId > 0)
        }),
      });
      if (res.ok) {
        await fetchTickets();
        setShowClosureModal(null);
        setShowClosureConfirm(false);
        setRepuestosUsados([]);
        setClosureData({
          trabajosRealizados: [''],
          observaciones: ''
        });
      } else {
        const data = await res.json();
        setClosureError(data.error || 'Error al registrar cierre');
        setShowClosureConfirm(false);
      }
    } catch (err) {
      setClosureError('Error de conexión');
      setShowClosureConfirm(false);
    } finally {
      setClosing(false);
    }
  };

  const addTrabajo = () => {
    setClosureData(prev => ({
      ...prev,
      trabajosRealizados: [...prev.trabajosRealizados, '']
    }));
  };

  const updateTrabajo = (index: number, value: string) => {
    const newTrabajos = [...closureData.trabajosRealizados];
    newTrabajos[index] = value;
    setClosureData(prev => ({ ...prev, trabajosRealizados: newTrabajos }));
  };

  const removeTrabajo = (index: number) => {
    if (closureData.trabajosRealizados.length === 1) return;
    const newTrabajos = closureData.trabajosRealizados.filter((_, i) => i !== index);
    setClosureData(prev => ({ ...prev, trabajosRealizados: newTrabajos }));
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PENDIENTE': return Clock;
      case 'EN_PROCESO': return AlertCircle;
      case 'EN_TALLER': return Wrench;
      case 'RESUELTO': return CheckCircle2;
      default: return Info;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDIENTE': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      case 'EN_PROCESO': return 'text-blue-500 bg-blue-500/10 border-blue-500/20';
      case 'EN_TALLER': return 'text-purple-500 bg-purple-500/10 border-purple-500/20';
      case 'RESUELTO': return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
      default: return 'text-zinc-500 bg-zinc-500/10 border-zinc-500/20';
    }
  };

  const filteredTickets = tickets.filter(t => {
    const matchesStatus = filter === 'TODOS' || t.estado === filter;
    const matchesView = view === 'ALL' || (view === 'MINE' && t.asignadoAId === user?.id);
    const matchesTech = techFilter === 'ALL' ? true : 
                        techFilter === 'UNASSIGNED' ? !t.asignadoAId : 
                        t.asignadoAId === parseInt(techFilter);
    const matchesSearch = 
      t.ticketNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.centro.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.descripcion.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesView && matchesTech && matchesSearch;
  });

  const [newTicketData, setNewTicketData] = useState({
    centro: '',
    nombre: '',
    telefono: '',
    tipo: 'SOFTWARE',
    descripcion: ''
  });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicketData.centro) {
      setCreateError('Por favor, selecciona un centro.');
      return;
    }
    setCreating(true);
    setCreateError(null);
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(newTicketData),
      });
      const data = await res.json();
      if (res.ok) {
        await fetchTickets();
        setShowNewTicket(false);
        setNewTicketData({
          centro: '',
          nombre: '',
          telefono: '',
          tipo: 'SOFTWARE',
          descripcion: ''
        });
      } else {
        setCreateError(data.error || 'Error al crear ticket');
      }
    } catch (err) {
      setCreateError('Error de conexión');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      {/* Sidebar */}
      <motion.aside 
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="fixed left-0 top-0 h-full w-64 bg-zinc-900 border-r border-zinc-800 p-6 flex flex-col print:hidden z-30"
      >
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <TicketIcon className="text-white w-6 h-6" />
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-bold tracking-tight leading-none">Soporte CAT</span>
            <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-[0.2em] mt-1">Panel Admin</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-8 custom-scrollbar">
          {/* General Section */}
          <section>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-4 px-4">General</p>
            <nav className="space-y-1">
              <button 
                onClick={() => setActiveTab('TICKETS')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all group ${activeTab === 'TICKETS' ? 'bg-emerald-600/10 text-emerald-500 shadow-sm' : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-white'}`}
              >
                <div className={`p-1.5 rounded-lg transition-colors ${activeTab === 'TICKETS' ? 'bg-emerald-500/20' : 'bg-zinc-800 group-hover:bg-zinc-700'}`}>
                  <TicketIcon className="w-4 h-4" />
                </div>
                Tickets
                {activeTab === 'TICKETS' && <motion.div layoutId="active-pill" className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500" />}
              </button>
              <button 
                onClick={() => setActiveTab('NOTIFICATIONS_SETTINGS')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all group ${activeTab === 'NOTIFICATIONS_SETTINGS' ? 'bg-emerald-600/10 text-emerald-500 shadow-sm' : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-white'}`}
              >
                <div className={`p-1.5 rounded-lg transition-colors ${activeTab === 'NOTIFICATIONS_SETTINGS' ? 'bg-emerald-500/20' : 'bg-zinc-800 group-hover:bg-zinc-700'}`}>
                  <Bell className="w-4 h-4" />
                </div>
                Notificaciones
                {activeTab === 'NOTIFICATIONS_SETTINGS' && <motion.div layoutId="active-pill" className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500" />}
              </button>
            </nav>
          </section>

          {/* Administration Section */}
          {user?.rol === 'ADMIN' && (
            <section>
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-4 px-4">Administración</p>
              <nav className="space-y-1">
                <button 
                  onClick={() => setActiveTab('STATS')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all group ${activeTab === 'STATS' ? 'bg-emerald-600/10 text-emerald-500 shadow-sm' : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-white'}`}
                >
                  <div className={`p-1.5 rounded-lg transition-colors ${activeTab === 'STATS' ? 'bg-emerald-500/20' : 'bg-zinc-800 group-hover:bg-zinc-700'}`}>
                    <BarChart3 className="w-4 h-4" />
                  </div>
                  Estadísticas
                  {activeTab === 'STATS' && <motion.div layoutId="active-pill" className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                </button>
                <button 
                  onClick={() => setActiveTab('SPARE_PARTS')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all group ${activeTab === 'SPARE_PARTS' ? 'bg-emerald-600/10 text-emerald-500 shadow-sm' : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-white'}`}
                >
                  <div className={`p-1.5 rounded-lg transition-colors ${activeTab === 'SPARE_PARTS' ? 'bg-emerald-500/20' : 'bg-zinc-800 group-hover:bg-zinc-700'}`}>
                    <Package className="w-4 h-4" />
                  </div>
                  Repuestos
                  {activeTab === 'SPARE_PARTS' && <motion.div layoutId="active-pill" className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                </button>
                <button 
                  onClick={() => setActiveTab('USERS')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all group ${activeTab === 'USERS' ? 'bg-emerald-600/10 text-emerald-500 shadow-sm' : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-white'}`}
                >
                  <div className={`p-1.5 rounded-lg transition-colors ${activeTab === 'USERS' ? 'bg-emerald-500/20' : 'bg-zinc-800 group-hover:bg-zinc-700'}`}>
                    <Users className="w-4 h-4" />
                  </div>
                  Usuarios
                  {activeTab === 'USERS' && <motion.div layoutId="active-pill" className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                </button>
                <button 
                  onClick={() => setActiveTab('QR_CODES')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all group ${activeTab === 'QR_CODES' ? 'bg-emerald-600/10 text-emerald-500 shadow-sm' : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-white'}`}
                >
                  <div className={`p-1.5 rounded-lg transition-colors ${activeTab === 'QR_CODES' ? 'bg-emerald-500/20' : 'bg-zinc-800 group-hover:bg-zinc-700'}`}>
                    <QrCode className="w-4 h-4" />
                  </div>
                  Códigos QR
                  {activeTab === 'QR_CODES' && <motion.div layoutId="active-pill" className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                </button>
              </nav>
            </section>
          )}

          {/* External Links Section */}
          <section>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-4 px-4">Acceso Público</p>
            <div className="space-y-1">
              <div className="flex items-center group px-1">
                <a 
                  href="/solicitar" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center gap-3 px-3 py-2.5 text-zinc-400 hover:bg-zinc-800/50 hover:text-white rounded-xl font-medium transition-all"
                >
                  <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500">
                    <Plus className="w-4 h-4" />
                  </div>
                  Crear Ticket
                </a>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/solicitar`);
                    toast.success('Enlace de creación copiado');
                  }}
                  className="p-2.5 text-zinc-600 hover:text-emerald-500 transition-colors opacity-0 group-hover:opacity-100"
                  title="Copiar Link"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="px-1">
                <a 
                  href="/seguimiento" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-zinc-400 hover:bg-zinc-800/50 hover:text-white rounded-xl font-medium transition-all"
                >
                  <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-500">
                    <History className="w-4 h-4" />
                  </div>
                  Seguimiento
                </a>
              </div>
            </div>
          </section>
        </div>

        <div className="mt-auto pt-6 border-t border-zinc-800">
          <div className="bg-zinc-800/30 rounded-2xl p-4 mb-4 border border-zinc-800/50">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-zinc-700 to-zinc-800 rounded-full flex items-center justify-center border border-zinc-700 shadow-inner">
                <UserIcon className="text-zinc-400 w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-white truncate">{user?.nombre}</p>
                <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">{user?.rol}</p>
              </div>
            </div>
            <button 
              onClick={logout}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-red-400 hover:bg-red-500/10 rounded-xl font-bold text-xs transition-all border border-transparent hover:border-red-500/20"
            >
              <LogOut className="w-4 h-4" />
              Cerrar Sesión
            </button>
          </div>
          <p className="text-[8px] text-center text-zinc-600 font-bold uppercase tracking-[0.3em]">v2.1.0 • Soporte CAT</p>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="ml-64 p-8 print:hidden">
        {activeTab === 'TICKETS' && (
          <>
            <header className="flex items-center justify-between mb-12">
          <div>
            <h1 className="text-3xl font-bold mb-2">Panel de Control</h1>
            <p className="text-zinc-400">Gestiona los tickets de soporte técnico de manera eficiente.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <button 
                onClick={() => setShowNotificationDropdown(!showNotificationDropdown)}
                className="bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white p-3 rounded-xl transition-all border border-zinc-800 relative"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-zinc-950">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showNotificationDropdown && (
                  <>
                    <div 
                      className="fixed inset-0 z-40" 
                      onClick={() => setShowNotificationDropdown(false)}
                    />
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-80 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl z-50 overflow-hidden"
                    >
                      <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
                        <h3 className="font-bold text-sm">Notificaciones</h3>
                        {unreadCount > 0 && (
                          <button 
                            onClick={() => markAllAsRead()}
                            className="text-[10px] font-bold text-emerald-500 hover:text-emerald-400 uppercase tracking-wider"
                          >
                            Marcar todo como leído
                          </button>
                        )}
                      </div>
                      <div className="max-h-96 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="p-8 text-center text-zinc-500 text-sm italic">
                            No tienes notificaciones
                          </div>
                        ) : (
                          notifications.map(n => (
                            <div 
                              key={n.id}
                              onClick={() => {
                                if (!n.leido) markAsRead(n.id);
                                if (n.ticketId) {
                                  setSearchTerm(n.mensaje.match(/CAT-\d+/)?.[0] || '');
                                  setActiveTab('TICKETS');
                                }
                                setShowNotificationDropdown(false);
                              }}
                              className={`p-4 border-b border-zinc-800/50 hover:bg-zinc-800/50 transition-colors cursor-pointer relative ${!n.leido ? 'bg-emerald-500/5' : ''}`}
                            >
                              {!n.leido && (
                                <div className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                              )}
                              <p className={`text-xs ${!n.leido ? 'text-white font-medium' : 'text-zinc-400'}`}>
                                {n.mensaje}
                              </p>
                              <p className="text-[10px] text-zinc-500 mt-1">
                                {new Date(n.createdAt).toLocaleString()}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
            <button 
              onClick={exportToCSV}
              className="bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white px-4 py-3 rounded-xl font-bold flex items-center gap-2 transition-all border border-zinc-800"
            >
              <Download className="w-5 h-5" />
              Exportar CSV
            </button>
            <button 
              onClick={() => setShowNewTicket(true)}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-600/20"
            >
              <Plus className="w-5 h-5" />
              Nuevo Ticket
            </button>
          </div>
        </header>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-6 mb-12">
          {[
            { label: 'Pendientes', count: tickets.filter(t => t.estado === 'PENDIENTE').length, icon: Clock, color: 'text-amber-500' },
            { label: 'En Proceso', count: tickets.filter(t => t.estado === 'EN_PROCESO').length, icon: AlertCircle, color: 'text-blue-500' },
            { label: 'En Taller', count: tickets.filter(t => t.estado === 'EN_TALLER').length, icon: Wrench, color: 'text-purple-500' },
            { label: 'Resueltos', count: tickets.filter(t => t.estado === 'RESUELTO').length, icon: CheckCircle2, color: 'text-emerald-500' },
          ].map((stat, i) => (
            <div key={i} className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
              <div className="flex items-center justify-between mb-4">
                <stat.icon className={`${stat.color} w-6 h-6`} />
                <span className="text-zinc-500 text-xs font-bold uppercase tracking-widest">{stat.label}</span>
              </div>
              <p className="text-3xl font-bold">{stat.count}</p>
            </div>
          ))}
        </div>

        {/* Filters & Search */}
        <div className="flex flex-wrap items-center gap-4 mb-8">
          <div className="flex-1 min-w-[300px] relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Buscar por número de ticket, centro o cliente..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-emerald-500 transition-all"
            />
          </div>
          
          <div className="flex items-center gap-3">
            {user?.rol === 'TECNICO' && (
              <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800">
                <button
                  onClick={() => setView('MINE')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${view === 'MINE' ? 'bg-emerald-600 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  Mis Tickets
                </button>
                <button
                  onClick={() => setView('ALL')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${view === 'ALL' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  Disponibles
                </button>
              </div>
            )}

            <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800">
              {['TODOS', 'PENDIENTE', 'EN_PROCESO', 'EN_TALLER', 'RESUELTO'].map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${filter === f ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  {f}
                </button>
              ))}
            </div>

            {user?.rol === 'ADMIN' && (
              <div className="relative group">
                <Users className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 w-4 h-4 pointer-events-none group-focus-within:text-emerald-500 transition-colors" />
                <select
                  value={techFilter}
                  onChange={(e) => setTechFilter(e.target.value)}
                  className="bg-zinc-900 border border-zinc-800 rounded-xl py-2 pl-10 pr-8 text-xs font-bold text-white focus:outline-none focus:border-emerald-500 appearance-none transition-all cursor-pointer hover:border-zinc-700"
                >
                  <option value="ALL">TODOS LOS TÉCNICOS</option>
                  <option value="UNASSIGNED">SIN ASIGNAR</option>
                  {technicians.map(tech => (
                    <option key={tech.id} value={tech.id.toString()}>
                      {tech.nombre.toUpperCase()} {!tech.activo && '(INACTIVO)'}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 w-4 h-4 pointer-events-none" />
              </div>
            )}

            {(searchTerm || filter !== 'TODOS' || techFilter !== 'ALL' || (user?.rol === 'TECNICO' && view !== 'MINE')) && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setFilter('TODOS');
                  setTechFilter('ALL');
                  if (user?.rol === 'TECNICO') setView('MINE');
                }}
                className="text-zinc-500 hover:text-white text-xs font-bold px-2 py-2 transition-colors"
                title="Limpiar filtros"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Tickets Table */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-bottom border-zinc-800 bg-zinc-950/50">
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Ticket</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Centro / Cliente</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Tipo / Descripción</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Estado</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Técnico</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center text-zinc-500">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                      Cargando tickets...
                    </div>
                  </td>
                </tr>
              ) : filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center text-zinc-500">
                    No se encontraron tickets con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                filteredTickets.map(ticket => (
                  <React.Fragment key={ticket.id}>
                    <tr 
                      onClick={() => setExpandedTicketId(expandedTicketId === ticket.id ? null : ticket.id)}
                      className={`hover:bg-zinc-800/50 transition-colors group cursor-pointer ${expandedTicketId === ticket.id ? 'bg-zinc-800/50' : ''}`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <ChevronRight className={`w-4 h-4 text-zinc-600 transition-transform ${expandedTicketId === ticket.id ? 'rotate-90 text-emerald-500' : ''}`} />
                          <div>
                            <span className="font-mono text-emerald-500 font-bold">{ticket.ticketNumber}</span>
                            <p className="text-[10px] text-zinc-500 mt-1">{new Date(ticket.fecha).toLocaleDateString()}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-white">{ticket.centro}</p>
                        <p className="text-sm text-zinc-400">{ticket.nombre}</p>
                      </td>
                      <td className="px-6 py-4 max-w-xs">
                        <span className="text-xs font-bold text-zinc-500 uppercase tracking-tighter">{ticket.tipo}</span>
                        <p className="text-sm text-zinc-400 truncate mt-1">{ticket.descripcion}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold border uppercase tracking-widest ${getStatusColor(ticket.estado)}`}>
                          {React.createElement(getStatusIcon(ticket.estado), { className: "w-3 h-3" })}
                          {ticket.estado.replace('_', ' ')}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {ticket.asignadoA ? (
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-zinc-800 border border-zinc-700 rounded-full flex items-center justify-center text-[10px] font-bold text-emerald-500">
                              {ticket.asignadoA.nombre.charAt(0)}
                            </div>
                            <div>
                              <p className="text-sm text-zinc-200 font-medium">{ticket.asignadoA.nombre}</p>
                              <p className="text-[10px] text-zinc-500 uppercase tracking-wider">Técnico Asignado</p>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-amber-500/50">
                            <AlertCircle className="w-4 h-4" />
                            <span className="text-xs italic font-medium">Pendiente de asignación</span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {user?.rol === 'ADMIN' && ticket.estado !== 'RESUELTO' && (
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowAssignModal(ticket);
                                setSelectedTechId(ticket.asignadoAId?.toString() || '');
                              }}
                              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all shadow-sm border ${
                                ticket.asignadoAId 
                                  ? 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700 hover:text-white' 
                                  : 'bg-blue-600/10 text-blue-500 border-blue-500/20 hover:bg-blue-600 hover:text-white'
                              }`}
                            >
                              <UserIcon className="w-3 h-3" />
                              {ticket.asignadoAId ? 'Reasignar' : 'Asignar'}
                            </button>
                          )}
                          {(user?.rol === 'ADMIN' || user?.rol === 'TECNICO') && !ticket.retiro && ticket.estado !== 'RESUELTO' && (
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowWithdrawalModal(ticket);
                                setWithdrawalData(prev => ({ ...prev, responsable: ticket.nombre }));
                              }}
                              className="flex items-center gap-2 px-4 py-2 bg-purple-600/10 text-purple-500 border border-purple-500/20 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-purple-600 hover:text-white transition-all shadow-sm"
                            >
                              <Package className="w-3 h-3" />
                              Retirar
                            </button>
                          )}
                          {(user?.rol === 'ADMIN' || user?.rol === 'TECNICO') && ticket.estado !== 'RESUELTO' && (
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowClosureModal(ticket);
                              }}
                              className="flex items-center gap-2 px-4 py-2 bg-emerald-600/10 text-emerald-500 border border-emerald-500/20 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              Cerrar
                            </button>
                          )}
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              fetchAuditLogs(ticket.id);
                            }}
                            className="p-2 text-zinc-500 hover:text-white transition-colors"
                            title="Historial de Auditoría"
                          >
                            <History className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowTicketPrint(ticket);
                            }}
                            className="p-2 text-zinc-500 hover:text-white transition-colors"
                            title="Imprimir Ticket"
                          >
                            <Printer className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedTicketId(expandedTicketId === ticket.id ? null : ticket.id);
                            }}
                            className={`p-2 transition-colors ${expandedTicketId === ticket.id ? 'text-emerald-500' : 'text-zinc-500 hover:text-white'}`}
                            title="Ver Detalles"
                          >
                            <Info className="w-5 h-5" />
                          </button>
                          <button className="p-2 text-zinc-500 hover:text-white transition-colors">
                            <MoreVertical className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    <AnimatePresence>
                      {expandedTicketId === ticket.id && (
                        <tr>
                          <td colSpan={6} className="px-6 py-0 border-none">
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="py-8 border-t border-zinc-800/50 bg-zinc-950/30 rounded-b-2xl mb-4">
                                {/* Status Header */}
                                <div className="px-8 mb-8 flex items-center justify-between">
                                  <div className="flex items-center gap-4">
                                    <div className={`p-3 rounded-2xl border ${getStatusColor(ticket.estado)}`}>
                                      {React.createElement(getStatusIcon(ticket.estado), { className: "w-6 h-6" })}
                                    </div>
                                    <div>
                                      <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold mb-1">Estado Actual</p>
                                      <h3 className={`text-xl font-black uppercase tracking-tighter ${getStatusColor(ticket.estado).split(' ')[0]}`}>
                                        {ticket.estado.replace('_', ' ')}
                                      </h3>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-4">
                                    <button 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setShowTicketPrint(ticket);
                                      }}
                                      className="bg-zinc-800 text-white px-4 py-2 rounded-xl font-bold transition-all hover:bg-zinc-700 flex items-center gap-2 text-xs"
                                    >
                                      <Printer className="w-4 h-4" />
                                      Imprimir Ticket
                                    </button>
                                    <div className="text-right">
                                      <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold mb-1">Creado el</p>
                                      <p className="text-sm font-bold text-white">{new Date(ticket.fecha).toLocaleString()}</p>
                                    </div>
                                  </div>
                                </div>

                                <div className="px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
                                  {/* Column 1: Contact & Description */}
                                <div className="space-y-6">
                                  <div>
                                    <div className="flex items-center gap-2 text-zinc-500 mb-3">
                                      <Info className="w-4 h-4" />
                                      <span className="text-xs font-bold uppercase tracking-widest">Descripción Completa</span>
                                    </div>
                                    <p className="text-sm text-zinc-300 leading-relaxed bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
                                      {ticket.descripcion}
                                    </p>
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-2 text-zinc-500 mb-3">
                                      <Phone className="w-4 h-4" />
                                      <span className="text-xs font-bold uppercase tracking-widest">Contacto</span>
                                    </div>
                                    <div className="flex items-center gap-3 bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
                                      <div className="w-10 h-10 bg-emerald-500/10 rounded-lg flex items-center justify-center">
                                        <Phone className="text-emerald-500 w-5 h-5" />
                                      </div>
                                      <div>
                                        <p className="text-sm font-bold text-white">{ticket.telefono}</p>
                                        <p className="text-[10px] text-zinc-500 uppercase tracking-wider">Teléfono de contacto</p>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Column 2: Withdrawal Info */}
                                <div className="space-y-6">
                                  <div className="flex items-center gap-2 text-zinc-500 mb-3">
                                    <Package className="w-4 h-4" />
                                    <span className="text-xs font-bold uppercase tracking-widest">Información de Retiro</span>
                                  </div>
                                  {ticket.retiro ? (
                                    <div className="bg-zinc-900/50 p-5 rounded-xl border border-zinc-800 space-y-4">
                                      <div className="grid grid-cols-2 gap-4">
                                        <div>
                                          <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold mb-1">Equipo</p>
                                          <p className="text-sm text-white font-medium">{ticket.retiro.tipoEquipo}</p>
                                        </div>
                                        <div>
                                          <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold mb-1">Fecha</p>
                                          <p className="text-sm text-white font-medium">{new Date(ticket.retiro.fecha).toLocaleDateString()}</p>
                                        </div>
                                      </div>
                                      <div>
                                        <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold mb-1">Descripción de Falla</p>
                                        <p className="text-sm text-zinc-300">{ticket.retiro.descripcion}</p>
                                      </div>
                                      <div className="pt-3 border-t border-zinc-800 flex items-center justify-between">
                                        <div>
                                          <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold mb-1">Responsable</p>
                                          <p className="text-sm text-emerald-500 font-bold">{ticket.retiro.responsable}</p>
                                        </div>
                                        <div className="text-right">
                                          <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold mb-1">Técnico</p>
                                          <p className="text-sm text-zinc-300">{ticket.retiro.tecnico.nombre}</p>
                                        </div>
                                      </div>
                                      {ticket.retiro.inventario && (
                                        <div className="pt-2 text-right">
                                          <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold mb-1">N° Inventario</p>
                                          <p className="text-sm text-zinc-300 font-mono">{ticket.retiro.inventario}</p>
                                        </div>
                                      )}
                                      <div className="pt-4 mt-2 border-t border-zinc-800 flex justify-center">
                                        <button 
                                          onClick={() => setShowWithdrawalReceipt({
                                            ...ticket.retiro,
                                            ticket: { ticketNumber: ticket.ticketNumber, centro: ticket.centro }
                                          })}
                                          className="text-[10px] font-bold text-purple-500 hover:text-purple-400 uppercase tracking-widest flex items-center gap-2 transition-colors"
                                        >
                                          <Info className="w-3 h-3" />
                                          Ver Comprobante de Retiro
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="bg-zinc-900/30 border border-dashed border-zinc-800 p-8 rounded-xl text-center">
                                      <Package className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
                                      <p className="text-xs text-zinc-600 font-medium italic">No se ha registrado retiro de equipo para este ticket.</p>
                                    </div>
                                  )}
                                </div>

                                {/* Column 3: Closure Info */}
                                <div className="space-y-6">
                                  <div className="flex items-center gap-2 text-zinc-500 mb-3">
                                    <CheckSquare className="w-4 h-4" />
                                    <span className="text-xs font-bold uppercase tracking-widest">Información de Cierre</span>
                                  </div>
                                  {ticket.cierre ? (
                                    <div className="bg-zinc-900/50 p-5 rounded-xl border border-zinc-800 space-y-4">
                                      <div>
                                        <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold mb-3">Trabajos Realizados</p>
                                        <div className="space-y-2">
                                          {ticket.cierre.trabajosRealizados.map((trabajo, idx) => (
                                            <div key={idx} className="flex items-center gap-2 text-sm text-zinc-300">
                                              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                                              {trabajo}
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                      <div className="pt-4 border-t border-zinc-800">
                                        <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold mb-2">Observaciones Finales</p>
                                        <p className="text-sm text-zinc-300 italic leading-relaxed">
                                          "{ticket.cierre.observaciones}"
                                        </p>
                                      </div>
                                      <div className="pt-2 flex items-center justify-between text-[10px] text-zinc-500">
                                        <div className="flex items-center gap-2">
                                          <Calendar className="w-3 h-3" />
                                          Resuelto el {new Date(ticket.cierre.fecha).toLocaleDateString()}
                                        </div>
                                        <div className="font-bold uppercase tracking-widest">
                                          Técnico: {ticket.cierre.tecnico.nombre}
                                        </div>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="bg-zinc-900/30 border border-dashed border-zinc-800 p-8 rounded-xl text-center">
                                      <CheckCircle2 className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
                                      <p className="text-xs text-zinc-600 font-medium italic">El ticket aún no ha sido cerrado.</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                          </td>
                        </tr>
                      )}
                    </AnimatePresence>
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
          </>
        )}

        {activeTab === 'USERS' && (
          <>
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
              <div>
                <h1 className="text-3xl font-bold mb-2">Gestión de Usuarios</h1>
                <p className="text-zinc-400">Administra los técnicos y personal del sistema.</p>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setShowNewUserModal(true)}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-600/20"
                >
                  <Plus className="w-5 h-5" />
                  Nuevo Usuario
                </button>
              </div>
            </header>

            <div className="flex flex-col md:flex-row items-center gap-4 mb-6">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                <input 
                  type="text"
                  placeholder="Buscar por nombre o usuario..."
                  value={userSearchTerm}
                  onChange={(e) => setUserSearchTerm(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-emerald-500 transition-all"
                />
              </div>
              <div className="flex items-center gap-3 w-full md:w-auto">
                <div className="relative flex-1 md:w-40">
                  <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <select 
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-white text-sm appearance-none focus:outline-none focus:border-emerald-500 transition-all"
                  >
                    <option value="ALL">Todos los Roles</option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="TECNICO">TECNICO</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
                </div>
                <div className="relative flex-1 md:w-40">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500">
                    <div className="w-2 h-2 rounded-full bg-zinc-500" />
                  </div>
                  <select 
                    value={userStatusFilter}
                    onChange={(e) => setUserStatusFilter(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-white text-sm appearance-none focus:outline-none focus:border-emerald-500 transition-all"
                  >
                    <option value="ALL">Todos los Estados</option>
                    <option value="ACTIVE">Activos</option>
                    <option value="INACTIVE">Inactivos</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
                </div>
              </div>
            </div>

            <AnimatePresence>
              {selectedUserIds.length > 0 && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden mb-6"
                >
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CheckSquare className="text-emerald-500 w-5 h-5" />
                      <span className="text-sm font-bold text-emerald-500">
                        {selectedUserIds.length} usuarios seleccionados
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => handleBulkUpdateUsers(true)}
                        disabled={bulkUpdating}
                        className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2"
                      >
                        Activar Seleccionados
                      </button>
                      <button 
                        onClick={() => handleBulkUpdateUsers(false)}
                        disabled={bulkUpdating}
                        className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2"
                      >
                        Desactivar Seleccionados
                      </button>
                      <button 
                        onClick={() => setSelectedUserIds([])}
                        className="text-zinc-400 hover:text-white px-3 py-2 text-xs font-bold transition-all"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-bottom border-zinc-800 bg-zinc-950/50">
                    <th className="px-6 py-4 w-12">
                      <input 
                        type="checkbox"
                        checked={selectedUserIds.length === filteredUsers.length && filteredUsers.length > 0}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedUserIds(filteredUsers.map(u => u.id));
                          } else {
                            setSelectedUserIds([]);
                          }
                        }}
                        className="w-4 h-4 rounded border-zinc-700 bg-zinc-800 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-zinc-900"
                      />
                    </th>
                    <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Nombre</th>
                    <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Usuario</th>
                    <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Rol</th>
                    <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Estado</th>
                    <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {loadingUsers ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-20 text-center text-zinc-500">
                        <div className="flex flex-col items-center gap-3">
                          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                          Cargando usuarios...
                        </div>
                      </td>
                    </tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-20 text-center text-zinc-500">
                        No se encontraron usuarios con los filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map(u => (
                      <tr key={u.id} className={`hover:bg-zinc-800/50 transition-colors ${selectedUserIds.includes(u.id) ? 'bg-emerald-500/5' : ''}`}>
                        <td className="px-6 py-4">
                          <input 
                            type="checkbox"
                            checked={selectedUserIds.includes(u.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedUserIds([...selectedUserIds, u.id]);
                              } else {
                                setSelectedUserIds(selectedUserIds.filter(id => id !== u.id));
                              }
                            }}
                            className="w-4 h-4 rounded border-zinc-700 bg-zinc-800 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-zinc-900"
                          />
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center text-emerald-500 font-bold">
                              {u.nombre.charAt(0)}
                            </div>
                            <span className="font-semibold text-white">{u.nombre}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-zinc-400">{u.usuario}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest ${u.rol === 'ADMIN' ? 'bg-purple-500/10 text-purple-500 border border-purple-500/20' : 'bg-blue-500/10 text-blue-500 border border-blue-500/20'}`}>
                            {u.rol}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${u.activo ? 'text-emerald-500' : 'text-red-500'}`}>
                            <div className={`w-1.5 h-1.5 rounded-full ${u.activo ? 'bg-emerald-500' : 'bg-red-500'}`} />
                            {u.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button 
                              onClick={() => {
                                setShowEditUserModal(u);
                                setEditUserData({
                                  nombre: u.nombre,
                                  usuario: u.usuario,
                                  password: '',
                                  rol: u.rol,
                                  activo: u.activo
                                });
                              }}
                              className="p-2 hover:bg-zinc-700 rounded-lg text-zinc-400 hover:text-white transition-colors"
                              title="Editar"
                            >
                              <MoreVertical className="w-5 h-5" />
                            </button>
                            {user?.id !== u.id && (
                              <button 
                                onClick={() => {
                                  setShowDeleteConfirm(u.id);
                                  setUserError(null);
                                }}
                                className="p-2 hover:bg-red-500/10 rounded-lg text-zinc-400 hover:text-red-500 transition-colors"
                                title="Eliminar"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === 'STATS' && (
          <StatsView stats={stats} loading={loadingStats} />
        )}

        {activeTab === 'SPARE_PARTS' && (
          <SparePartsView 
            parts={spareParts} 
            loading={loadingParts} 
            onEdit={(p: any) => {
              setShowPartModal(p);
              setPartForm({ nombre: p.nombre, descripcion: p.descripcion || '', stock: p.stock });
            }} 
            onAdd={() => {
              setShowPartModal('NEW');
              setPartForm({ nombre: '', descripcion: '', stock: 0 });
            }} 
          />
        )}

        {activeTab === 'NOTIFICATIONS_SETTINGS' && (
          <div className="max-w-2xl mx-auto">
            <header className="mb-12">
              <h1 className="text-3xl font-bold mb-2">Configuración de Notificaciones</h1>
              <p className="text-zinc-400">Personaliza cómo y cuándo quieres recibir alertas del sistema.</p>
            </header>

            <div className="space-y-6">
              <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8">
                <h2 className="text-xl font-bold mb-6 flex items-center gap-3">
                  <Bell className="text-emerald-500 w-6 h-6" />
                  Notificaciones Push
                </h2>
                <p className="text-zinc-400 mb-8 text-sm leading-relaxed">
                  Recibe alertas directamente en tu navegador o dispositivo móvil incluso cuando no estés usando la aplicación.
                </p>
                
                <button 
                  onClick={subscribeToPush}
                  disabled={isSubscribed}
                  className={`w-full font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-3 shadow-lg ${
                    isSubscribed 
                      ? 'bg-zinc-800 text-zinc-500 cursor-default' 
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
                  }`}
                >
                  {isSubscribed ? <CheckCircle2 className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
                  {isSubscribed ? 'Notificaciones Activadas' : 'Activar Notificaciones Push'}
                </button>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8">
                <h2 className="text-xl font-bold mb-8">Preferencias de Alerta</h2>
                
                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
                    <div>
                      <p className="font-bold text-white mb-1">Nuevas Asignaciones</p>
                      <p className="text-xs text-zinc-500">Recibir aviso cuando se te asigne un nuevo ticket.</p>
                    </div>
                    <button 
                      onClick={() => updatePreferences({ ...preferences, notifyOnAssignment: !preferences.notifyOnAssignment })}
                      className={`w-14 h-8 rounded-full transition-all relative ${preferences.notifyOnAssignment ? 'bg-emerald-600' : 'bg-zinc-800'}`}
                    >
                      <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${preferences.notifyOnAssignment ? 'right-1' : 'left-1'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
                    <div>
                      <p className="font-bold text-white mb-1">Cambios de Estado</p>
                      <p className="text-xs text-zinc-500">Recibir aviso cuando un ticket asignado cambie de estado.</p>
                    </div>
                    <button 
                      onClick={() => updatePreferences({ ...preferences, notifyOnStatusChange: !preferences.notifyOnStatusChange })}
                      className={`w-14 h-8 rounded-full transition-all relative ${preferences.notifyOnStatusChange ? 'bg-emerald-600' : 'bg-zinc-800'}`}
                    >
                      <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${preferences.notifyOnStatusChange ? 'right-1' : 'left-1'}`} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'QR_CODES' && (
          <div className="max-w-2xl mx-auto space-y-12 pb-20">
            <header className="text-center">
              <h1 className="text-3xl font-bold mb-2">Acceso Público Único</h1>
              <p className="text-zinc-400">Este es el único código QR necesario para todos los CAPS y usuarios.</p>
            </header>

            <div className="bg-zinc-900 border border-zinc-800 p-12 rounded-[3rem] flex flex-col items-center text-center shadow-2xl relative overflow-hidden">
              {/* Decorative background */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
              
              <div id="qr-card-master" className="bg-white p-10 rounded-[2.5rem] mb-10 shadow-2xl flex flex-col items-center w-full max-w-sm">
                <div className="text-center mb-8">
                  <p className="text-zinc-500 font-bold text-[10px] uppercase tracking-[0.3em] mb-1">Dirección de Salud Digital</p>
                  <h2 className="text-zinc-900 font-black text-2xl uppercase tracking-tight">Soporte Técnico</h2>
                </div>
                
                <div className="p-4 bg-zinc-50 rounded-3xl border border-zinc-100">
                  <QRCodeSVG 
                    id="qr-master"
                    value={window.location.origin} 
                    size={260}
                    level="H"
                    includeMargin={false}
                  />
                </div>
                
                <div className="mt-8 space-y-1">
                  <p className="text-[10px] text-zinc-400 font-mono uppercase tracking-widest">Escanea para acceder al portal</p>
                  <p className="text-[12px] text-zinc-900 font-bold">{window.location.hostname}</p>
                </div>
              </div>
              
              <div className="space-y-4 w-full max-w-md">
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-zinc-950 border border-zinc-800 p-4 rounded-2xl font-mono text-sm text-emerald-500 truncate text-center">
                    {window.location.origin}
                  </div>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(window.location.origin);
                      toast.success('Link público copiado');
                    }}
                    className="p-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-2xl transition-all group"
                    title="Copiar Link"
                  >
                    <Copy className="w-5 h-5" />
                  </button>
                </div>
                
                <button 
                  onClick={() => {
                    const svg = document.getElementById('qr-master');
                    if (svg) {
                      const svgData = new XMLSerializer().serializeToString(svg);
                      const canvas = document.createElement("canvas");
                      const ctx = canvas.getContext("2d");
                      const img = new Image();
                      
                      const padding = 80;
                      const titleHeight = 140;
                      const footerHeight = 80;
                      const qrSize = 600;
                      
                      canvas.width = qrSize + (padding * 2);
                      canvas.height = qrSize + titleHeight + footerHeight + padding;
                      
                      if (ctx) {
                        ctx.fillStyle = "white";
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                        
                        ctx.fillStyle = "#71717a";
                        ctx.font = "bold 20px Arial";
                        ctx.textAlign = "center";
                        ctx.fillText("DIRECCIÓN DE SALUD DIGITAL", canvas.width / 2, 70);
                        
                        ctx.fillStyle = "#18181b";
                        ctx.font = "black 48px Arial";
                        ctx.fillText("SOPORTE TÉCNICO", canvas.width / 2, 125);
                        
                        img.onload = () => {
                          ctx.drawImage(img, padding, titleHeight, qrSize, qrSize);
                          ctx.fillStyle = "#a1a1aa";
                          ctx.font = "16px monospace";
                          ctx.fillText("ESCANEA PARA SOLICITAR ASISTENCIA O SEGUIMIENTO", canvas.width / 2, canvas.height - 50);
                          
                          const link = document.createElement("a");
                          link.download = `QR_SOPORTE_TECNICO_DSD.png`;
                          link.href = canvas.toDataURL("image/png");
                          link.click();
                        };
                        img.src = "data:image/svg+xml;base64," + btoa(svgData);
                      }
                    }
                  }}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-5 rounded-2xl transition-all flex items-center justify-center gap-3 shadow-xl shadow-emerald-600/20 text-lg"
                >
                  <Download className="w-6 h-6" />
                  Descargar QR Maestro
                </button>
                
                <p className="text-xs text-zinc-500 pt-4 leading-relaxed">
                  Este código QR lleva al portal principal donde el personal puede reportar fallas o consultar el estado de sus tickets. Imprímelo y colócalo en un lugar visible en todos los CAPS.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* New User Modal */}
      <AnimatePresence>
        {showNewUserModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 w-full max-w-md shadow-2xl"
            >
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <Users className="text-emerald-500" />
                Nuevo Usuario
              </h2>
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Nombre Completo</label>
                  <input 
                    type="text" 
                    required
                    value={newUserData.nombre}
                    onChange={e => setNewUserData({...newUserData, nombre: e.target.value})}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500 transition-all"
                    placeholder="Ej: Jorge Medina"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Nombre de Usuario</label>
                  <input 
                    type="text" 
                    required
                    value={newUserData.usuario}
                    onChange={e => setNewUserData({...newUserData, usuario: e.target.value})}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500 transition-all"
                    placeholder="Ej: jorge.medina"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Contraseña</label>
                  <input 
                    type="password" 
                    required
                    value={newUserData.password}
                    onChange={e => setNewUserData({...newUserData, password: e.target.value})}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Rol</label>
                  <select 
                    value={newUserData.rol}
                    onChange={e => setNewUserData({...newUserData, rol: e.target.value})}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500 transition-all"
                  >
                    <option value="TECNICO">TÉCNICO</option>
                    <option value="ADMIN">ADMINISTRADOR</option>
                  </select>
                </div>
                {userError && <p className="text-red-500 text-xs font-bold">{userError}</p>}
                <div className="flex gap-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowNewUserModal(false)}
                    className="flex-1 px-6 py-3 rounded-xl font-bold text-zinc-400 hover:bg-zinc-800 transition-all"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    disabled={creatingUser}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold transition-all disabled:opacity-50"
                  >
                    {creatingUser ? 'Creando...' : 'Crear Usuario'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEditUserModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 w-full max-w-md shadow-2xl"
            >
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <Users className="w-6 h-6 text-emerald-500" />
                Editar Usuario
              </h2>
              <form onSubmit={handleUpdateUser} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Nombre Completo</label>
                  <input 
                    type="text" 
                    required
                    value={editUserData.nombre}
                    onChange={e => setEditUserData({...editUserData, nombre: e.target.value})}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Nombre de Usuario</label>
                  <input 
                    type="text" 
                    required
                    value={editUserData.usuario}
                    onChange={e => setEditUserData({...editUserData, usuario: e.target.value})}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Contraseña (dejar vacío para no cambiar)</label>
                  <input 
                    type="password" 
                    value={editUserData.password}
                    onChange={e => setEditUserData({...editUserData, password: e.target.value})}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500 transition-all"
                    placeholder="Nueva contraseña"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Rol</label>
                  <select 
                    value={editUserData.rol}
                    onChange={e => setEditUserData({...editUserData, rol: e.target.value})}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500 transition-all"
                  >
                    <option value="TECNICO">TÉCNICO</option>
                    <option value="ADMIN">ADMINISTRADOR</option>
                  </select>
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <input 
                    type="checkbox"
                    id="user-active-edit"
                    checked={editUserData.activo}
                    onChange={e => setEditUserData({...editUserData, activo: e.target.checked})}
                    className="w-5 h-5 rounded border-zinc-700 bg-zinc-800 text-emerald-500 focus:ring-emerald-500"
                  />
                  <label htmlFor="user-active-edit" className="text-sm font-bold text-zinc-300 cursor-pointer">Usuario Activo</label>
                </div>
                {userError && <p className="text-red-500 text-xs font-bold">{userError}</p>}
                <div className="flex gap-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowEditUserModal(null)}
                    className="flex-1 px-6 py-3 rounded-xl font-bold text-zinc-400 hover:bg-zinc-800 transition-all"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    disabled={updatingUser}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold transition-all disabled:opacity-50"
                  >
                    {updatingUser ? 'Guardando...' : 'Guardar Cambios'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 w-full max-w-md shadow-2xl"
            >
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-2 text-red-500">
                <Trash2 className="w-6 h-6" />
                ¿Eliminar Usuario?
              </h2>
              <p className="text-zinc-400 mb-6">
                Esta acción es permanente y no se puede deshacer. Si el usuario tiene registros asociados (tickets, retiros, etc.), no podrá ser eliminado por integridad de datos.
              </p>
              
              {userError && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6">
                  <p className="text-red-500 text-sm font-bold">{userError}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button 
                  onClick={() => setShowDeleteConfirm(null)}
                  className="flex-1 px-6 py-3 rounded-xl font-bold text-zinc-400 hover:bg-zinc-800 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={() => handleDeleteUser(showDeleteConfirm)}
                  disabled={deletingUser}
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white px-6 py-3 rounded-xl font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {deletingUser ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Eliminando...
                    </>
                  ) : 'Eliminar'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showAssignModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAssignModal(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center">
                  <UserIcon className="text-blue-500 w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Asignar Técnico</h2>
                  <p className="text-xs text-zinc-500 font-mono">{showAssignModal.ticketNumber}</p>
                </div>
              </div>

              <div className="space-y-6">
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Selecciona un técnico de la lista para asignar este ticket. El estado cambiará automáticamente a <span className="text-blue-500 font-bold">EN PROCESO</span> si estaba pendiente.
                </p>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Seleccionar Técnico</label>
                  <select 
                    value={selectedTechId}
                    onChange={(e) => setSelectedTechId(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:outline-none focus:border-blue-500 transition-all"
                  >
                    <option value="">-- Seleccionar --</option>
                    {technicians.map(tech => (
                      <option key={tech.id} value={tech.id}>{tech.nombre}</option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <button 
                    onClick={() => setShowAssignModal(null)} 
                    className="px-6 py-3 text-zinc-400 font-bold hover:text-white transition-all"
                  >
                    Cancelar
                  </button>
                  <button 
                    onClick={handleAssign}
                    disabled={!selectedTechId || assigning}
                    className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-blue-600/20 flex items-center gap-2"
                  >
                    {assigning ? 'Asignando...' : 'Confirmar'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Register Closure Modal */}
      <AnimatePresence>
        {showClosureModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowClosureModal(null);
                setShowClosureConfirm(false);
                setClosureError(null);
              }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-xl bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center">
                  <CheckCircle2 className="text-emerald-500 w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Cerrar y Resolver Ticket</h2>
                  <p className="text-xs text-zinc-500 font-mono">{showClosureModal.ticketNumber}</p>
                </div>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); setShowClosureConfirm(true); }} className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Trabajos Realizados</label>
                    <button 
                      type="button"
                      onClick={addTrabajo}
                      className="text-[10px] font-bold text-emerald-500 hover:text-emerald-400 uppercase tracking-widest flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      Añadir Tarea
                    </button>
                  </div>
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                    {closureData.trabajosRealizados.map((trabajo, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input 
                          required
                          type="text" 
                          value={trabajo}
                          onChange={(e) => updateTrabajo(idx, e.target.value)}
                          className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500" 
                          placeholder="Ej: Limpieza de ventiladores, Cambio de pasta térmica..." 
                        />
                        {closureData.trabajosRealizados.length > 1 && (
                          <button 
                            type="button"
                            onClick={() => removeTrabajo(idx)}
                            className="p-3 text-zinc-600 hover:text-red-500 transition-colors"
                          >
                            <Plus className="w-4 h-4 rotate-45" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Repuestos Utilizados</label>
                    <button 
                      type="button"
                      onClick={() => setRepuestosUsados([...repuestosUsados, { sparePartId: 0, cantidad: 1 }])}
                      className="text-[10px] font-bold text-emerald-500 hover:text-emerald-400 uppercase tracking-widest flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      Añadir Repuesto
                    </button>
                  </div>
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                    {repuestosUsados.map((ru, idx) => (
                      <div key={idx} className="flex gap-2">
                        <select 
                          required
                          value={ru.sparePartId}
                          onChange={(e) => {
                            const newRU = [...repuestosUsados];
                            newRU[idx].sparePartId = parseInt(e.target.value);
                            setRepuestosUsados(newRU);
                          }}
                          className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500"
                        >
                          <option value={0}>Seleccionar Repuesto...</option>
                          {spareParts.map(p => (
                            <option key={p.id} value={p.id} disabled={p.stock <= 0}>
                              {p.nombre} ({p.stock} disponibles)
                            </option>
                          ))}
                        </select>
                        <input 
                          type="number"
                          min="1"
                          value={ru.cantidad}
                          onChange={(e) => {
                            const newRU = [...repuestosUsados];
                            newRU[idx].cantidad = parseInt(e.target.value);
                            setRepuestosUsados(newRU);
                          }}
                          className="w-20 bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500"
                        />
                        <button 
                          type="button"
                          onClick={() => setRepuestosUsados(repuestosUsados.filter((_, i) => i !== idx))}
                          className="p-3 text-zinc-600 hover:text-red-500 transition-colors"
                        >
                          <Plus className="w-4 h-4 rotate-45" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Observaciones Finales</label>
                  <textarea 
                    required
                    rows={3}
                    value={closureData.observaciones}
                    onChange={(e) => setClosureData({...closureData, observaciones: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:outline-none focus:border-emerald-500 resize-none" 
                    placeholder="Detalles adicionales sobre la resolución..." 
                  />
                </div>

                {closureError && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-500 text-sm p-4 rounded-xl flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    {closureError}
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => {
                      setShowClosureModal(null);
                      setShowClosureConfirm(false);
                      setClosureError(null);
                    }} 
                    className="px-6 py-3 text-zinc-400 font-bold hover:text-white transition-all"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    disabled={closing}
                    className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-2"
                  >
                    {closing ? 'Cerrando...' : 'Finalizar Ticket'}
                  </button>
                </div>
              </form>

              {/* Confirmation Overlay */}
              <AnimatePresence>
                {showClosureConfirm && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-zinc-950/90 backdrop-blur-sm rounded-3xl flex items-center justify-center p-8 z-10"
                  >
                    <div className="text-center">
                      <div className="w-16 h-16 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                        <AlertCircle className="text-amber-500 w-8 h-8" />
                      </div>
                      <h3 className="text-xl font-bold text-white mb-2">¿Confirmar cierre?</h3>
                      <p className="text-zinc-400 mb-8">Una vez resuelto, el ticket no podrá ser modificado. ¿Deseas continuar?</p>
                      
                      <div className="flex flex-col gap-3">
                        <button 
                          onClick={handleRegisterClosure}
                          disabled={closing}
                          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-4 rounded-2xl transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
                        >
                          {closing ? 'Procesando...' : 'Sí, Cerrar Ticket'}
                        </button>
                        <button 
                          onClick={() => setShowClosureConfirm(false)}
                          disabled={closing}
                          className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-4 rounded-2xl transition-all"
                        >
                          No, Volver
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Register Withdrawal Modal */}
      <AnimatePresence>
        {showWithdrawalModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowWithdrawalModal(null);
                setWithdrawalError(null);
              }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-xl bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-purple-500/10 rounded-xl flex items-center justify-center">
                  <Package className="text-purple-500 w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Registrar Retiro de Equipo</h2>
                  <p className="text-xs text-zinc-500 font-mono">{showWithdrawalModal.ticketNumber}</p>
                </div>
              </div>

              <form onSubmit={handleRegisterWithdrawal} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Tipo de Equipo</label>
                    <input 
                      required
                      type="text" 
                      value={withdrawalData.tipoEquipo}
                      onChange={(e) => setWithdrawalData({...withdrawalData, tipoEquipo: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:outline-none focus:border-purple-500" 
                      placeholder="Ej: CPU, Monitor, Impresora" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">N° Inventario (Opcional)</label>
                    <input 
                      type="text" 
                      value={withdrawalData.inventario}
                      onChange={(e) => setWithdrawalData({...withdrawalData, inventario: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:outline-none focus:border-purple-500 font-mono" 
                      placeholder="Ej: 123456" 
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Responsable del Centro</label>
                  <input 
                    required
                    type="text" 
                    value={withdrawalData.responsable}
                    onChange={(e) => setWithdrawalData({...withdrawalData, responsable: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:outline-none focus:border-purple-500" 
                    placeholder="Nombre de quien entrega el equipo" 
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Descripción de Falla / Estado</label>
                  <textarea 
                    required
                    rows={3}
                    value={withdrawalData.descripcion}
                    onChange={(e) => setWithdrawalData({...withdrawalData, descripcion: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:outline-none focus:border-purple-500 resize-none" 
                    placeholder="Detalles del estado del equipo al momento del retiro..." 
                  />
                </div>

                {withdrawalError && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-500 text-sm p-4 rounded-xl flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    {withdrawalError}
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => {
                      setShowWithdrawalModal(null);
                      setWithdrawalError(null);
                    }} 
                    className="px-6 py-3 text-zinc-400 font-bold hover:text-white transition-all"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    disabled={withdrawing}
                    className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-purple-600/20 flex items-center gap-2"
                  >
                    {withdrawing ? 'Registrando...' : 'Confirmar Retiro'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* New Ticket Modal */}
      <AnimatePresence>
        {showNewTicket && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowNewTicket(false);
                setCreateError(null);
              }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl"
            >
              <h2 className="text-2xl font-bold mb-6">Crear Nuevo Ticket</h2>
              
              <form onSubmit={handleCreateTicket} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Centro / CAPS</label>
                    <div className="relative">
                      <select 
                        required
                        value={newTicketData.centro}
                        onChange={(e) => setNewTicketData({...newTicketData, centro: e.target.value})}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:outline-none focus:border-emerald-500 appearance-none"
                      >
                        <option value="" disabled>Selecciona un centro</option>
                        {CAPS_LIST.map(caps => (
                          <option key={caps} value={caps}>{caps}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Nombre del Cliente</label>
                    <input 
                      required
                      type="text" 
                      value={newTicketData.nombre}
                      onChange={(e) => setNewTicketData({...newTicketData, nombre: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:outline-none focus:border-emerald-500" 
                      placeholder="Ej: Juan Pérez" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Teléfono</label>
                    <input 
                      required
                      type="text" 
                      value={newTicketData.telefono}
                      onChange={(e) => setNewTicketData({...newTicketData, telefono: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:outline-none focus:border-emerald-500" 
                      placeholder="Ej: 11 2233-4455" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Tipo</label>
                    <div className="relative">
                      <select 
                        required
                        value={newTicketData.tipo}
                        onChange={(e) => setNewTicketData({...newTicketData, tipo: e.target.value})}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:outline-none focus:border-emerald-500 appearance-none"
                      >
                        <option value="SOFTWARE">Software / Sistema</option>
                        <option value="HARDWARE">Hardware / PC</option>
                        <option value="REDES">Redes / Internet</option>
                        <option value="IMPRESORA">Impresora / Periférico</option>
                        <option value="OTRO">Otro</option>
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none" />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Descripción</label>
                  <textarea 
                    required
                    rows={3}
                    value={newTicketData.descripcion}
                    onChange={(e) => setNewTicketData({...newTicketData, descripcion: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:outline-none focus:border-emerald-500 resize-none" 
                    placeholder="Describe el problema..." 
                  />
                </div>

                {createError && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-500 text-sm p-4 rounded-xl flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    {createError}
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => {
                      setShowNewTicket(false);
                      setCreateError(null);
                    }} 
                    className="px-6 py-3 text-zinc-400 font-bold hover:text-white transition-all"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    disabled={creating}
                    className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-2"
                  >
                    {creating ? 'Creando...' : 'Crear Ticket'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showWithdrawalReceipt && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md print:bg-white print:p-0 print:static print:inset-auto">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white text-black rounded-2xl p-8 w-full max-w-2xl shadow-2xl overflow-y-auto max-h-[90vh] print:shadow-none print:rounded-none print:w-full print:max-w-none print:p-10 print:static print:max-h-none"
            >
              <div ref={receiptRef} className="bg-white p-4 print:p-0 pdf-content">
                <div className="text-center mb-6 border-b-2 border-black pb-4">
                  <h1 className="text-xl font-black uppercase tracking-widest">Dirección de Salud Digital - Soporte Técnico</h1>
                </div>

                <div className="flex justify-between items-start mb-8 border-b pb-6 border-zinc-200">
                  <div>
                    <h1 className="text-lg font-black uppercase tracking-tighter mb-1">Comprobante de Retiro</h1>
                    <p className="text-xs text-zinc-500 font-mono">ID Retiro: #{showWithdrawalReceipt.id.toString().padStart(6, '0')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{new Date(showWithdrawalReceipt.fecha).toLocaleDateString()}</p>
                    <p className="text-[10px] text-zinc-500 uppercase tracking-widest">{new Date(showWithdrawalReceipt.fecha).toLocaleTimeString()}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-8 mb-8">
                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">Ticket Asociado</label>
                      <p className="font-mono font-bold">{showWithdrawalReceipt.ticket?.ticketNumber}</p>
                      <p className="text-sm text-zinc-600">{showWithdrawalReceipt.ticket?.centro}</p>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">Técnico que Retira</label>
                      <p className="font-bold">{showWithdrawalReceipt.tecnico?.nombre}</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">Responsable del Centro</label>
                      <p className="font-bold">{showWithdrawalReceipt.responsable}</p>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">N° Inventario</label>
                      <p className="font-mono font-bold">{showWithdrawalReceipt.inventario || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                <div className="mb-10 p-6 bg-zinc-50 rounded-xl border border-zinc-100">
                  <div className="mb-4">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">Equipo Retirado</label>
                    <p className="font-bold text-lg">{showWithdrawalReceipt.tipoEquipo}</p>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">Descripción de Falla / Estado</label>
                    <p className="text-sm leading-relaxed italic">"{showWithdrawalReceipt.descripcion}"</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-12 mt-16">
                  <div className="text-center pt-4 border-t border-zinc-300">
                    <div className="h-12"></div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Firma Responsable Centro</p>
                    <p className="text-xs font-bold mt-1">{showWithdrawalReceipt.responsable}</p>
                  </div>
                  <div className="text-center pt-4 border-t border-zinc-300">
                    <div className="h-12"></div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Firma Técnico</p>
                    <p className="text-xs font-bold mt-1">{showWithdrawalReceipt.tecnico?.nombre}</p>
                  </div>
                </div>

                <div className="mt-12 text-center text-[9px] text-zinc-400 uppercase tracking-[0.2em]">
                  Dirección de Salud Digital - Soporte Técnico
                </div>
              </div>

              <div className="mt-8 flex flex-wrap justify-end gap-3">
                <button 
                  onClick={() => setShowWithdrawalReceipt(null)}
                  className="px-6 py-3 text-zinc-500 font-bold hover:text-black transition-all"
                >
                  Cerrar
                </button>
                <button 
                  onClick={handleDownloadPDF}
                  disabled={generatingPDF}
                  className="bg-zinc-100 text-zinc-900 px-6 py-3 rounded-xl font-bold transition-all hover:bg-zinc-200 flex items-center gap-2 disabled:opacity-50"
                >
                  {generatingPDF ? 'Generando...' : 'Descargar PDF'}
                </button>
                <button 
                  onClick={handlePrint}
                  className="bg-black text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg hover:bg-zinc-800 flex items-center gap-2"
                >
                  Imprimir Comprobante
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showTicketPrint && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md print:bg-white print:p-0 print:static print:inset-auto">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white text-black rounded-2xl p-8 w-full max-w-2xl shadow-2xl overflow-y-auto max-h-[90vh] print:shadow-none print:rounded-none print:w-full print:max-w-none print:p-10 print:static print:max-h-none"
            >
              <div ref={ticketPrintRef} className="bg-white p-4 print:p-0 pdf-content">
                <div className="text-center mb-6 border-b-2 border-black pb-4">
                  <h1 className="text-xl font-black uppercase tracking-widest">Dirección de Salud Digital - Soporte Técnico</h1>
                  <p className="text-xs font-bold mt-1">INFORME DE TICKET DE SOPORTE</p>
                </div>

                <div className="flex justify-between items-start mb-8 border-b pb-6 border-zinc-200">
                  <div>
                    <h1 className="text-lg font-black uppercase tracking-tighter mb-1">Ticket #{showTicketPrint.ticketNumber}</h1>
                    <p className="text-xs text-zinc-500 font-mono">Estado: {showTicketPrint.estado.replace('_', ' ')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{new Date(showTicketPrint.fecha).toLocaleDateString()}</p>
                    <p className="text-[10px] text-zinc-500 uppercase tracking-widest">{new Date(showTicketPrint.fecha).toLocaleTimeString()}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-8 mb-8">
                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">Centro / Establecimiento</label>
                      <p className="font-bold">{showTicketPrint.centro}</p>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">Nombre del Solicitante</label>
                      <p className="font-bold">{showTicketPrint.nombre}</p>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">Teléfono</label>
                      <p className="font-mono">{showTicketPrint.telefono}</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">Tipo de Servicio</label>
                      <p className="font-bold uppercase">{showTicketPrint.tipo}</p>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">Técnico Asignado</label>
                      <p className="font-bold">{showTicketPrint.asignadoA?.nombre || 'PENDIENTE'}</p>
                    </div>
                  </div>
                </div>

                <div className="mb-10 p-6 bg-zinc-50 rounded-xl border border-zinc-100">
                  <div className="mb-4">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">Descripción del Problema</label>
                    <p className="text-sm leading-relaxed">{showTicketPrint.descripcion}</p>
                  </div>
                </div>

                {showTicketPrint.retiro && (
                  <div className="mb-10 p-6 bg-purple-50 rounded-xl border border-purple-100">
                    <h4 className="text-xs font-black uppercase tracking-widest text-purple-600 mb-4">Información de Retiro de Equipo</h4>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="text-[10px] font-bold text-purple-400 uppercase tracking-widest block mb-1">Equipo</label>
                        <p className="text-sm font-bold">{showTicketPrint.retiro.tipoEquipo}</p>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-purple-400 uppercase tracking-widest block mb-1">N° Inventario</label>
                        <p className="text-sm font-mono">{showTicketPrint.retiro.inventario || 'N/A'}</p>
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-purple-400 uppercase tracking-widest block mb-1">Estado al Retirar</label>
                      <p className="text-sm italic">"{showTicketPrint.retiro.descripcion}"</p>
                    </div>
                  </div>
                )}

                {showTicketPrint.cierre && (
                  <div className="mb-10 p-6 bg-emerald-50 rounded-xl border border-emerald-100">
                    <h4 className="text-xs font-black uppercase tracking-widest text-emerald-600 mb-4">Resolución y Cierre</h4>
                    <div className="mb-4">
                      <label className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest block mb-1">Diagnóstico / Solución</label>
                      <p className="text-sm leading-relaxed">{showTicketPrint.cierre.diagnostico}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest block mb-1">Fecha de Cierre</label>
                        <p className="text-sm font-bold">{new Date(showTicketPrint.cierre.fecha).toLocaleDateString()}</p>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest block mb-1">Técnico que Cerró</label>
                        <p className="text-sm font-bold">{showTicketPrint.cierre.tecnico?.nombre}</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-12 text-center text-[9px] text-zinc-400 uppercase tracking-[0.2em]">
                  Documento generado por el Sistema de Soporte Técnico - Salud Digital
                </div>
              </div>

              <div className="mt-8 flex flex-wrap justify-end gap-3">
                <button 
                  onClick={() => setShowTicketPrint(null)}
                  className="px-6 py-3 text-zinc-500 font-bold hover:text-black transition-all"
                >
                  Cerrar
                </button>
                <button 
                  onClick={handleDownloadTicketPDF}
                  disabled={generatingPDF}
                  className="bg-zinc-100 text-zinc-900 px-6 py-3 rounded-xl font-bold transition-all hover:bg-zinc-200 flex items-center gap-2 disabled:opacity-50"
                >
                  {generatingPDF ? 'Generando...' : 'Descargar PDF'}
                </button>
                <button 
                  onClick={handlePrint}
                  className="bg-black text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg hover:bg-zinc-800 flex items-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir Ticket
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showLogsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLogsModal(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center">
                    <History className="text-emerald-500 w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">Historial de Auditoría</h2>
                    <p className="text-xs text-zinc-500 font-mono">{showLogsModal.ticketNumber}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowLogsModal(null)}
                  className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-500 hover:text-white transition-colors"
                >
                  <Plus className="w-6 h-6 rotate-45" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4">
                {selectedTicketLogs.length === 0 ? (
                  <div className="text-center py-12 text-zinc-500 italic">
                    No hay registros de actividad para este ticket.
                  </div>
                ) : (
                  <div className="relative pl-8 space-y-8 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-px before:bg-zinc-800">
                    {selectedTicketLogs.map((log, idx) => (
                      <div key={log.id} className="relative">
                        <div className="absolute -left-[33px] top-1 w-4 h-4 rounded-full bg-zinc-900 border-2 border-emerald-500 z-10" />
                        <div className="bg-zinc-950/50 border border-zinc-800 rounded-2xl p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest bg-emerald-500/10 px-2 py-0.5 rounded">
                              {log.accion}
                            </span>
                            <span className="text-[10px] text-zinc-500 font-mono">
                              {new Date(log.fecha).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm text-zinc-300 mb-2">{log.detalles}</p>
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 bg-zinc-800 rounded-full flex items-center justify-center text-[8px] font-bold text-zinc-400">
                              {log.usuario.nombre.charAt(0)}
                            </div>
                            <span className="text-[10px] text-zinc-500 font-medium">Realizado por {log.usuario.nombre}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPartModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPartModal(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl"
            >
              <h2 className="text-xl font-bold mb-6">
                {showPartModal === 'NEW' ? 'Nuevo Repuesto' : 'Editar Repuesto'}
              </h2>
              <form onSubmit={handleSavePart} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Nombre</label>
                  <input 
                    required
                    type="text" 
                    value={partForm.nombre}
                    onChange={(e) => setPartForm({...partForm, nombre: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:outline-none focus:border-emerald-500" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Descripción</label>
                  <textarea 
                    rows={2}
                    value={partForm.descripcion}
                    onChange={(e) => setPartForm({...partForm, descripcion: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:outline-none focus:border-emerald-500 resize-none" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Stock Inicial</label>
                  <input 
                    required
                    type="number" 
                    min="0"
                    value={partForm.stock}
                    onChange={(e) => setPartForm({...partForm, stock: parseInt(e.target.value)})}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:outline-none focus:border-emerald-500" 
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowPartModal(null)}
                    className="px-6 py-3 text-zinc-400 font-bold hover:text-white transition-all"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-emerald-600/20"
                  >
                    Guardar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body * {
            visibility: hidden;
          }
          .print\\:static, .print\\:static * {
            visibility: visible;
          }
          .print\\:static {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .print\\:hidden {
            display: none !important;
          }
        }
      `}} />
    </div>
  );
}

function StatsView({ stats, loading }: { stats: any, loading: boolean }) {
  if (loading || !stats) return <div className="flex justify-center py-20 text-zinc-500">Cargando estadísticas...</div>;

  return (
    <div className="space-y-8 pb-20">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Tickets', value: stats.total, icon: TicketIcon, color: 'text-blue-500' },
          { label: 'Resueltos', value: stats.resolved, icon: CheckCircle2, color: 'text-emerald-500' },
          { label: 'Pendientes', value: stats.pending, icon: Clock, color: 'text-amber-500' },
          { label: 'En Taller', value: stats.inWorkshop, icon: Package, color: 'text-purple-500' },
        ].map((s, i) => (
          <div key={i} className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
            <div className="flex items-center justify-between mb-2">
              <s.icon className={`w-5 h-5 ${s.color}`} />
              <span className="text-2xl font-black">{s.value}</span>
            </div>
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl">
          <h3 className="text-lg font-bold mb-8">Tickets por Centro</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.byCenter}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="centro" stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '12px' }}
                  itemStyle={{ color: '#10b981' }}
                />
                <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl">
          <h3 className="text-lg font-bold mb-8">Tendencia Mensual</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="month" stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '12px' }}
                  itemStyle={{ color: '#3b82f6' }}
                />
                <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, fill: '#3b82f6' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl">
          <h3 className="text-lg font-bold mb-8">Tickets por Técnico</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.byTechnician}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="nombre" stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '12px' }}
                  itemStyle={{ color: '#8b5cf6' }}
                />
                <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

function SparePartsView({ parts, loading, onEdit, onAdd }: { parts: any[], loading: boolean, onEdit: any, onAdd: any }) {
  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Gestión de Repuestos</h2>
          <p className="text-zinc-400 text-sm">Control de inventario para reparaciones.</p>
        </div>
        <button 
          onClick={onAdd}
          className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-600/20"
        >
          <Plus className="w-5 h-5" />
          Nuevo Repuesto
        </button>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-bottom border-zinc-800 bg-zinc-950/50">
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Nombre</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Descripción</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Stock</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {loading ? (
              <tr>
                <td colSpan={4} className="px-6 py-20 text-center text-zinc-500">Cargando repuestos...</td>
              </tr>
            ) : parts.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-20 text-center text-zinc-500">No hay repuestos registrados.</td>
              </tr>
            ) : (
              parts.map(p => (
                <tr key={p.id} className="hover:bg-zinc-800/50 transition-colors">
                  <td className="px-6 py-4 font-bold text-white">{p.nombre}</td>
                  <td className="px-6 py-4 text-zinc-400 text-sm">{p.descripcion || '-'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${p.stock < 5 ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                      {p.stock} unidades
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => onEdit(p)}
                      className="p-2 hover:bg-zinc-700 rounded-lg text-zinc-400 hover:text-white transition-colors"
                    >
                      <MoreVertical className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

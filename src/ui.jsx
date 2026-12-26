// Shared UI components for ShikshaSaathi.
import React from 'react';
import { Loader2, Inbox } from 'lucide-react';

export const NavBtn = ({ icon: Icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    aria-label={label}
    aria-current={active ? 'page' : undefined}
    className={`flex flex-col items-center justify-center gap-1 px-2 py-2 flex-1 min-w-0 rounded-xl transition-all ${
      active ? 'text-emerald-400 bg-emerald-950/50' : 'text-slate-500 hover:text-slate-300'
    }`}
  >
    <Icon className={`w-5 h-5 shrink-0 ${active ? 'fill-current' : ''}`} />
    <span className="text-[10px] font-medium truncate max-w-full">{label}</span>
  </button>
);

export const StatCard = ({ label, value, sub, color }) => (
  <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
    <p className="text-slate-500 text-[10px] uppercase font-bold">{label}</p>
    <p className={`text-xl font-bold ${color === 'emerald' ? 'text-emerald-500' : 'text-blue-500'} mt-1`}>{value}</p>
    <p className="text-slate-600 text-[10px] mt-1">{sub}</p>
  </div>
);

export const LoadingState = ({ message = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-16 space-y-3">
    <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
    <p className="text-emerald-500 animate-pulse text-sm">{message}</p>
  </div>
);

export const EmptyState = ({ title, subtitle, icon: Icon = Inbox }) => (
  <div className="text-center py-10 px-4">
    <Icon className="w-10 h-10 text-slate-700 mx-auto mb-3" />
    <p className="text-slate-400 text-sm font-bold">{title}</p>
    {subtitle && <p className="text-slate-600 text-xs mt-1">{subtitle}</p>}
  </div>
);

export const SectionTitle = ({ icon: Icon, children, className = '' }) => (
  <h2 className={`text-lg font-bold flex items-center gap-2 ${className}`}>
    {Icon && <Icon className="w-5 h-5 text-emerald-500" />}
    {children}
  </h2>
);

export const RoleBadge = ({ role }) => {
  const isTeacher = role === 'teacher';
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
        isTeacher
          ? 'bg-violet-950/60 border-violet-800 text-violet-300'
          : 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${isTeacher ? 'bg-violet-400' : 'bg-emerald-400'}`} />
      {isTeacher ? 'Teacher' : 'Student'}
    </span>
  );
};

export const inputCls =
  'w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:border-emerald-500 outline-none transition-colors placeholder:text-slate-600';

export const labelCls = 'block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1';

export const primaryBtn =
  'bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-4 rounded-lg text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

export const ghostBtn =
  'bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2 px-4 rounded-lg text-sm transition-colors border border-slate-700 disabled:opacity-50';

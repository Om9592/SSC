// Shared UI components for ShikshaSaathi — refined product design system.
import React from 'react';
import { Loader2, Inbox } from 'lucide-react';

export const NavBtn = ({ icon: Icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    aria-label={label}
    aria-current={active ? 'page' : undefined}
    className={`relative flex flex-col items-center justify-center gap-1 px-2.5 py-2 flex-1 min-w-0 rounded-xl transition-all duration-150 active:scale-95 ${
      active
        ? 'text-emerald-400 bg-white/[0.06]'
        : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.03]'
    }`}
  >
    {active && (
      <span className="absolute top-0.5 h-0.5 w-6 rounded-full bg-emerald-400/90" />
    )}
    <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={active ? 2.25 : 1.75} />
    <span className={`text-[10px] tracking-tight truncate max-w-full ${active ? 'font-semibold' : 'font-medium'}`}>
      {label}
    </span>
  </button>
);

export const StatCard = ({ label, value, sub, color }) => (
  <div className="group bg-zinc-900/70 hover:bg-zinc-900 p-4 rounded-xl border border-white/[0.06] hover:border-white/[0.11] shadow-card transition-all duration-200">
    <p className="text-zinc-400 text-[11px] uppercase tracking-[0.06em] font-semibold">{label}</p>
    <p
      className={`text-2xl font-bold tracking-tight tabular-nums mt-1.5 ${
        color === 'emerald' ? 'text-emerald-400' : 'text-sky-400'
      }`}
    >
      {value}
    </p>
    {sub && <p className="text-zinc-500 text-[11px] mt-1 leading-snug">{sub}</p>}
  </div>
);

export const LoadingState = ({ message = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-20 gap-3">
    <div className="w-10 h-10 rounded-full bg-zinc-900 border border-white/[0.08] flex items-center justify-center shadow-card">
      <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
    </div>
    <p className="text-zinc-400 text-xs font-medium tracking-wide">{message}</p>
  </div>
);

export const EmptyState = ({ title, subtitle, icon: Icon = Inbox }) => (
  <div className="text-center py-12 px-6 rounded-xl border border-dashed border-white/[0.08] bg-zinc-900/30">
    <div className="w-11 h-11 rounded-xl bg-zinc-900 border border-white/[0.07] flex items-center justify-center mx-auto mb-3.5">
      <Icon className="w-5 h-5 text-zinc-500" strokeWidth={1.75} />
    </div>
    <p className="text-zinc-200 text-sm font-semibold">{title}</p>
    {subtitle && <p className="text-zinc-500 text-xs mt-1 max-w-xs mx-auto leading-relaxed">{subtitle}</p>}
  </div>
);

export const SectionTitle = ({ icon: Icon, children, className = '' }) => (
  <h2 className={`text-base font-semibold tracking-tight text-zinc-100 flex items-center gap-2 ${className}`}>
    {Icon && (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
        <Icon className="w-3.5 h-3.5" strokeWidth={2} />
      </span>
    )}
    {children}
  </h2>
);

export const RoleBadge = ({ role }) => {
  const isTeacher = role === 'teacher';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wide border ${
        isTeacher
          ? 'bg-indigo-500/10 border-indigo-400/25 text-indigo-300'
          : 'bg-emerald-500/10 border-emerald-400/25 text-emerald-300'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${isTeacher ? 'bg-indigo-400' : 'bg-emerald-400'}`} />
      {isTeacher ? 'Teacher' : 'Student'}
    </span>
  );
};

export const inputCls =
  'w-full bg-zinc-950/90 border border-white/[0.09] rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 focus:border-emerald-500/70 focus:ring-2 focus:ring-emerald-500/15 outline-none transition-all placeholder:text-zinc-500';

export const labelCls = 'block text-[11px] font-semibold text-zinc-400 tracking-wide mb-1.5';

export const primaryBtn =
  'inline-flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold py-2.5 px-4 rounded-lg text-sm shadow-sm transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed';

export const ghostBtn =
  'inline-flex items-center justify-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-medium py-2.5 px-4 rounded-lg text-sm transition-all duration-150 border border-white/[0.08] hover:border-white/[0.15] active:scale-[0.98] disabled:opacity-50';

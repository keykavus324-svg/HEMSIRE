import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export function Card({ title, subtitle, actions, children, className = '' }) {
  return (
    <div className={`bg-white rounded-xl shadow-card border border-slate-100 ${className}`}>
      {(title || actions) && (
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-1">
          <div>
            {title && <h3 className="text-lg font-bold text-lacivert">{title}</h3>}
            {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2 flex-wrap justify-end">{actions}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}

export function Button({ children, onClick, variant = 'primary', size = 'md', type = 'button', disabled, className = '', title }) {
  const variants = {
    primary: 'bg-lacivert text-white hover:bg-lacivertLight',
    bordo: 'bg-bordo text-white hover:bg-bordoDark',
    turkuaz: 'bg-turkuaz text-white hover:bg-turkuazDark',
    outline: 'bg-white text-lacivert border border-slate-300 hover:bg-slate-50',
    ghost: 'bg-transparent text-slate-600 hover:bg-slate-100',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  };
  const sizes = {
    sm: 'px-2.5 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-base',
  };
  return (
    <button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Field({ label, children, hint, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-xs font-semibold text-slate-600 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-slate-400 mt-1">{hint}</span>}
    </label>
  );
}

export const inputCls =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-turkuaz/40 focus:border-turkuaz bg-white';

export function Input(props) {
  return <input {...props} className={`${inputCls} ${props.className || ''}`} />;
}

export function Textarea(props) {
  return <textarea {...props} className={`${inputCls} ${props.className || ''}`} />;
}

export function Select({ children, ...props }) {
  return (
    <select {...props} className={`${inputCls} ${props.className || ''}`}>
      {children}
    </select>
  );
}

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose?.();
    if (open) window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-lacivert/40 p-4 pt-10">
      <div className={`bg-white rounded-2xl shadow-2xl w-full ${wide ? 'max-w-5xl' : 'max-w-2xl'} mb-10`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="text-lg font-bold text-lacivert">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
            <X size={18} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function Badge({ children, color = 'slate' }) {
  const map = {
    slate: 'bg-slate-100 text-slate-700',
    green: 'bg-emerald-100 text-emerald-800',
    red: 'bg-red-100 text-red-800',
    yellow: 'bg-amber-100 text-amber-800',
    blue: 'bg-sky-100 text-sky-800',
    teal: 'bg-teal-100 text-teal-800',
    bordo: 'bg-red-50 text-bordo',
  };
  return <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${map[color]}`}>{children}</span>;
}

export function Table({ head, rows, emptyText = 'Kayıt bulunamadı.', renderCell }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="bg-slate-50 text-left">
            {head.map((h, i) => (
              <th key={i} className="px-3 py-2.5 font-semibold text-slate-600 whitespace-nowrap border-b border-slate-200">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={head.length} className="px-3 py-8 text-center text-slate-400">
                {emptyText}
              </td>
            </tr>
          )}
          {rows.map((row, ri) => (
            <tr key={ri} className="border-b border-slate-100 hover:bg-slate-50/60">
              {row.map((cell, ci) => (
                <td key={ci} className="px-3 py-2 align-top">
                  {renderCell ? renderCell(cell, ri, ci) : cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-0">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`px-4 py-2.5 text-sm font-semibold rounded-t-lg border-b-2 -mb-px transition-colors ${
            active === t.id
              ? 'border-turkuaz text-turkuaz bg-white'
              : 'border-transparent text-slate-500 hover:text-lacivert hover:bg-slate-50'
          }`}
        >
          {t.label}
          {t.count !== undefined && (
            <span className="ml-1.5 text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full">{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-400">
      {Icon && <Icon size={40} className="mb-3 opacity-60" />}
      <p className="text-sm">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, color = 'text-lacivert', sub }) {
  return (
    <div className="bg-white rounded-xl shadow-card border border-slate-100 p-4 flex items-center gap-3">
      {Icon && (
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center bg-slate-50 ${color}`}>
          <Icon size={22} />
        </div>
      )}
      <div>
        <div className="text-xl font-extrabold text-lacivert leading-tight">{value}</div>
        <div className="text-xs text-slate-500 font-medium">{label}</div>
        {sub && <div className="text-xs text-slate-400">{sub}</div>}
      </div>
    </div>
  );
}

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (toast) {
      const t = setTimeout(onClose, 3500);
      return () => clearTimeout(t);
    }
  }, [toast, onClose]);
  if (!toast) return null;
  const renk = toast.type === 'error' ? 'bg-red-600' : toast.type === 'warn' ? 'bg-amber-500' : 'bg-emerald-600';
  return (
    <div className={`fixed bottom-5 right-5 z-[100] ${renk} text-white px-5 py-3 rounded-xl shadow-2xl text-sm font-medium max-w-sm`}>
      {toast.msg}
    </div>
  );
}

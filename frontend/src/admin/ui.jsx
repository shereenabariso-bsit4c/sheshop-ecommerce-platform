import React, { useEffect, useRef } from 'react';
import { AlertTriangle, Check, LoaderCircle, X } from 'lucide-react';

export function PanelTitle({ eyebrow, title, sub, action }) {
  return <div className="sa-heading"><div><span className="sa-eyebrow">{eyebrow}</span><h2>{title}</h2>{sub && <p>{sub}</p>}</div>{action && <div className="sa-heading-action">{action}</div>}</div>;
}
export function Spinner({ label = 'Loading live data...' }) { return <div className="sa-loading"><LoaderCircle className="sa-spin" size={24}/><span>{label}</span></div>; }
export function Blank({ title, children }) { return <div className="sa-blank"><span>◌</span><h3>{title}</h3><p>{children}</p></div>; }
export function Pill({ value }) { return <span className={`sa-pill sa-pill-${String(value || '').toLowerCase()}`}>{value || '—'}</span>; }
export function Field({ label, children, hint }) { return <label className="sa-field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>; }

export function Dialog({ title, description, children, onClose, footer }) {
  const ref = useRef(null);
  useEffect(() => {
    const original = document.activeElement;
    const priorOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.querySelector('input,select,textarea,button')?.focus();
    const onKey = event => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const focusable = [...(ref.current?.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])') || [])];
      if (!focusable.length) return;
      if (event.shiftKey && document.activeElement === focusable[0]) { event.preventDefault(); focusable.at(-1).focus(); }
      if (!event.shiftKey && document.activeElement === focusable.at(-1)) { event.preventDefault(); focusable[0].focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = priorOverflow; if (original?.isConnected) original.focus(); };
  }, [onClose]);
  return <div className="sa-veil" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={ref} role="dialog" aria-modal="true" aria-label={title} className="sa-dialog">
      <header className="sa-dialog-top"><div><h3>{title}</h3>{description && <p>{description}</p>}</div><button type="button" className="sa-icon-button" title="Close" aria-label="Close" onClick={onClose}><X size={18}/></button></header>
      <div className="sa-dialog-content">{children}</div>{footer && <footer className="sa-dialog-footer">{footer}</footer>}
    </section>
  </div>;
}
export function ConfirmDelete({ name, warning, onClose, onConfirm, busy }) {
  return <Dialog title="Confirm deletion" onClose={onClose} description="This action cannot be undone." footer={<><button type="button" className="sa-btn sa-btn-light" disabled={busy} onClick={onClose}>Keep item</button><button type="button" className="sa-btn sa-btn-danger" disabled={busy} onClick={onConfirm}>{busy ? <LoaderCircle size={15} className="sa-spin"/> : <AlertTriangle size={15}/>} Delete</button></>}>
    <p className="sa-confirm-copy">Delete <strong>{name}</strong>?</p>{warning && <div className="sa-warning">{warning}</div>}
  </Dialog>;
}
export function Toast({ data, onClose }) {
  if (!data) return null;
  return <div className={`sa-toast ${data.type === 'error' ? 'sa-toast-error' : ''}`} role="status">{data.type === 'error' ? <AlertTriangle size={17}/> : <Check size={17}/>}<span>{data.text}</span><button className="sa-icon-button" aria-label="Dismiss" onClick={onClose}><X size={15}/></button></div>;
}

"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

type ToastTone = "success" | "info" | "error";
interface ToastAction { label: string; href?: string; onClick?: () => void }
interface ToastItem { id: number; message: string; tone: ToastTone; action?: ToastAction }
interface ToastContextValue { toast: (message: string, options?: { tone?: ToastTone; action?: ToastAction; durationMs?: number }) => void }

const ToastContext = createContext<ToastContextValue>({ toast: () => undefined });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setItems((current) => current.filter((item) => item.id !== id)), []);
  const toast = useCallback<ToastContextValue["toast"]>((message, options) => {
    const id = nextId.current++;
    setItems((current) => [...current.slice(-2), { id, message, tone: options?.tone ?? "success", action: options?.action }]);
    window.setTimeout(() => dismiss(id), options?.durationMs ?? 4200);
  }, [dismiss]);
  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-region" role="region" aria-label="Notifications" aria-live="polite">
        {items.map((item) => (
          <div className={`toast toast-${item.tone}`} key={item.id} role="status">
            <span className="toast-icon" aria-hidden="true">{item.tone === "error" ? "!" : item.tone === "info" ? "i" : "✓"}</span>
            <span className="toast-message">{item.message}</span>
            {item.action ? (item.action.href
              ? <a className="toast-action" href={item.action.href}>{item.action.label}</a>
              : <button className="toast-action" type="button" onClick={() => { item.action?.onClick?.(); dismiss(item.id); }}>{item.action.label}</button>) : null}
            <button className="toast-close" type="button" aria-label="Dismiss notification" onClick={() => dismiss(item.id)}>×</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}

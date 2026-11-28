'use client';
import { createContext, useContext, useState, type ReactNode, type CSSProperties } from 'react';

export type DialogKind = 'enquiry' | 'call' | 'session';
type Ctx = { open: (kind: DialogKind, extra?: { interest?: string; city?: string }) => void; close: () => void; kind: DialogKind | null; extra: { interest?: string; city?: string } };

const UiContext = createContext<Ctx | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const [kind, setKind] = useState<DialogKind | null>(null);
  const [extra, setExtra] = useState<{ interest?: string; city?: string }>({});
  return (
    <UiContext.Provider value={{ kind, extra, open: (k, e) => { setExtra(e || {}); setKind(k); }, close: () => setKind(null) }}>
      {children}
    </UiContext.Provider>
  );
}

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error('useUi outside UiProvider');
  return ctx;
}

export function OpenButton({ kind, children, className, style, interest, city }: { kind: DialogKind; children: ReactNode; className?: string; style?: CSSProperties; interest?: string; city?: string }) {
  const { open } = useUi();
  return (
    <button type="button" className={className} style={style} onClick={() => open(kind, { interest, city })}>
      {children}
    </button>
  );
}

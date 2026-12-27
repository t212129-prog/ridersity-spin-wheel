'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface CustomSelectOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

interface CustomSelectProps {
  value: string;
  options: CustomSelectOption[];
  onChange: (nextValue: string) => void;
  className?: string;
  size?: 'sm' | 'md';
}

export function CustomSelect({
  value,
  options,
  onChange,
  className = '',
  size = 'md',
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const heightCls = size === 'sm' ? 'h-9 text-xs px-3' : 'h-10 text-sm px-3';

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`${heightCls} w-full rounded-lg border border-adm-line-strong bg-adm-sunken hover:border-adm-subtle focus:border-adm-red focus:outline-none flex items-center justify-between gap-2 text-adm-fg transition cursor-pointer`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {selected?.icon && <span className="shrink-0 flex items-center">{selected.icon}</span>}
          <span className="truncate">{selected?.label ?? ''}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-adm-muted shrink-0 transition-transform ${
            open ? 'rotate-180 text-adm-fg' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 min-w-[170px] mt-1.5 z-50 max-h-60 overflow-y-auto rounded-lg border border-adm-line-strong bg-adm-card py-1 shadow-2xl">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                  isSelected
                    ? 'bg-adm-red/15 text-adm-fg font-bold'
                    : 'text-adm-fg2 hover:bg-adm-hover hover:text-adm-fg'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0 truncate">
                  {opt.icon && <span className="shrink-0 flex items-center">{opt.icon}</span>}
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 text-adm-danger shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

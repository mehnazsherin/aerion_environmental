import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PADDING_MAP = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({ children, className = '', padding = 'md' }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/90 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.04)] ${PADDING_MAP[padding]} ${className}`}
    >
      {children}
    </div>
  );
}


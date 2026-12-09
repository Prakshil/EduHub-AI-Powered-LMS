import React from 'react';

export function WidgetSkeleton({ lines = 3, className = '' }) {
  return (
    <div className={`animate-pulse space-y-3 ${className}`} aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className={`h-4 rounded bg-slate-200 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  );
}

export function CardSkeleton({ className = '' }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-5 animate-pulse ${className}`} aria-hidden="true">
      <div className="h-4 w-1/3 rounded bg-slate-200 mb-4" />
      <div className="h-8 w-1/2 rounded bg-slate-200 mb-3" />
      <div className="h-3 w-2/3 rounded bg-slate-100" />
    </div>
  );
}

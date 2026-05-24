import React from 'react';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'success' | 'warning' | 'error' | 'info' | 'secondary';
}

export function Badge({
  children,
  className = '',
  variant = 'info',
  ...props
}: BadgeProps) {
  const baseStyle =
    'inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-medium tracking-wide border';

  const variants = {
    success: 'bg-emerald-950/40 text-emerald-400 border-emerald-500/30',
    warning: 'bg-amber-950/40 text-amber-400 border-amber-500/30',
    error: 'bg-rose-950/40 text-rose-400 border-rose-500/30',
    info: 'bg-sky-950/40 text-sky-400 border-sky-500/30',
    secondary: 'bg-zinc-800 text-slate-300 border-zinc-700/60',
  };

  return (
    <span
      className={`${baseStyle} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
export default Badge;

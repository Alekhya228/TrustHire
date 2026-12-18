import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  const variants = {
    primary: 'bg-royal text-white hover:bg-[#2748b8] shadow-sm disabled:opacity-60',
    secondary: 'bg-lavender text-royal hover:bg-[#e1e5ff] disabled:opacity-60',
    outline: 'border border-slate-200 bg-white text-navy hover:bg-slate-50 disabled:opacity-60',
    ghost: 'text-slate-600 hover:bg-slate-100 hover:text-navy',
    danger: 'bg-status-reported text-white hover:bg-[#c63c54] disabled:opacity-60',
  };
  const sizes = {
    sm: 'h-9 px-3.5 text-xs font-medium rounded-lg',
    md: 'h-10 px-4 text-sm font-semibold rounded-xl',
    lg: 'h-12 px-6 text-sm font-semibold rounded-xl',
  };
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal/40 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white shadow-card',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy placeholder:text-slate-400 focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/20 disabled:bg-slate-50',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy placeholder:text-slate-400 focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/20 disabled:bg-slate-50',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/20 disabled:bg-slate-50',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-slate-200/70', className)} />;
}

export function AlertBanner({
  tone = 'info',
  title,
  message,
  className,
}: {
  tone?: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  message: string;
  className?: string;
}) {
  const styles = {
    info: {
      wrap: 'border-trust/25 bg-paleblue/70 text-navy',
      icon: <Info className="h-4 w-4 shrink-0 text-royal" />,
    },
    success: {
      wrap: 'border-status-verified/25 bg-emerald-50 text-emerald-950',
      icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-status-verified" />,
    },
    warning: {
      wrap: 'border-status-review/30 bg-amber-50 text-amber-950',
      icon: <AlertTriangle className="h-4 w-4 shrink-0 text-status-review" />,
    },
    error: {
      wrap: 'border-status-reported/30 bg-rose-50 text-rose-950',
      icon: <AlertCircle className="h-4 w-4 shrink-0 text-status-reported" />,
    },
  }[tone];

  return (
    <div className={cn('flex items-start gap-3 rounded-xl border p-3.5 text-sm', styles.wrap, className)}>
      <div className="mt-0.5">{styles.icon}</div>
      <div className="min-w-0 flex-1 space-y-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        <p className="break-words text-xs leading-relaxed opacity-90 sm:text-sm">{message}</p>
      </div>
    </div>
  );
}

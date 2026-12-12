import { type HTMLAttributes } from 'react';
import { clsx } from 'clsx';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'active' | 'working' | 'pending' | 'error' | 'success';
}

const variants = {
  default:  'bg-zinc-800 text-zinc-400',
  active:   'bg-emerald-500/15 text-emerald-400',
  working:  'bg-blue-500/15 text-blue-400',
  pending:  'bg-yellow-500/15 text-yellow-400',
  error:    'bg-red-500/15 text-red-400',
  success:  'bg-lime-500/15 text-lime-400',
};

export function Badge({ variant = 'default', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
        variants[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export default function IconButton({ children, label, active, variant = 'ghost', onClick, className = '' }) {
  const base =
    'p-2.5 rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/30';
  const variants = {
    ghost: 'text-textMuted hover:text-textMain hover:bg-cardBg',
    danger: 'text-danger hover:bg-danger/10',
    solid: 'bg-cardBg border border-glassBorder text-textMain hover:border-accent/35',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`${base} ${variants[variant]} ${active ? 'text-accent' : ''} ${className}`}
      style={active ? { background: 'var(--color-accent-soft)' } : undefined}
    >
      {children}
    </button>
  );
}

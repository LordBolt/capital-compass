export default function IconButton({ children, label, active, variant = 'ghost', onClick, className = '' }) {
  const base =
    'p-2.5 rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accentIndigo/50';
  const variants = {
    ghost: 'text-textMuted hover:text-textMain hover:bg-cardBg',
    danger: 'text-danger hover:bg-danger/10',
    solid: 'bg-cardBg border border-glassBorder text-textMain hover:border-accentIndigo/40',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`${base} ${variants[variant]} ${active ? 'text-accentIndigo bg-accentIndigo/10' : ''} ${className}`}
    >
      {children}
    </button>
  );
}

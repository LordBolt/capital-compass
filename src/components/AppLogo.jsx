const SIZES = {
  sm: 20,
  md: 56,
  lg: 80,
};

export default function AppLogo({ size = 'md', className = '' }) {
  const px = typeof size === 'number' ? size : SIZES[size] ?? SIZES.md;

  return (
    <img
      src="/icons/icon-192.png"
      alt=""
      width={px}
      height={px}
      className={`rounded-full object-cover shrink-0 ${className}`}
      decoding="async"
    />
  );
}

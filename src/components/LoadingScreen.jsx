export default function LoadingScreen({ message = 'Syncing Vault…' }) {
  return (
    <section className="min-h-screen bg-bgDeep flex flex-col items-center justify-center gap-4 p-6">
      <img
        src="/icons/splash-512.png"
        alt=""
        width={140}
        height={140}
        className="w-[140px] h-[140px] rounded-full object-cover animate-pulse shrink-0"
        decoding="async"
      />
      <p className="text-sm font-semibold text-textMuted tracking-wide">{message}</p>
    </section>
  );
}

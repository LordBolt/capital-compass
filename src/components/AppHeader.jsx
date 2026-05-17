import { Archive, Compass, Eye, EyeOff, Moon, Sun } from 'lucide-react';
import IconButton from './ui/IconButton';

export default function AppHeader({
  isPrivate,
  onTogglePrivate,
  isDark,
  onToggleTheme,
  onOpenVault,
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-glassBorder bg-bgDeep/90 backdrop-blur-xl safe-top">
      <section className="max-w-2xl mx-auto px-4 h-12 flex items-center justify-between gap-3">
        <section className="flex items-center gap-2 min-w-0">
          <Compass className="text-accent shrink-0" size={20} strokeWidth={2.25} />
          <h1 className="text-[17px] font-semibold text-textMain leading-none">Capital Compass</h1>
        </section>

        <nav className="flex items-center shrink-0" aria-label="Settings">
          <IconButton label={isPrivate ? 'Show Amounts' : 'Hide Amounts'} onClick={onTogglePrivate}>
            {isPrivate ? <EyeOff size={19} /> : <Eye size={19} />}
          </IconButton>
          <IconButton label={isDark ? 'Light Mode' : 'Dark Mode'} onClick={onToggleTheme}>
            {isDark ? <Sun size={19} /> : <Moon size={19} />}
          </IconButton>
          <IconButton label="Backup & Export" onClick={onOpenVault}>
            <Archive size={19} />
          </IconButton>
        </nav>
      </section>
    </header>
  );
}

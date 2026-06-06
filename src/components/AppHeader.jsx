import { Archive, Eye, EyeOff, Moon, Plus, Sun } from 'lucide-react';
import AppLogo from './AppLogo';
import IconButton from './ui/IconButton';

export default function AppHeader({
  isPrivate,
  onTogglePrivate,
  isDark,
  onToggleTheme,
  onOpenVault,
  onNewEntry,
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-glassBorder bg-bgDeep/90 backdrop-blur-xl safe-top">
      <section className="max-w-2xl mx-auto px-4 min-h-12 py-2.5 flex items-center justify-between gap-2">
        <section className="flex items-center gap-2 min-w-0">
          <AppLogo size="sm" />
          <h1 className="text-[17px] font-semibold text-textMain leading-snug truncate">
            Capital Compass
          </h1>
        </section>

        <section className="flex items-center shrink-0 gap-1">
          {onNewEntry && (
            <button
              type="button"
              onClick={onNewEntry}
              className="hidden md:inline-flex items-center gap-1.5 btn-primary px-3.5 py-2 text-sm font-semibold mr-1"
            >
              <Plus size={17} strokeWidth={2.25} />
              New Entry
            </button>
          )}
          <nav className="flex items-center" aria-label="Settings">
            <IconButton label={isPrivate ? 'Show Amounts' : 'Hide Amounts'} onClick={onTogglePrivate}>
              {isPrivate ? <EyeOff size={19} /> : <Eye size={19} />}
            </IconButton>
            <IconButton label={isDark ? 'Light Mode' : 'Dark Mode'} onClick={onToggleTheme}>
              {isDark ? <Sun size={19} /> : <Moon size={19} />}
            </IconButton>
            <IconButton label="Data Vault" onClick={onOpenVault}>
              <Archive size={19} />
            </IconButton>
          </nav>
        </section>
      </section>
    </header>
  );
}

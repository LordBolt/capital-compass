import { useCallback, useEffect, useRef, useState } from 'react';
import { signOut } from 'firebase/auth';
import { clearAuthSession } from './utils/authSessionStorage';
import {
  ChevronDown,
  Download,
  Database,
  Bot,
  Upload,
  LogOut,
  Heart,
} from 'lucide-react';
import { auth } from './firebase';
import { MONTH_NAMES } from './constants';
import { formatMonthKey, matchesMonthYear, resolveMonthlyConfig } from './utils/monthKeys';
import { downloadCsv, expensesToCsv } from './utils/exportCsv';
import { useBackAwareClose, useRegisterBackClose } from './context/BackStackContext';
import ModalShell from './components/ui/ModalShell';
import ConfirmDialog from './components/ConfirmDialog';

import { isIos, isStandaloneDisplay } from './utils/pwaDisplay';

function VaultMenu({ title, open, onToggle, children }) {
  return (
    <article className="surface-grouped overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-3 text-left active:bg-fill/30"
      >
        <span className="text-sm font-semibold text-textMain">{title}</span>
        <ChevronDown
          size={18}
          className={`text-textMuted shrink-0 transition-transform duration-subtle ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden
        />
      </button>
      {open && (
        <section className="border-t border-glassBorder px-2 pb-2 pt-1 space-y-0.5">
          {children}
        </section>
      )}
    </article>
  );
}

function VaultSubMenu({ title, open, onToggle, children }) {
  return (
    <section className="rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-2 px-2.5 py-2.5 text-left rounded-lg active:bg-fill/25"
      >
        <span className="text-sm font-medium text-textMain">{title}</span>
        <ChevronDown
          size={16}
          className={`text-textMuted shrink-0 transition-transform duration-subtle ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden
        />
      </button>
      {open && <section className="pl-1 pb-1 space-y-0.5">{children}</section>}
    </section>
  );
}

function VaultAction({ label, onClick, icon: Icon = Download }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-lg text-left text-sm font-medium text-textMain active:bg-fill/30"
    >
      <span>{label}</span>
      <Icon size={15} className="text-textMuted shrink-0" />
    </button>
  );
}

export default function VaultModal({
  vault,
  isOpen,
  onClose,
  selectedMonth,
  selectedYear,
  onSuccess,
  onError,
}) {
  const fileRef = useRef(null);
  const mountedRef = useRef(true);
  const [importConfirm, setImportConfirm] = useState(false);
  const [pendingImport, setPendingImport] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(null);
  const [menus, setMenus] = useState({
    export: false,
    exportMonth: false,
    exportFull: false,
    import: false,
  });

  const closeImportConfirm = useCallback(() => setImportConfirm(false), []);
  const close = useBackAwareClose(onClose);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const flipMenu = (key) => setMenus((m) => ({ ...m, [key]: !m[key] }));

  const toggleExport = () =>
    setMenus((m) => ({
      ...m,
      export: !m.export,
      exportMonth: m.export ? false : m.exportMonth,
      exportFull: m.export ? false : m.exportFull,
    }));

  useRegisterBackClose(isOpen, onClose);
  useRegisterBackClose(importConfirm, closeImportConfirm);

  if (!isOpen) return null;

  const downloadJSON = (data, filename) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportAll = () => {
    downloadJSON(
      {
        version: '2.1',
        exportDate: new Date().toISOString(),
        expenses: vault.expenses,
        monthlyConfigs: vault.monthlyConfigs,
      },
      `CapitalCompass_FullBackup_${Date.now()}.json`,
    );
    onSuccess?.('Backup downloaded');
  };

  const handleExportAllCsv = () => {
    downloadCsv(expensesToCsv(vault.expenses), `CapitalCompass_All_${Date.now()}.csv`);
    onSuccess?.('CSV downloaded');
  };

  const handleExportMonth = () => {
    const monthKey = formatMonthKey(selectedYear, selectedMonth);
    const monthExpenses = vault.expenses.filter((e) =>
      matchesMonthYear(e, selectedMonth, selectedYear),
    );
    const { config } = resolveMonthlyConfig(vault.monthlyConfigs, selectedYear, selectedMonth);

    downloadJSON(
      {
        version: '2.1',
        targetMonth: monthKey,
        exportDate: new Date().toISOString(),
        summary: {
          totalTransactions: monthExpenses.length,
          baseIncome: config.income || '0',
          budgets: config.budgets || {},
        },
        expenses: monthExpenses,
      },
      `CapitalCompass_${monthKey}.json`,
    );
    onSuccess?.('Month exported');
  };

  const handleExportMonthCsv = () => {
    const monthKey = formatMonthKey(selectedYear, selectedMonth);
    const monthExpenses = vault.expenses.filter((e) =>
      matchesMonthYear(e, selectedMonth, selectedYear),
    );
    downloadCsv(expensesToCsv(monthExpenses), `CapitalCompass_${monthKey}.csv`);
    onSuccess?.('Month CSV downloaded');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (!mountedRef.current) return;
      try {
        const data = JSON.parse(event.target.result);
        setPendingImport(data);
        setImportConfirm(true);
      } catch {
        onError?.('Invalid JSON file');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const runImport = async () => {
    if (!pendingImport) return;
    setImportConfirm(false);
    setImporting(true);
    setImportProgress({ done: 0, total: 0 });
    try {
      const result = await vault.migrateData(pendingImport, (progress) => {
        if (mountedRef.current) setImportProgress(progress);
      });
      if (!mountedRef.current) return;
      if (result.ok) {
        onSuccess?.(`Import complete: ${result.imported} records`);
        setPendingImport(null);
      } else {
        onError?.(result.error || 'Import failed');
      }
    } catch (err) {
      if (mountedRef.current) onError?.(err.message || 'Import failed');
    } finally {
      if (mountedRef.current) {
        setImporting(false);
        setImportProgress(null);
      }
    }
  };

  const handleSignOut = async () => {
    try {
      clearAuthSession();
      if (auth) await signOut(auth);
      close();
    } catch (err) {
      onError?.(err.message || 'Could not sign out');
    }
  };

  const progressPercent =
    importProgress?.total > 0
      ? Math.round((importProgress.done / importProgress.total) * 100)
      : 0;

  const openFilePicker = () => fileRef.current?.click();

  const monthLabel = `${MONTH_NAMES[selectedMonth]} ${selectedYear}`;
  const showInstallHelp = !isStandaloneDisplay();

  return (
    <>
      <ModalShell
        isOpen={isOpen}
        onClose={onClose}
        title="Data Vault"
        subtitle="Export and Backup"
      >
        <section className="space-y-2">
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFileUpload}
          />

          {showInstallHelp && (
            <article className="rounded-xl px-3.5 py-3 border border-accent/25 bg-cardBg">
              <p className="text-sm font-semibold text-textMain">Install App</p>
              <p className="text-xs text-textMuted mt-1 leading-relaxed">
                {isIos()
                  ? 'In Safari: Share → Add to Home Screen.'
                  : 'Browser menu → Install app, or Add to Home Screen.'}
              </p>
            </article>
          )}

          {importing && (
            <article className="rounded-xl p-3 border border-accent/25 bg-cardBg">
              <p className="text-xs text-textMuted mb-2">Importing… {progressPercent}%</p>
              <span className="h-1.5 w-full bg-fill rounded-full block overflow-hidden">
                <span
                  className="h-full block rounded-full bg-accent transition-all duration-200"
                  style={{ width: `${progressPercent}%` }}
                />
              </span>
            </article>
          )}

          <VaultMenu title="Export" open={menus.export} onToggle={toggleExport}>
            <VaultSubMenu
              title={monthLabel}
              open={menus.exportMonth}
              onToggle={() => flipMenu('exportMonth')}
            >
              <VaultAction label="JSON" onClick={handleExportMonth} icon={Bot} />
              <VaultAction label="CSV" onClick={handleExportMonthCsv} icon={Bot} />
            </VaultSubMenu>
            <VaultSubMenu
              title="Full Backup"
              open={menus.exportFull}
              onToggle={() => flipMenu('exportFull')}
            >
              <VaultAction label="JSON" onClick={handleExportAll} icon={Database} />
              <VaultAction label="CSV" onClick={handleExportAllCsv} icon={Database} />
            </VaultSubMenu>
          </VaultMenu>

          <VaultMenu title="Import" open={menus.import} onToggle={() => flipMenu('import')}>
            <VaultAction
              label="Import JSON"
              onClick={openFilePicker}
              icon={Upload}
            />
            <p className="px-2.5 pb-1 text-[10px] text-textMuted">
              Merges data; matching IDs overwrite.
            </p>
          </VaultMenu>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={importing}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-danger/30 text-danger text-sm font-semibold active:bg-danger/10 disabled:opacity-50"
          >
            <LogOut size={16} />
            Sign Out
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-textSubtle pt-2">
            <span>Made with</span>
            <Heart
              size={13}
              strokeWidth={2}
              fill="none"
              className="text-danger shrink-0"
              aria-hidden
            />
            <span>by Bolt</span>
          </p>
        </section>
      </ModalShell>

      <ConfirmDialog
        isOpen={importConfirm}
        onClose={() => {
          if (!importing) {
            setImportConfirm(false);
            setPendingImport(null);
          }
        }}
        onConfirm={runImport}
        title="Import into cloud vault?"
        message="Matching expense IDs will be overwritten. Matching month keys will be overwritten. Existing records are not deleted unless they are missing from the file. Download a backup first if you are unsure."
        confirmLabel="Import"
        secondaryLabel="Download Full Backup First"
        onSecondary={handleExportAll}
      />
    </>
  );
}

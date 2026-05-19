import { useCallback, useRef, useState } from 'react';
import { signOut } from 'firebase/auth';
import { Download, Database, Bot, Upload, LogOut, Heart, Share, Smartphone } from 'lucide-react';
import { auth } from './firebase';
import { MONTH_NAMES } from './constants';
import { formatMonthKey, resolveMonthlyConfig } from './utils/monthKeys';
import { downloadCsv, expensesToCsv } from './utils/exportCsv';
import { useRegisterBackClose } from './context/BackStackContext';
import ModalShell from './components/ui/ModalShell';
import ConfirmDialog from './components/ConfirmDialog';

function isStandaloneDisplay() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true
  );
}

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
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
  const [importConfirm, setImportConfirm] = useState(false);
  const [pendingImport, setPendingImport] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(null);

  const closeImportConfirm = useCallback(() => setImportConfirm(false), []);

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
    const monthExpenses = vault.expenses.filter(
      (e) => e.month === selectedMonth && e.year === selectedYear,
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
    const monthExpenses = vault.expenses.filter(
      (e) => e.month === selectedMonth && e.year === selectedYear,
    );
    downloadCsv(expensesToCsv(monthExpenses), `CapitalCompass_${monthKey}.csv`);
    onSuccess?.('Month CSV downloaded');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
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
      const result = await vault.migrateData(pendingImport, setImportProgress);
      if (result.ok) {
        onSuccess?.(`Import complete: ${result.imported} records`);
        setPendingImport(null);
      } else {
        onError?.(result.error || 'Import failed');
      }
    } catch (err) {
      onError?.(err.message || 'Import failed');
    } finally {
      setImporting(false);
      setImportProgress(null);
    }
  };

  const handleSignOut = async () => {
    try {
      if (auth) await signOut(auth);
      onClose();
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

  const exportActions = [
    {
      icon: Bot,
      label: `Export ${monthLabel} (JSON)`,
      sub: 'Transactions plus that month’s income & budget settings',
      onClick: handleExportMonth,
    },
    {
      icon: Bot,
      label: `Export ${monthLabel} (CSV)`,
      sub: 'Spreadsheet-friendly transaction list',
      onClick: handleExportMonthCsv,
    },
    {
      icon: Database,
      label: 'Full backup (JSON)',
      sub: 'All months, transactions, and configs',
      onClick: handleExportAll,
    },
    {
      icon: Database,
      label: 'Full export (CSV)',
      sub: 'All transactions for Excel or Sheets',
      onClick: handleExportAllCsv,
    },
  ];

  return (
    <>
      <ModalShell
        isOpen={isOpen}
        onClose={onClose}
        title="Data Vault"
        subtitle={`Export & backup · viewing ${monthLabel}`}
        size="lg"
      >
        <section className="p-5 md:p-6 space-y-3 max-h-[78vh] overflow-y-auto">
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFileUpload}
          />

          {showInstallHelp && (
            <article className="rounded-xl p-4 border border-accent/25 bg-cardBg">
              <section className="flex items-start gap-3">
                <span className="p-2 rounded-lg bg-fill text-accent shrink-0">
                  {isIos() ? <Share size={20} /> : <Smartphone size={20} />}
                </span>
                <section>
                  <p className="text-sm font-bold text-textMain">Add to Home Screen</p>
                  <p className="text-xs text-textMuted mt-1 leading-relaxed">
                    {isIos()
                      ? 'In Safari: tap Share, then “Add to Home Screen”. Opens full-screen like an app.'
                      : 'Use your browser menu → Install app, or Add to Home Screen for quick access.'}
                  </p>
                </section>
              </section>
            </article>
          )}

          {importing && (
            <article className="rounded-xl p-4 border border-accent/25 bg-cardBg">
              <p className="text-xs text-textMuted mb-2">Importing… {progressPercent}%</p>
              <span className="h-2 w-full bg-fill rounded-full block overflow-hidden">
                <span
                  className="h-full block rounded-full bg-accent transition-all duration-200"
                  style={{ width: `${progressPercent}%` }}
                />
              </span>
            </article>
          )}

          {exportActions.map(({ icon: Icon, label, sub, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className="w-full flex items-center justify-between p-4 rounded-xl border transition-colors text-left bg-cardBg border-glassBorder hover:border-textMuted"
            >
              <section className="flex items-center gap-3 min-w-0">
                <span className="p-2 rounded-lg bg-fill text-textMuted shrink-0">
                  <Icon size={20} />
                </span>
                <section className="min-w-0">
                  <p className="text-sm font-bold text-textMain">{label}</p>
                  <p className="text-[10px] font-medium text-textMuted">{sub}</p>
                </section>
              </section>
              <Download size={16} className="text-textMuted shrink-0" />
            </button>
          ))}

          <button
            type="button"
            onClick={openFilePicker}
            disabled={importing}
            className="w-full flex items-center justify-between p-4 rounded-xl border transition-colors text-left disabled:opacity-50 bg-cardBg border-glassBorder hover:border-textMuted"
          >
            <section className="flex items-center gap-3">
              <span className="p-2 rounded-lg bg-bgDeep text-textMuted">
                <Upload size={20} />
              </span>
              <section>
                <p className="text-sm font-bold text-textMain">Import JSON</p>
                <p className="text-[10px] font-medium text-textMuted">
                  Merges data; matching IDs overwrite.
                </p>
              </section>
            </section>
            <Upload size={16} className="text-textMuted" />
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 p-4 rounded-xl border border-danger/30 text-danger text-sm font-semibold hover:bg-danger/10 transition-colors mt-2"
          >
            <LogOut size={18} />
            Sign Out
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-textSubtle pt-3">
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
        secondaryLabel="Download full backup first"
        onSecondary={handleExportAll}
      />
    </>
  );
}

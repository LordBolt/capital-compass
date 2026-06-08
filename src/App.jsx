import { useState, useEffect, useCallback, useMemo } from 'react';
import { useHorizontalSwipe } from './hooks/useHorizontalSwipe';
import { useSyncBadge } from './hooks/useSyncBadge';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured } from './firebase';
import { useVault } from './useVault';
import { useMonthFinance } from './hooks/useMonthFinance';
import { useTheme } from './hooks/useTheme';
import { usePrivateMode } from './hooks/usePrivateMode';
import { ToastProvider, useToast } from './context/ToastContext';
import { BackStackProvider } from './context/BackStackContext';
import { fmt } from './utils';
import {
  MONTH_NAMES,
  MONTH_NAMES_UPPER,
  DEFAULT_PAYMENT_METHOD,
  OFFLINE_SAVED_MSG,
} from './constants';
import { APP_VIEW_IDS } from './navViews';
import { rolloverTransactionId } from './utils/monthKeys';
import { filterAndGroupLedger } from './utils/ledgerFilter';
import {
  dismissRolloverForMonth,
  isRolloverDismissed,
  loadDismissedRollovers,
} from './utils/rolloverDismiss';
import { getAuthLoadTimeoutMs } from './utils/pendingSyncStorage';
import {
  clearAuthSession,
  loadAuthSession,
  saveAuthSession,
} from './utils/authSessionStorage';
import Auth from './Auth';
import FirebaseSetupScreen from './components/FirebaseSetupScreen';
import LoadingScreen from './components/LoadingScreen';
import AppHeader from './components/AppHeader';
import MonthStepper from './components/MonthStepper';
import SyncStatusLine from './components/SyncStatusLine';
import TodayPanel from './components/TodayPanel';
import LedgerPanel from './components/LedgerPanel';
import BottomNav from './components/BottomNav';
import DesktopNav from './components/DesktopNav';
import ConfirmDialog from './components/ConfirmDialog';
import VaultModal from './VaultModal';
import TransactionModal from './TransactionModal';
import MonthlyConfigModal from './MonthlyConfigModal';
import SettleModal from './SettleModal';
import PwaPrompts from './components/PwaPrompts';
import FloatingAddButton from './components/FloatingAddButton';
import YearInsightsModal from './components/YearInsightsModal';

function MainApp() {
  const { toast } = useToast();
  const notify = useCallback(
    (message, arg2) => {
      if (arg2 === undefined) {
        if (message) toast(message);
        return;
      }
      if (typeof arg2 === 'object') toast(message, arg2);
      else toast(message, arg2);
    },
    [toast],
  );

  const [user, setUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const vault = useVault(user);
  const { toggleTheme, isDark } = useTheme();
  const { isPrivate, togglePrivate } = usePrivateMode();

  const [activeView, setActiveView] = useState('home');
  const [showVault, setShowVault] = useState(false);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [seedTemplate, setSeedTemplate] = useState(null);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showSettleModal, setShowSettleModal] = useState(false);
  const [showYearInsights, setShowYearInsights] = useState(false);
  const [rolloverConfirm, setRolloverConfirm] = useState(false);
  const [ledgerResetConfirm, setLedgerResetConfirm] = useState(false);
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerFilter, setLedgerFilter] = useState(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [touchSwipeEnabled, setTouchSwipeEnabled] = useState(false);
  const [dismissedRollovers, setDismissedRollovers] = useState(() => loadDismissedRollovers());

  const todayDate = useMemo(() => new Date(), []);
  const todayMonth = todayDate.getMonth();
  const todayYear = todayDate.getFullYear();

  const finance = useMonthFinance(vault, selectedMonth, selectedYear);

  const mask = useCallback((val) => (isPrivate ? '••••' : val), [isPrivate]);
  const monthLabel = `${MONTH_NAMES[selectedMonth]} ${selectedYear}`;

  const rolloverBannerDismissed = isRolloverDismissed(
    dismissedRollovers,
    selectedYear,
    selectedMonth,
  );

  const handleDismissRollover = useCallback(() => {
    setDismissedRollovers((prev) =>
      dismissRolloverForMonth(prev, selectedYear, selectedMonth),
    );
  }, [selectedYear, selectedMonth]);

  const filteredLedger = useMemo(
    () =>
      filterAndGroupLedger(finance.currentMonthExpenses, ledgerSearch, ledgerFilter),
    [finance.currentMonthExpenses, ledgerSearch, ledgerFilter],
  );

  useSyncBadge(vault.pendingCount);

  useEffect(() => {
    if (!auth) {
      setIsAuthLoading(false);
      return undefined;
    }

    let cancelled = false;
    let resolvedInitial = false;

    const applyUser = (nextUser) => {
      if (cancelled) return;
      setUser(nextUser);
      setIsAuthLoading(false);
    };

    let authTimeoutId;

    const resolveInitial = async () => {
      await new Promise((resolve) => {
        authTimeoutId = setTimeout(resolve, getAuthLoadTimeoutMs());
      });

      if (cancelled || resolvedInitial) return;
      resolvedInitial = true;

      if (auth.currentUser) {
        saveAuthSession(auth.currentUser);
        applyUser(auth.currentUser);
        return;
      }

      const cached = loadAuthSession();
      if (cached) {
        applyUser(cached);
        return;
      }

      clearAuthSession();
      applyUser(null);
    };

    void resolveInitial();

    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      if (cancelled) return;

      if (firebaseUser) {
        resolvedInitial = true;
        saveAuthSession(firebaseUser);
        setUser(firebaseUser);
        setIsAuthLoading(false);
        return;
      }

      const cached = loadAuthSession();
      if (cached) {
        resolvedInitial = true;
        setUser(cached);
        setIsAuthLoading(false);
        return;
      }

      resolvedInitial = true;
      clearAuthSession();
      setUser(null);
      setIsAuthLoading(false);
    });

    return () => {
      cancelled = true;
      if (authTimeoutId != null) clearTimeout(authTimeoutId);
      unsub();
    };
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const sync = () => setTouchSwipeEnabled(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    setLedgerSearch('');
    setLedgerFilter(null);
  }, [selectedMonth, selectedYear]);

  const onSwipeLeft = useCallback(() => {
    setActiveView((view) => {
      const idx = APP_VIEW_IDS.indexOf(view);
      if (idx === -1 || idx >= APP_VIEW_IDS.length - 1) return view;
      return APP_VIEW_IDS[idx + 1];
    });
  }, []);

  const onSwipeRight = useCallback(() => {
    setActiveView((view) => {
      const idx = APP_VIEW_IDS.indexOf(view);
      if (idx <= 0) return view;
      return APP_VIEW_IDS[idx - 1];
    });
  }, []);

  const swipeHandlers = useHorizontalSwipe({
    enabled: touchSwipeEnabled && APP_VIEW_IDS.includes(activeView),
    onSwipeLeft,
    onSwipeRight,
  });

  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const jumpToToday = () => {
    const now = new Date();
    setSelectedMonth(now.getMonth());
    setSelectedYear(now.getFullYear());
  };

  const jumpToMonth = (monthIndex, yr) => {
    setSelectedMonth(monthIndex);
    setSelectedYear(yr);
    setActiveView('home');
  };

  const openNewEntry = useCallback((template) => {
    setEditingItem(null);
    setSeedTemplate(template || null);
    setShowTransactionModal(true);
  }, []);

  const applyCategoryFilter = useCallback((category) => {
    setLedgerFilter({ category });
    setActiveView('ledger');
  }, []);

  const clearLedgerFilter = useCallback(() => {
    setLedgerFilter(null);
  }, []);

  const closeTransactionModal = useCallback(() => {
    setShowTransactionModal(false);
    setEditingItem(null);
    setSeedTemplate(null);
  }, []);

  const closeYearInsights = useCallback(() => setShowYearInsights(false), []);
  const closeLedgerResetConfirm = useCallback(() => setLedgerResetConfirm(false), []);

  const handleRetrySync = useCallback(async () => {
    const { synced, failed } = await vault.retryPendingSync();
    if (synced > 0) {
      notify(synced === 1 ? '1 change synced' : `${synced} changes synced`);
    }
    if (failed > 0) {
      notify('Some changes could not sync yet', 'error');
    }
    if (synced === 0 && failed === 0 && vault.pendingCount > 0) {
      notify('Still offline. Try again when connected.', 'error');
    }
  }, [vault, notify]);

  const executeClearMonthLedger = async () => {
    const count = finance.sortedExpenses.length;
    if (count === 0) {
      notify('No entries to clear for this month', 'error');
      throw new Error('Empty month');
    }
    try {
      const { deleted } = await vault.clearMonthTransactions(selectedMonth, selectedYear);
      setLedgerSearch('');
      setLedgerFilter(null);
      notify(deleted === 1 ? '1 entry removed' : `${deleted} entries removed`);
    } catch (err) {
      notify(err.message || 'Could not clear ledger', 'error');
      throw err;
    }
  };

  const executeRollover = async () => {
    if (finance.hasRollover) {
      notify('Balance already moved for this month', 'error');
      throw new Error('Already moved');
    }
    const { prevMonth, prevYear, prevNetSavings } = finance;
    const rolloverDate = new Date(selectedYear, selectedMonth, 1, 9, 0, 0);
    try {
      const result = await vault.logTransaction({
        id: rolloverTransactionId(selectedYear, selectedMonth, prevYear, prevMonth),
        desc: `Rollover from ${MONTH_NAMES_UPPER[prevMonth]}`,
        amount: prevNetSavings.toString(),
        category: 'Other',
        method: DEFAULT_PAYMENT_METHOD,
        type: 'income',
        timestamp: rolloverDate.getTime(),
        month: selectedMonth,
        year: selectedYear,
        displayDate: rolloverDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      });
      notify(
        result?.queued
          ? OFFLINE_SAVED_MSG
          : 'Balance moved to this month',
      );
    } catch (err) {
      notify(err.message || 'Could not move balance', 'error');
      throw err;
    }
  };

  const showFab =
    !showTransactionModal &&
    !showVault &&
    !showConfigModal &&
    !showSettleModal;

  const entryMonth = selectedMonth;
  const entryYear = selectedYear;

  if (isAuthLoading) return <LoadingScreen message="Loading…" />;
  if (!user) return <Auth />;
  if (vault.isLoading) return <LoadingScreen />;

  return (
    <section className="min-h-screen bg-bgDeep text-textMain font-sans">
      <AppHeader
        isPrivate={isPrivate}
        onTogglePrivate={togglePrivate}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onOpenVault={() => setShowVault(true)}
        onNewEntry={showFab ? () => openNewEntry() : undefined}
      />

      <MonthStepper
        monthIndex={selectedMonth}
        year={selectedYear}
        onPrev={handlePrevMonth}
        onNext={handleNextMonth}
        onJumpToday={jumpToToday}
        onJumpToMonth={jumpToMonth}
      />

      <SyncStatusLine
        lastSyncAt={vault.lastSyncAt}
        pendingCount={vault.pendingCount}
        isOnline={isOnline}
        syncError={vault.syncError}
        onSync={handleRetrySync}
        isSyncing={vault.isSyncingPending}
      />

      <main className="max-w-2xl mx-auto px-4 pb-28 md:pb-10 pt-2">
        <DesktopNav active={activeView} onChange={setActiveView} />

        <div
          key={`${activeView}-${selectedMonth}-${selectedYear}`}
          className="touch-pan-y min-h-[50vh]"
          {...swipeHandlers}
        >
            {activeView === 'home' && (
              <TodayPanel
                finance={finance}
                vault={vault}
                mask={mask}
                isPrivate={isPrivate}
                monthIndex={selectedMonth}
                year={selectedYear}
                isCurrentMonth={selectedMonth === todayMonth && selectedYear === todayYear}
                rolloverDismissed={rolloverBannerDismissed}
                onDismissRollover={handleDismissRollover}
                onCategoryFilter={applyCategoryFilter}
                onEditEntry={(item) => {
                  setEditingItem(item);
                  setSeedTemplate(null);
                  setShowTransactionModal(true);
                }}
                onQuickAdd={openNewEntry}
                onOpenConfig={() => setShowConfigModal(true)}
                onOpenSettle={() => setShowSettleModal(true)}
                onRollover={() => setRolloverConfirm(true)}
                onOpenYearInsights={() => setShowYearInsights(true)}
              />
            )}

            {activeView === 'ledger' && (
              <LedgerPanel
                groupedLedger={filteredLedger.groups}
                entryCount={filteredLedger.sorted.length}
                totalCount={finance.sortedExpenses.length}
                currency={vault.currency}
                mask={mask}
                monthLabel={monthLabel}
                searchQuery={ledgerSearch}
                onSearchChange={setLedgerSearch}
                ledgerFilter={ledgerFilter}
                onClearFilter={clearLedgerFilter}
                onResetMonth={() => setLedgerResetConfirm(true)}
                onEdit={(item) => {
                  setEditingItem(item);
                  setSeedTemplate(null);
                  setShowTransactionModal(true);
                }}
              />
            )}
          </div>
      </main>

      <PwaPrompts />
      <BottomNav active={activeView} onChange={setActiveView} />

      {showFab && <FloatingAddButton onClick={() => openNewEntry()} />}

      <VaultModal
        vault={vault}
        isOpen={showVault}
        onClose={() => setShowVault(false)}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        onSuccess={(msg) => notify(msg)}
        onError={(msg) => notify(msg, 'error')}
      />
      <TransactionModal
        vault={vault}
        finance={finance}
        isOpen={showTransactionModal}
        onClose={closeTransactionModal}
        editingItem={editingItem}
        seedTemplate={seedTemplate}
        selectedMonth={entryMonth}
        selectedYear={entryYear}
        onSuccess={notify}
        onError={(msg) => notify(msg, 'error')}
      />
      <MonthlyConfigModal
        vault={vault}
        isOpen={showConfigModal}
        onClose={() => setShowConfigModal(false)}
        monthKey={finance.monthKey}
        monthName={MONTH_NAMES[selectedMonth]}
        year={selectedYear}
        selectedMonth={selectedMonth}
        onSuccess={(msg) => notify(msg || 'Saved')}
        onError={(msg) => notify(msg, 'error')}
      />
      <SettleModal
        vault={vault}
        isOpen={showSettleModal}
        onClose={() => setShowSettleModal(false)}
        pendingBalance={finance.ccBalance}
        monthAvailable={Math.max(0, finance.netSavings)}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        onSuccess={(msg) => notify(msg || 'Payment recorded')}
        onError={(msg) => notify(msg, 'error')}
      />
      <YearInsightsModal
        isOpen={showYearInsights}
        onClose={closeYearInsights}
        vault={vault}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        mask={mask}
      />

      <ConfirmDialog
        isOpen={rolloverConfirm}
        onClose={() => setRolloverConfirm(false)}
        onConfirm={executeRollover}
        title="Move last month's balance?"
        message={`Add ${vault.currency}${fmt(finance.prevNetSavings)} actual surplus from ${MONTH_NAMES[finance.prevMonth]} as income for ${MONTH_NAMES[selectedMonth]}.`}
        confirmLabel="Move Balance"
      />
      <ConfirmDialog
        isOpen={ledgerResetConfirm}
        onClose={closeLedgerResetConfirm}
        onConfirm={executeClearMonthLedger}
        title="Clear this month's ledger?"
        message={`Permanently delete all ${finance.sortedExpenses.length} entries for ${monthLabel}. Month setup (income and budgets) is not affected.`}
        confirmLabel="Clear Ledger"
        danger
      />
    </section>
  );
}

export default function App() {
  if (!isFirebaseConfigured) {
    return <FirebaseSetupScreen />;
  }

  return (
    <ToastProvider>
      <BackStackProvider>
        <MainApp />
      </BackStackProvider>
    </ToastProvider>
  );
}

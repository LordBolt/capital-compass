import { useState, useEffect, useCallback } from 'react';
import { useHorizontalSwipe } from './hooks/useHorizontalSwipe';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured } from './firebase';
import { useVault } from './useVault';
import { useMonthFinance } from './hooks/useMonthFinance';
import { useTheme } from './hooks/useTheme';
import { usePrivateMode } from './hooks/usePrivateMode';
import { ToastProvider, useToast } from './context/ToastContext';
import { BackStackProvider, useRegisterBackClose } from './context/BackStackContext';
import { fmt } from './utils';
import { MONTH_NAMES, MONTH_NAMES_UPPER, DEFAULT_PAYMENT_METHOD } from './constants';
import { rolloverTransactionId } from './utils/monthKeys';
import Auth from './Auth';
import FirebaseSetupScreen from './components/FirebaseSetupScreen';
import LoadingScreen from './components/LoadingScreen';
import AppHeader from './components/AppHeader';
import MonthStepper from './components/MonthStepper';
import DashboardPanel from './components/DashboardPanel';
import LedgerPanel from './components/LedgerPanel';
import BottomNav from './components/BottomNav';
import DesktopNav from './components/DesktopNav';
import OfflineBanner from './components/OfflineBanner';
import SyncErrorBanner from './components/SyncErrorBanner';
import ConfirmDialog from './components/ConfirmDialog';
import VaultModal from './VaultModal';
import TransactionModal from './TransactionModal';
import MonthlyConfigModal from './MonthlyConfigModal';
import SettleModal from './SettleModal';
import PwaPrompts from './components/PwaPrompts';
import PendingSyncBanner from './components/PendingSyncBanner';

function MainApp() {
  const { toast } = useToast();
  const [user, setUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const vault = useVault(user);
  const { toggleTheme, isDark } = useTheme();
  const { isPrivate, togglePrivate } = usePrivateMode();

  const [activeView, setActiveView] = useState('home');
  const [showVault, setShowVault] = useState(false);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showSettleModal, setShowSettleModal] = useState(false);
  const [rolloverConfirm, setRolloverConfirm] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [touchSwipeEnabled, setTouchSwipeEnabled] = useState(false);

  const finance = useMonthFinance(vault, selectedMonth, selectedYear);
  const mask = useCallback((val) => (isPrivate ? '••••' : val), [isPrivate]);
  const monthLabel = `${MONTH_NAMES[selectedMonth]} ${selectedYear}`;

  useEffect(() => {
    if (!auth) {
      setIsAuthLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthLoading(false);
    });
    return () => unsub();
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

  const onSwipeLeft = useCallback(() => {
    setActiveView((view) => (view === 'home' ? 'ledger' : view));
  }, []);

  const onSwipeRight = useCallback(() => {
    setActiveView((view) => (view === 'ledger' ? 'home' : view));
  }, []);

  const swipeHandlers = useHorizontalSwipe({
    enabled: touchSwipeEnabled,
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
  };

  const openNewEntry = () => {
    setEditingItem(null);
    setShowTransactionModal(true);
  };

  const closeTransactionModal = useCallback(() => {
    setShowTransactionModal(false);
    setEditingItem(null);
  }, []);

  const closeVault = useCallback(() => setShowVault(false), []);
  const closeConfig = useCallback(() => setShowConfigModal(false), []);
  const closeSettle = useCallback(() => setShowSettleModal(false), []);
  const closeRolloverConfirm = useCallback(() => setRolloverConfirm(false), []);

  useRegisterBackClose(showTransactionModal, closeTransactionModal);
  useRegisterBackClose(showVault, closeVault);
  useRegisterBackClose(showConfigModal, closeConfig);
  useRegisterBackClose(showSettleModal, closeSettle);
  useRegisterBackClose(rolloverConfirm, closeRolloverConfirm);

  const handleRetrySync = useCallback(async () => {
    const { synced, failed } = await vault.retryPendingSync();
    if (synced > 0) {
      toast(synced === 1 ? '1 change synced' : `${synced} changes synced`);
    }
    if (failed > 0) {
      toast('Some changes could not sync yet', 'error');
    }
    if (synced === 0 && failed === 0 && vault.pendingCount > 0) {
      toast('Still offline — try again when connected', 'error');
    }
  }, [vault, toast]);

  const executeRollover = async () => {
    if (finance.hasRollover) {
      toast('Balance already moved for this month', 'error');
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
      toast(
        result?.queued
          ? 'Saved offline — will sync when you are back online'
          : 'Balance moved to this month',
      );
    } catch (err) {
      toast(err.message || 'Could not move balance', 'error');
      throw err;
    }
  };

  if (isAuthLoading) return <LoadingScreen message="Loading…" />;
  if (!user) return <Auth />;
  if (vault.isLoading) return <LoadingScreen />;

  return (
    <section className="min-h-screen bg-bgDeep text-textMain font-sans">
      {!isOnline && <OfflineBanner />}
      <PendingSyncBanner
        count={vault.pendingCount}
        onRetry={handleRetrySync}
        isRetrying={vault.isSyncingPending}
      />
      <SyncErrorBanner message={vault.syncError} />

      <AppHeader
        isPrivate={isPrivate}
        onTogglePrivate={togglePrivate}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onOpenVault={() => setShowVault(true)}
      />

      <MonthStepper
        monthIndex={selectedMonth}
        year={selectedYear}
        onPrev={handlePrevMonth}
        onNext={handleNextMonth}
        onJumpToday={jumpToToday}
        onJumpToMonth={jumpToMonth}
      />

      <main className="max-w-2xl mx-auto px-4 pb-24 md:pb-10 pt-2">
        <DesktopNav active={activeView} onChange={setActiveView} />

        <div
          key={`${activeView}-${selectedMonth}-${selectedYear}`}
          className="animate-fade-up touch-pan-y min-h-[50vh]"
          {...swipeHandlers}
        >
        {activeView === 'home' ? (
          <DashboardPanel
            finance={finance}
            vault={vault}
            mask={mask}
            isPrivate={isPrivate}
            monthIndex={selectedMonth}
            year={selectedYear}
            onOpenConfig={() => setShowConfigModal(true)}
            onOpenSettle={() => setShowSettleModal(true)}
            onRollover={() => setRolloverConfirm(true)}
            onOpenLedger={() => setActiveView('ledger')}
            onAddEntry={openNewEntry}
          />
        ) : (
          <LedgerPanel
            groupedLedger={finance.groupedLedger}
            entryCount={finance.sortedExpenses.length}
            currency={vault.currency}
            mask={mask}
            monthLabel={monthLabel}
            onEdit={(item) => {
              setEditingItem(item);
              setShowTransactionModal(true);
            }}
          />
        )}
        </div>
      </main>

      <PwaPrompts />
      <BottomNav active={activeView} onChange={setActiveView} />

      <VaultModal
        vault={vault}
        isOpen={showVault}
        onClose={() => setShowVault(false)}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        onSuccess={(msg) => toast(msg)}
        onError={(msg) => toast(msg, 'error')}
      />
      <TransactionModal
        vault={vault}
        isOpen={showTransactionModal}
        onClose={closeTransactionModal}
        editingItem={editingItem}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        onSuccess={(msg) => toast(msg)}
        onError={(msg) => toast(msg, 'error')}
      />
      <MonthlyConfigModal
        vault={vault}
        isOpen={showConfigModal}
        onClose={() => setShowConfigModal(false)}
        monthKey={finance.monthKey}
        monthName={MONTH_NAMES[selectedMonth]}
        year={selectedYear}
        selectedMonth={selectedMonth}
        onSuccess={(msg) => toast(msg || 'Saved')}
        onError={(msg) => toast(msg, 'error')}
      />
      <SettleModal
        vault={vault}
        isOpen={showSettleModal}
        onClose={() => setShowSettleModal(false)}
        pendingBalance={finance.ccBalance}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        onSuccess={(msg) => toast(msg || 'Payment recorded')}
        onError={(msg) => toast(msg, 'error')}
      />

      <ConfirmDialog
        isOpen={rolloverConfirm}
        onClose={() => setRolloverConfirm(false)}
        onConfirm={executeRollover}
        title="Move last month's balance?"
        message={`Add ${vault.currency}${fmt(finance.prevNetSavings)} from ${MONTH_NAMES[finance.prevMonth]} as income for ${MONTH_NAMES[selectedMonth]}.`}
        confirmLabel="Move Balance"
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

// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from './test/renderUi';
import VaultModal from './VaultModal';

const downloadCsv = vi.fn();
const expensesToCsv = vi.fn((rows) => `rows:${rows.length}`);

vi.mock('./utils/exportCsv', () => ({
  downloadCsv: (...args) => downloadCsv(...args),
  expensesToCsv: (...args) => expensesToCsv(...args),
}));

vi.mock('./firebase', () => ({
  auth: null,
}));

vi.mock('firebase/auth', () => ({
  signOut: vi.fn(),
}));

function makeExpense({ id, date, month, year }) {
  const [y, m, d] = date.split('-').map(Number);
  return {
    id,
    desc: id,
    amount: '100',
    type: 'expense',
    category: 'Survival',
    method: 'UPI',
    month,
    year,
    timestamp: new Date(y, m - 1, d, 12, 0, 0).getTime(),
  };
}

const vault = {
  expenses: [
    makeExpense({
      id: 'june-1',
      date: '2026-06-03',
      month: 5,
      year: 2026,
    }),
    makeExpense({
      id: 'may-spill',
      date: '2026-05-31',
      month: 5,
      year: 2026,
    }),
    makeExpense({
      id: 'may-1',
      date: '2026-05-15',
      month: 4,
      year: 2026,
    }),
  ],
  monthlyConfigs: {},
  migrateData: vi.fn(),
};

describe('VaultModal UI', () => {
  beforeEach(() => {
    downloadCsv.mockClear();
    expensesToCsv.mockClear();
  });

  it('exports only calendar-June rows from month CSV action', async () => {
    const user = userEvent.setup();

    renderWithProviders(
      <VaultModal
        vault={vault}
        isOpen
        onClose={vi.fn()}
        selectedMonth={5}
        selectedYear={2026}
        onSuccess={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Export' }));
    await user.click(screen.getByRole('button', { name: 'June 2026' }));
    await user.click(screen.getByRole('button', { name: 'CSV' }));

    expect(expensesToCsv).toHaveBeenCalledOnce();
    const exported = expensesToCsv.mock.calls[0][0];
    expect(exported).toHaveLength(1);
    expect(exported[0].id).toBe('june-1');
    expect(downloadCsv).toHaveBeenCalledWith('rows:1', 'CapitalCompass_2026-06.csv');
  });
});

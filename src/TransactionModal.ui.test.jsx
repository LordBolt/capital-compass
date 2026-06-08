// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from './test/renderUi';
import TransactionModal from './TransactionModal';

const vault = {
  currency: '₹',
  logTransaction: vi.fn().mockResolvedValue({ queued: false }),
  updateTransaction: vi.fn(),
  deleteTransaction: vi.fn(),
};

function renderNewEntryModal(overrides = {}) {
  return renderWithProviders(
    <TransactionModal
      vault={vault}
      finance={null}
      isOpen
      onClose={vi.fn()}
      editingItem={null}
      selectedMonth={5}
      selectedYear={2026}
      {...overrides}
    />,
  );
}

describe('TransactionModal UI', () => {
  it('locks date picker to the selected month', () => {
    renderNewEntryModal();

    const dateInput = document.querySelector('input[type="date"]');
    expect(dateInput).toHaveAttribute('min', '2026-06-01');
    expect(dateInput).toHaveAttribute('max', '2026-06-30');
    expect(dateInput.value).toMatch(/^2026-06-/);
  });

  it('saves entry with calendar month from picked date', async () => {
    const user = userEvent.setup();
    vault.logTransaction.mockClear();

    renderNewEntryModal();

    await user.click(screen.getByRole('button', { name: 'Fixed' }));
    await user.click(screen.getByRole('button', { name: 'UPI' }));
    await user.type(screen.getByPlaceholderText(/rent|utilities/i), 'PG Rent');

    const amountInput = document.querySelector('input[inputmode="decimal"].text-3xl');
    await user.clear(amountInput);
    await user.type(amountInput, '18500');

    fireEvent.change(document.querySelector('input[type="date"]'), {
      target: { value: '2026-06-08' },
    });

    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(vault.logTransaction).toHaveBeenCalledOnce();
    });

    const payload = vault.logTransaction.mock.calls[0][0];
    expect(payload.month).toBe(5);
    expect(payload.year).toBe(2026);
    const savedDate = new Date(payload.timestamp);
    expect(savedDate.getMonth()).toBe(5);
    expect(savedDate.getDate()).toBe(8);
    expect(savedDate.getFullYear()).toBe(2026);
  });

  it('disables previous-day control on the first day of the selected month', () => {
    renderNewEntryModal();

    const dateInput = document.querySelector('input[type="date"]');
    fireEvent.change(dateInput, { target: { value: '2026-06-01' } });

    expect(screen.getByRole('button', { name: 'Previous day' })).toBeDisabled();
  });
});

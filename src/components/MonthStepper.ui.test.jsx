// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../test/renderUi';
import MonthStepper from './MonthStepper';

describe('MonthStepper UI', () => {
  it('shows month and year', () => {
    renderWithProviders(
      <MonthStepper
        monthIndex={5}
        year={2026}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onJumpToday={vi.fn()}
        onJumpToMonth={vi.fn()}
      />,
    );

    expect(screen.getByText('June')).toBeInTheDocument();
    expect(screen.getByText('2026')).toBeInTheDocument();
  });

  it('fires prev and next handlers', async () => {
    const user = userEvent.setup();
    const onPrev = vi.fn();
    const onNext = vi.fn();

    renderWithProviders(
      <MonthStepper
        monthIndex={4}
        year={2026}
        onPrev={onPrev}
        onNext={onNext}
        onJumpToday={vi.fn()}
        onJumpToMonth={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Previous Month' }));
    await user.click(screen.getByRole('button', { name: 'Next Month' }));

    expect(onPrev).toHaveBeenCalledOnce();
    expect(onNext).toHaveBeenCalledOnce();
  });

  it('shows Today jump when not on current month', async () => {
    const user = userEvent.setup();
    const onJumpToday = vi.fn();

    renderWithProviders(
      <MonthStepper
        monthIndex={3}
        year={2026}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onJumpToday={onJumpToday}
        onJumpToMonth={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Today' }));
    expect(onJumpToday).toHaveBeenCalledOnce();
  });

  it('opens month picker and applies selection', async () => {
    const user = userEvent.setup();
    const onJumpToMonth = vi.fn();

    renderWithProviders(
      <MonthStepper
        monthIndex={4}
        year={2026}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onJumpToday={vi.fn()}
        onJumpToMonth={onJumpToMonth}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Choose Month and Year' }));
    await user.click(screen.getByRole('button', { name: 'Apr' }));
    await user.click(screen.getByRole('button', { name: 'Go to April 2026' }));

    expect(onJumpToMonth).toHaveBeenCalledWith(3, 2026);
  });
});

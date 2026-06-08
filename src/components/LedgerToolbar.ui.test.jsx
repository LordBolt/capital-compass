// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@testing-library/react';
import LedgerToolbar from './LedgerToolbar';

describe('LedgerToolbar UI', () => {
  it('updates search query', async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();

    render(
      <LedgerToolbar
        searchQuery=""
        onSearchChange={onSearchChange}
        filter={null}
        onClearFilter={vi.fn()}
        filteredCount={10}
        totalCount={10}
      />,
      { reactStrictMode: false },
    );

    await user.type(screen.getByRole('searchbox', { name: 'Search ledger' }), 'lunch');
    expect(onSearchChange).toHaveBeenCalled();
  });

  it('shows active filter chip and clears it', async () => {
    const user = userEvent.setup();
    const onClearFilter = vi.fn();

    render(
      <LedgerToolbar
        searchQuery=""
        onSearchChange={vi.fn()}
        filter={{ category: 'Buffer' }}
        onClearFilter={onClearFilter}
        filteredCount={3}
        totalCount={10}
      />,
      { reactStrictMode: false },
    );

    expect(screen.getByText('Buffer')).toBeInTheDocument();
    expect(screen.getByText('3 of 10')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Buffer/i }));
    expect(onClearFilter).toHaveBeenCalledOnce();
  });
});

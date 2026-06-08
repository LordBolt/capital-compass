import { render } from '@testing-library/react';
import { BackStackProvider } from '../context/BackStackContext';

export function renderWithProviders(ui, options = {}) {
  return render(<BackStackProvider>{ui}</BackStackProvider>, {
    reactStrictMode: false,
    ...options,
  });
}

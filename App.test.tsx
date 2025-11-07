import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';
import { CryptoMode } from './types';

// We can mock the child component to isolate the App component's logic.
vi.mock('./components/CryptoPanel', () => ({
  CryptoPanel: ({ mode }: { mode: CryptoMode }) => <div data-testid="crypto-panel" data-mode={mode}></div>
}));

describe('App', () => {
  it('renders the header and tabs correctly', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /CypherVault/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Encrypt/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Decrypt/i })).toBeInTheDocument();
  });

  it('starts with the Encrypt tab active by default', () => {
    render(<App />);
    const encryptTab = screen.getByRole('tab', { name: /Encrypt/i });
    const decryptTab = screen.getByRole('tab', { name: /Decrypt/i });
    const panel = screen.getByTestId('crypto-panel');

    expect(encryptTab).toHaveAttribute('aria-selected', 'true');
    expect(decryptTab).toHaveAttribute('aria-selected', 'false');
    expect(panel).toHaveAttribute('data-mode', CryptoMode.Encrypt);
  });

  it('switches to the Decrypt tab when clicked', () => {
    render(<App />);
    const encryptTab = screen.getByRole('tab', { name: /Encrypt/i });
    const decryptTab = screen.getByRole('tab', { name: /Decrypt/i });
    const panel = screen.getByTestId('crypto-panel');

    // Click the Decrypt tab
    fireEvent.click(decryptTab);

    // Assert that the state has changed
    expect(encryptTab).toHaveAttribute('aria-selected', 'false');
    expect(decryptTab).toHaveAttribute('aria-selected', 'true');
    expect(panel).toHaveAttribute('data-mode', CryptoMode.Decrypt);
  });
  
  it('switches back to the Encrypt tab when clicked', () => {
    render(<App />);
    const encryptTab = screen.getByRole('tab', { name: /Encrypt/i });
    const decryptTab = screen.getByRole('tab', { name: /Decrypt/i });
    const panel = screen.getByTestId('crypto-panel');
    
    // Switch to Decrypt first
    fireEvent.click(decryptTab);
    expect(panel).toHaveAttribute('data-mode', CryptoMode.Decrypt);

    // Switch back to Encrypt
    fireEvent.click(encryptTab);

    // Assert that the state has changed back
    expect(encryptTab).toHaveAttribute('aria-selected', 'true');
    expect(decryptTab).toHaveAttribute('aria-selected', 'false');
    expect(panel).toHaveAttribute('data-mode', CryptoMode.Encrypt);
  });
});

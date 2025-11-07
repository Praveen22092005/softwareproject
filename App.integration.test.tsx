import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

// --- FIX 1: Mock the entire cryptoService module ---
// This prevents the test from calling the real encryption logic,
// which would fail in the JSDOM environment.
vi.mock('./services/cryptoService', () => ({
  encrypt: vi.fn(async (data: ArrayBuffer, password: string) => {
    // Return a fake, successful result to test the UI's response.
    const fakeEncryptedData = new TextEncoder().encode('fake-encrypted-data').buffer;
    return Promise.resolve(fakeEncryptedData);
  }),
  // Mock decrypt as well in case it's needed in other tests.
  decrypt: vi.fn(),
}));


// --- FIX 2: Mock Browser APIs that don't exist in the JSDOM test environment ---
global.URL.createObjectURL = vi.fn(() => 'mock-url');
global.URL.revokeObjectURL = vi.fn();

// This is the critical fix: JSDOM's File object doesn't have arrayBuffer.
// We must add it to the prototype for the test to work.
if (File.prototype.arrayBuffer === undefined) {
    File.prototype.arrayBuffer = vi.fn(async function (this: File) {
        // FIX: Explicitly specify the Promise generic type to ArrayBuffer.
        // This ensures the mock function's return type matches the original
        // File.prototype.arrayBuffer signature, resolving the TypeScript error.
        return new Promise<ArrayBuffer>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => {
                resolve(reader.result as ArrayBuffer);
            };
            reader.readAsArrayBuffer(this);
        });
    });
}


describe('App Integration Test', () => {
  it('should allow a user to encrypt a file from start to finish', async () => {
    // 1. Render the entire application
    render(<App />);

    // 2. Verify we start on the Encrypt tab
    const encryptTab = screen.getByRole('tab', { name: /Encrypt/i });
    expect(encryptTab).toHaveAttribute('aria-selected', 'true');

    // 3. Find the (hidden) file input using its test ID
    const fileInput = screen.getByTestId('file-input');

    // 4. Create a mock file to "upload"
    const testFile = new File(['hello world'], 'test.txt', { type: 'text/plain' });

    // 5. Simulate the user selecting the file
    fireEvent.change(fileInput, {
      target: { files: [testFile] },
    });

    // 6. Verify the UI updates to show the selected file
    expect(await screen.findByText(/1 file\(s\) selected/i)).toBeInTheDocument();
    expect(screen.getByText('test.txt')).toBeInTheDocument();

    // 7. Find the password input and simulate typing a valid password
    const passkeyInput = screen.getByLabelText('Passkey');
    fireEvent.change(passkeyInput, { target: { value: 'ValidPassword123!' } });

    // 8. Find the "Encrypt & Download" button and click it
    const encryptButton = screen.getByRole('button', { name: /Encrypt & Download/i });
    expect(encryptButton).not.toBeDisabled(); // The button should be enabled now
    fireEvent.click(encryptButton);

    // 9. Wait for the success message and download link to appear
    expect(await screen.findByText('Encryption successful!')).toBeInTheDocument();
    const downloadLink = screen.getByRole('link', { name: /Download/i });

    // 10. Verify the final result is correct
    expect(downloadLink).toBeInTheDocument();
    expect(downloadLink).toHaveAttribute('download', 'test.txt.cyph');
  });
});
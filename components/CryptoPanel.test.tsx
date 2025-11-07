import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CryptoPanel } from './CryptoPanel';
import { CryptoMode } from '../types';
import * as cryptoService from '../services/cryptoService';

// Mock the cryptoService to prevent actual encryption/decryption
vi.mock('../services/cryptoService');

// Mock Browser APIs not available in JSDOM
global.URL.createObjectURL = vi.fn(() => 'mock-blob-url');
global.URL.revokeObjectURL = vi.fn();

// Add arrayBuffer to File prototype for JSDOM
if (File.prototype.arrayBuffer === undefined) {
    File.prototype.arrayBuffer = vi.fn(async function (this: File) {
        return new Promise<ArrayBuffer>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => {
                resolve(reader.result as ArrayBuffer);
            };
            reader.readAsArrayBuffer(this);
        });
    });
}

const mockEncrypt = vi.mocked(cryptoService.encrypt);
const mockDecrypt = vi.mocked(cryptoService.decrypt);

describe('CryptoPanel', () => {
    beforeEach(() => {
        // Reset mocks before each test
        vi.clearAllMocks();
    });

    const testFile = new File(['test content'], 'test.txt', { type: 'text/plain' });

    describe('Encrypt Mode', () => {
        beforeEach(() => {
            render(<CryptoPanel mode={CryptoMode.Encrypt} />);
        });

        it('renders the encrypt panel correctly', () => {
            expect(screen.getByRole('heading', { name: /Encrypt Files/i })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /Encrypt & Download/i })).toBeInTheDocument();
            expect(screen.getByText(/Drop file\(s\) here or click to select/i)).toBeInTheDocument();
        });

        it('disables the submit button initially', () => {
            expect(screen.getByRole('button', { name: /Encrypt & Download/i })).toBeDisabled();
        });

        it('shows password strength indicator when typing a passkey', async () => {
            const passkeyInput = screen.getByLabelText('Passkey');
            await userEvent.type(passkeyInput, 'short');
            expect(screen.getByText('At least 8 characters')).toHaveClass('text-red-500');
            await userEvent.clear(passkeyInput);
            await userEvent.type(passkeyInput, 'ValidPass1!');
            expect(screen.getByText('At least 8 characters')).toHaveClass('text-[#4AF626]');
        });

        it('enables the submit button when a file is selected and a valid passkey is entered', async () => {
            const submitButton = screen.getByRole('button', { name: /Encrypt & Download/i });
            const fileInput = screen.getByTestId('file-input');
            const passkeyInput = screen.getByLabelText('Passkey');

            // Select a file
            await userEvent.upload(fileInput, testFile);
            expect(await screen.findByText('test.txt')).toBeInTheDocument();
            expect(submitButton).toBeDisabled(); // Passkey still missing

            // Enter a valid passkey
            await userEvent.type(passkeyInput, 'ValidPassword123!');
            expect(submitButton).toBeEnabled();
        });

        it('calls encrypt service on submit and shows success message', async () => {
            mockEncrypt.mockResolvedValue(new ArrayBuffer(8));
            
            const fileInput = screen.getByTestId('file-input');
            const passkeyInput = screen.getByLabelText('Passkey');
            const submitButton = screen.getByRole('button', { name: /Encrypt & Download/i });

            await userEvent.upload(fileInput, testFile);
            await userEvent.type(passkeyInput, 'ValidPassword123!');
            await userEvent.click(submitButton);

            await waitFor(() => {
                expect(cryptoService.encrypt).toHaveBeenCalledWith(expect.any(ArrayBuffer), 'ValidPassword123!');
            });
            
            expect(await screen.findByText('Encryption successful!')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: /Download/i })).toHaveAttribute('download', 'test.txt.cyph');
        });

        it('shows an error message if encryption fails', async () => {
            mockEncrypt.mockRejectedValue(new Error('Encryption failed!'));

            const fileInput = screen.getByTestId('file-input');
            const passkeyInput = screen.getByLabelText('Passkey');
            const submitButton = screen.getByRole('button', { name: /Encrypt & Download/i });

            await userEvent.upload(fileInput, testFile);
            await userEvent.type(passkeyInput, 'ValidPassword123!');
            await userEvent.click(submitButton);

            expect(await screen.findByText('Encryption failed!')).toBeInTheDocument();
        });
    });

    describe('Decrypt Mode', () => {
        beforeEach(() => {
            render(<CryptoPanel mode={CryptoMode.Decrypt} />);
        });
        
        it('renders the decrypt panel correctly', () => {
            expect(screen.getByRole('heading', { name: /Decrypt Files/i })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /Decrypt & Download/i })).toBeInTheDocument();
            expect(screen.getByText(/Drop .cyph file\(s\) here or click to select/i)).toBeInTheDocument();
        });

        it('does not show password strength indicator', async () => {
            const passkeyInput = screen.getByLabelText('Passkey');
            await userEvent.type(passkeyInput, 'anypasskey');
            expect(screen.queryByText('A strong passkey must contain:')).not.toBeInTheDocument();
        });
        
        it('enables the submit button when a file and passkey are provided', async () => {
            const submitButton = screen.getByRole('button', { name: /Decrypt & Download/i });
            const fileInput = screen.getByTestId('file-input');
            const passkeyInput = screen.getByLabelText('Passkey');

            await userEvent.upload(fileInput, testFile);
            expect(await screen.findByText('test.txt')).toBeInTheDocument();
            expect(submitButton).toBeDisabled();

            await userEvent.type(passkeyInput, 'anypasskey');
            expect(submitButton).toBeEnabled();
        });

        it('calls decrypt service on submit and shows success message', async () => {
            mockDecrypt.mockResolvedValue(new ArrayBuffer(8));
            
            const encryptedFile = new File(['encrypted'], 'test.txt.cyph', { type: 'application/octet-stream' });
            const fileInput = screen.getByTestId('file-input');
            const passkeyInput = screen.getByLabelText('Passkey');
            const submitButton = screen.getByRole('button', { name: /Decrypt & Download/i });

            await userEvent.upload(fileInput, encryptedFile);
            await userEvent.type(passkeyInput, 'anypasskey');
            await userEvent.click(submitButton);

            await waitFor(() => {
                expect(cryptoService.decrypt).toHaveBeenCalledWith(expect.any(ArrayBuffer), 'anypasskey');
            });
            
            expect(await screen.findByText('Decryption successful!')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: /Download/i })).toHaveAttribute('download', 'test.txt');
        });
    });
});

import { describe, it, expect } from 'vitest';
import { encrypt, decrypt } from './cryptoService';

describe('cryptoService', () => {
  const isArrayBuffer = (value: any): value is ArrayBuffer => {
    return Object.prototype.toString.call(value) === '[object ArrayBuffer]';
  };

  it('should encrypt and decrypt data successfully with the correct passkey', async () => {
    const originalText = 'This is a secret message.';
    const passkey = 'strong_password_123!';
    const data = new TextEncoder().encode(originalText).buffer;

    // Encrypt the data
    const encryptedData = await encrypt(data, passkey);

    // FIX: Use a robust type check that works across different JS realms (workers)
    // instead of relying on constructor identity.
    expect(isArrayBuffer(encryptedData)).toBe(true);
    
    // This assertion can now be more specific since we know it's an ArrayBuffer
    if (isArrayBuffer(encryptedData)) {
      expect(encryptedData.byteLength).toBeGreaterThan(data.byteLength);
    }

    // Decrypt the data
    const decryptedData = await decrypt(encryptedData, passkey);
    expect(isArrayBuffer(decryptedData)).toBe(true);

    // Verify the decrypted data matches the original
    const decryptedText = new TextDecoder().decode(decryptedData);
    expect(decryptedText).toBe(originalText);
  });

  it('should fail to decrypt data with an incorrect passkey', async () => {
    const originalText = 'Another secret message.';
    const correctPasskey = 'correct_passkey';
    const incorrectPasskey = 'wrong_passkey';
    const data = new TextEncoder().encode(originalText).buffer;

    // Encrypt with the correct passkey
    const encryptedData = await encrypt(data, correctPasskey);

    // Attempt to decrypt with the incorrect passkey and expect it to throw
    await expect(decrypt(encryptedData, incorrectPasskey)).rejects.toThrow(
      'Decryption failed. This is likely due to an incorrect passkey or corrupted file.'
    );
  });

  it('should produce different encrypted outputs for the same input due to random salt and IV', async () => {
    const originalText = 'Same input, different output.';
    const passkey = 'a_simple_passkey';
    const data = new TextEncoder().encode(originalText).buffer;

    // Encrypt the same data twice
    const encryptedData1 = await encrypt(data, passkey);
    const encryptedData2 = await encrypt(data, passkey);

    // The results should not be the same because of the random salt and IV
    const view1 = new Uint8Array(encryptedData1);
    const view2 = new Uint8Array(encryptedData2);
    expect(view1).not.toEqual(view2);

    // But both should be decryptable
    const decryptedData1 = await decrypt(encryptedData1, passkey);
    const decryptedText1 = new TextDecoder().decode(decryptedData1);
    expect(decryptedText1).toBe(originalText);

    const decryptedData2 = await decrypt(encryptedData2, passkey);
    const decryptedText2 = new TextDecoder().decode(decryptedData2);
    expect(decryptedText2).toBe(originalText);
  });
});

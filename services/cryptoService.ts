const SALT_LENGTH = 16;
const IV_LENGTH = 12;
const PBKDF2_ITERATIONS = 100000;

/**
 * Derives a cryptographic key from a password using PBKDF2.
 * @param passkey The user's password.
 * @param salt The salt for key derivation.
 * @returns A promise that resolves to a CryptoKey.
 */
const getKey = (passkey: string, salt: Uint8Array): Promise<CryptoKey> => {
  const passkeyBuffer = new TextEncoder().encode(passkey);
  return crypto.subtle.importKey(
    'raw',
    passkeyBuffer,
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  ).then(baseKey =>
    crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256',
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    )
  );
};

/**
 * Encrypts data using AES-GCM with a key derived from a passkey.
 * @param data The data to encrypt as an ArrayBuffer.
 * @param passkey The password to use for encryption.
 * @returns A promise that resolves to the encrypted data as an ArrayBuffer.
 *          The result contains the salt, IV, and ciphertext concatenated.
 */
export const encrypt = async (data: ArrayBuffer, passkey: string): Promise<ArrayBuffer> => {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const key = await getKey(passkey, salt);

  const encryptedContent = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv },
    key,
    data
  );

  const result = new Uint8Array(SALT_LENGTH + IV_LENGTH + encryptedContent.byteLength);
  result.set(salt, 0);
  result.set(iv, SALT_LENGTH);
  result.set(new Uint8Array(encryptedContent), SALT_LENGTH + IV_LENGTH);

  return result.buffer;
};

/**
 * Decrypts data using AES-GCM with a key derived from a passkey.
 * @param encryptedData The encrypted data, including salt and IV.
 * @param passkey The password to use for decryption.
 * @returns A promise that resolves to the decrypted data as an ArrayBuffer.
 */
export const decrypt = async (encryptedData: ArrayBuffer, passkey: string): Promise<ArrayBuffer> => {
  try {
    const dataArray = new Uint8Array(encryptedData);
    const salt = dataArray.slice(0, SALT_LENGTH);
    const iv = dataArray.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
    const ciphertext = dataArray.slice(SALT_LENGTH + IV_LENGTH);

    const key = await getKey(passkey, salt);

    const decryptedContent = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      ciphertext
    );

    return decryptedContent;
  } catch (error) {
    console.error('Decryption failed:', error);
    // Throw a more user-friendly error to be caught in the UI.
    throw new Error('Decryption failed. This is likely due to an incorrect passkey or corrupted file.');
  }
};

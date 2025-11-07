import React, { useState, useCallback, useMemo, useRef } from 'react';
import { CryptoMode } from '../types';
import { encrypt, decrypt } from '../services/cryptoService';

interface CryptoPanelProps {
  mode: CryptoMode;
}

const UploadIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M12 15l-4-4m4 4l4-4m-4 4V3" />
    </svg>
);

const SpinnerIcon = () => (
    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

const PasswordStrengthIndicator: React.FC<{ criteria: Record<string, boolean> }> = ({ criteria }) => {
    const rules = [
        { key: 'minLength', text: 'At least 8 characters' },
        { key: 'hasLowercase', text: 'A lowercase letter (a-z)' },
        { key: 'hasUppercase', text: 'An uppercase letter (A-Z)' },
        { key: 'hasNumber', text: 'A number (0-9)' },
        { key: 'hasSpecialChar', text: 'A special character (!@#...)' },
    ];

    return (
        <div className="mt-2 p-3 bg-gray-800/50 border border-green-700/30 rounded-md">
            <p className="text-sm text-green-300 mb-2">A strong passkey must contain:</p>
            <ul className="space-y-1">
                {rules.map(rule => (
                    <li key={rule.key} className={`flex items-center text-xs transition-colors duration-300 ${criteria[rule.key] ? 'text-[#4AF626]' : 'text-red-500'}`}>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            {criteria[rule.key] ? (
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            ) : (
                                <path strokeLinecap="round" strokeLinejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            )}
                        </svg>
                        {rule.text}
                    </li>
                ))}
            </ul>
        </div>
    );
};


export const CryptoPanel: React.FC<CryptoPanelProps> = ({ mode }) => {
  const [files, setFiles] = useState<File[] | null>(null);
  const [passkey, setPasskey] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Array<{ url: string; filename: string }> | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [passwordValidation, setPasswordValidation] = useState({
    minLength: false,
    hasUppercase: false,
    hasLowercase: false,
    hasNumber: false,
    hasSpecialChar: false,
  });

  const isPasswordValid = useMemo(() => {
    return Object.values(passwordValidation).every(Boolean);
  }, [passwordValidation]);
  
  const isSubmitDisabled = isProcessing || !files || files.length === 0 || !passkey || (mode === CryptoMode.Encrypt && !isPasswordValid);

  const uiConfig = useMemo(() => {
    return mode === CryptoMode.Encrypt
      ? {
          title: 'Encrypt Files',
          actionText: 'Encrypt & Download',
          dropzoneText: 'Drop file(s) here or click to select',
        }
      : {
          title: 'Decrypt Files',
          actionText: 'Decrypt & Download',
          dropzoneText: 'Drop .cyph file(s) here or click to select',
        };
  }, [mode]);

  const handleSubmit = async () => {
    if (!files || files.length === 0 || !passkey) {
      setError('Please select at least one file and enter a passkey.');
      return;
    }

    setIsProcessing(true);
    setError(null);
    setResult(null);

    try {
      const results = await Promise.all(files.map(async (file) => {
        const fileBuffer = await file.arrayBuffer();
        let resultBuffer: ArrayBuffer;
        let resultFilename: string;

        if (mode === CryptoMode.Encrypt) {
          resultBuffer = await encrypt(fileBuffer, passkey);
          resultFilename = `${file.name}.cyph`;
        } else {
          resultBuffer = await decrypt(fileBuffer, passkey);
          resultFilename = file.name.endsWith('.cyph') ? file.name.slice(0, -5) : `decrypted_${file.name}`;
        }

        const blob = new Blob([resultBuffer]);
        const url = URL.createObjectURL(blob);
        return { url, filename: resultFilename };
      }));
      setResult(results);

    } catch (err: any) {
      setError(err.message || 'An unknown error occurred while processing files.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePasskeyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        if (!isSubmitDisabled) {
            handleSubmit();
        }
    }
  };

  const handlePasskeyChange = (value: string) => {
    setPasskey(value);
    if (mode === CryptoMode.Encrypt) {
        setPasswordValidation({
            minLength: value.length >= 8,
            hasUppercase: /[A-Z]/.test(value),
            hasLowercase: /[a-z]/.test(value),
            hasNumber: /[0-9]/.test(value),
            hasSpecialChar: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]+/.test(value),
        });
    }
  };

  const resetState = useCallback(() => {
    setFiles(null);
    setPasskey('');
    setIsProcessing(false);
    setError(null);
    setResult(null);
    setPasswordValidation({ minLength: false, hasUppercase: false, hasLowercase: false, hasNumber: false, hasSpecialChar: false });
    if (fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  }, []);
  
  const handleFileChange = useCallback((fileList: FileList | null) => {
    if (fileList && fileList.length > 0) {
      setError(null);
      setResult(null);
      setFiles(Array.from(fileList));
    }
  }, []);

  const onDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileChange(e.dataTransfer.files);
  }, [handleFileChange]);
  
  const handleKeyboardSelect = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInputRef.current?.click();
    }
  };

  return (
    <div className="w-full max-w-lg p-8 space-y-6 bg-gray-900/50 backdrop-blur-sm rounded-lg border border-[#4AF626]/30 shadow-[0_0_20px_rgba(74,246,38,0.2)]">
      <h2 className="text-3xl font-bold text-center text-[#4AF626]">{uiConfig.title}</h2>
      
      <div
        className={`relative flex flex-col items-center justify-center w-full min-h-[12rem] px-4 text-center border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-[#4AF626] ${isDragOver ? 'border-[#4AF626] bg-[#4AF626]/10' : 'border-green-700/50 hover:border-[#4AF626]'}`}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={handleKeyboardSelect}
        tabIndex={0}
        role="button"
        aria-label={uiConfig.dropzoneText}
      >
        <input data-testid="file-input" type="file" ref={fileInputRef} className="hidden" onChange={(e) => handleFileChange(e.target.files)} multiple />
        {files && files.length > 0 ? (
            <div className="w-full text-left p-2">
                <p className="font-bold text-lg text-green-300 mb-2">{files.length} file(s) selected:</p>
                <ul className="max-h-28 overflow-y-auto space-y-1 text-green-400 text-sm pr-2">
                    {files.map((f, i) => (
                        <li key={i} className="truncate" title={f.name}>{f.name}</li>
                    ))}
                </ul>
                <button onClick={(e) => { e.stopPropagation(); resetState(); }} className="mt-4 px-3 py-1 text-xs text-black bg-[#4AF626] rounded hover:bg-[#38C41A] transition-colors">Clear Selection</button>
            </div>
        ) : (
            <div className="text-green-500">
                <UploadIcon />
                <p className="mt-2">{uiConfig.dropzoneText}</p>
            </div>
        )}
      </div>

      <div>
        <label htmlFor="passkey" className="block text-sm font-medium text-green-300 mb-2">Passkey</label>
        <input
          id="passkey"
          type="password"
          value={passkey}
          onChange={(e) => handlePasskeyChange(e.target.value)}
          onKeyDown={handlePasskeyKeyDown}
          placeholder="Enter your secret passkey"
          className="w-full px-4 py-2 text-white bg-gray-800/60 border border-green-700/50 rounded-md focus:ring-2 focus:ring-[#4AF626] focus:border-[#4AF626] outline-none transition-all"
        />
        {mode === CryptoMode.Encrypt && passkey && (
             <PasswordStrengthIndicator criteria={passwordValidation} />
        )}
      </div>

      <button
        onClick={handleSubmit}
        disabled={isSubmitDisabled}
        className="w-full flex justify-center items-center px-4 py-3 font-bold text-black bg-[#4AF626] rounded-md hover:bg-[#38C41A] disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-300 shadow-[0_0_15px_rgba(74,246,38,0.4)] hover:shadow-[0_0_25px_rgba(74,246,38,0.6)] disabled:shadow-none"
      >
        {isProcessing ? <SpinnerIcon /> : uiConfig.actionText}
      </button>

      {error && <p className="text-center text-red-400 bg-red-900/50 p-3 rounded-md border border-red-500/50">{error}</p>}
      
      {result && result.length > 0 && (
        <div className="p-4 bg-green-900/50 rounded-md border border-green-500/50">
          <p className="text-green-300 mb-3 text-center">{mode === CryptoMode.Encrypt ? 'Encryption' : 'Decryption'} successful!</p>
          <ul className="space-y-2 max-h-40 overflow-y-auto">
            {result.map((res, index) => (
               <li key={index} className="flex items-center justify-between bg-gray-800/50 p-2 rounded">
                 <span className="truncate text-green-300 text-sm" title={res.filename}>{res.filename}</span>
                 <a
                    href={res.url}
                    download={res.filename}
                    className="inline-block flex-shrink-0 ml-4 px-3 py-1 text-xs font-bold text-gray-900 bg-green-400 rounded-md hover:bg-green-300 transition-colors"
                  >
                    Download
                  </a>
               </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
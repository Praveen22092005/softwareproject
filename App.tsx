
import React, { useState } from 'react';
import { CryptoPanel } from './components/CryptoPanel';
import { CryptoMode } from './types';

const LockIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 2a3 3 0 00-3 3v1H6a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2V8a2 2 0 00-2-2h-1V5a3 3 0 00-3-3zm-1 4V5a1 1 0 112 0v1H9z" clipRule="evenodd" />
    </svg>
);

const UnlockIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
        <path d="M10 2a3 3 0 00-3 3v1H5a2 2 0 00-2 2v8a2 2 0 002 2h10a2 2 0 002-2V8a2 2 0 00-2-2h-1V5a3 3 0 00-3-3zm-1 4V5a1 1 0 112 0v1H9z" />
        <path d="M9 2a3 3 0 00-3 3v1h1V5a2 2 0 114 0v1h1V5a3 3 0 00-3-3z"/>
    </svg>
);

const LogoIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-[#4AF626]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
);

function App() {
  const [mode, setMode] = useState<CryptoMode>(CryptoMode.Encrypt);

  const getTabClass = (tabMode: CryptoMode) => {
    const baseClass = "flex items-center justify-center font-tech w-1/2 py-3 text-lg transition-all duration-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-[#4AF626]";
    if (mode === tabMode) {
      return `${baseClass} bg-[#4AF626]/10 text-[#4AF626] border-b-2 border-[#4AF626]`;
    }
    return `${baseClass} text-gray-400 hover:bg-[#4AF626]/10 hover:text-[#4AF626]`;
  };

  const handleKeyDown = (e: React.KeyboardEvent, newMode: CryptoMode) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setMode(newMode);
    }
  };

  return (
    <div className="font-tech min-h-screen text-gray-200 flex flex-col items-center justify-start px-4 py-12 selection:bg-[#4AF626] selection:text-black">
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_rgba(74,246,38,0.08)_0,_rgba(74,246,38,0)_50%)]"></div>
      <main className="z-10 flex flex-col items-center w-full">
        <header className="flex items-center space-x-4 mb-8">
            <LogoIcon />
            <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#4AF626] to-green-500 tracking-wider">
                CypherVault
            </h1>
        </header>

        <div className="w-full max-w-lg mb-6">
            <div role="tablist" className="flex bg-gray-900/50 border border-[#4AF626]/30 rounded-t-lg overflow-hidden">
                <div
                    role="tab"
                    aria-selected={mode === CryptoMode.Encrypt}
                    tabIndex={0}
                    className={getTabClass(CryptoMode.Encrypt)}
                    onClick={() => setMode(CryptoMode.Encrypt)}
                    onKeyDown={(e) => handleKeyDown(e, CryptoMode.Encrypt)}>
                    <LockIcon /> Encrypt
                </div>
                <div
                    role="tab"
                    aria-selected={mode === CryptoMode.Decrypt}
                    tabIndex={0}
                    className={getTabClass(CryptoMode.Decrypt)}
                    onClick={() => setMode(CryptoMode.Decrypt)}
                    onKeyDown={(e) => handleKeyDown(e, CryptoMode.Decrypt)}>
                    <UnlockIcon /> Decrypt
                </div>
            </div>
        </div>
        
        <CryptoPanel key={mode} mode={mode} />

        <footer className="mt-12 text-center text-green-700 text-sm">
            <p>&copy; {new Date().getFullYear()} CypherVault. All files are processed locally in your browser.</p>
            <p>Your privacy is paramount. Nothing is ever uploaded.</p>
        </footer>
      </main>
    </div>
  );
}

export default App;
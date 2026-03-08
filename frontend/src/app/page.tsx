"use client";

import { useState, useEffect } from "react";
import { Wallet, WalletDropdown, WalletDropdownLink, WalletDropdownDisconnect } from '@coinbase/onchainkit/wallet';
import { ConnectWallet } from '@coinbase/onchainkit/wallet';
import { Address, Avatar, Name, Identity } from '@coinbase/onchainkit/identity';
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";
import { CloudRain, MapPin, ShieldCheck, ArrowRight, Sun, ExternalLink } from "lucide-react";
import { ARIDGUARD_ADDRESS, ARIDGUARD_ABI } from "../utils/constants";

export default function Home() {
  const { isConnected } = useAccount();
  const [purchased, setPurchased] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Wagmi Hooks for Smart Contract Interaction
  const { data: hash, isPending: isWritePending, writeContract } = useWriteContract();

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  });

  const handlePurchase = () => {
    writeContract({
      address: ARIDGUARD_ADDRESS,
      abi: ARIDGUARD_ABI,
      functionName: 'purchasePolicy',
      // Mock Coordinates for the demo: Lat 0.05, Long 36.0 (Kenya, Rift Valley approx)
      args: [5000, 360000],
      value: parseEther("0.0001"), // Pretending this is equivalent to the 50 USDC for the demo with Native ETH
    });
  };

  useEffect(() => {
    if (isConfirmed) {
      setPurchased(true);
    }
  }, [isConfirmed]);

  const loading = isWritePending || isConfirming;

  return (
    <main className="min-h-screen p-8 pb-24 md:p-16 lg:px-32 relative overflow-hidden">
      
      {/* Navigation */}
      <nav className="flex justify-between items-center mb-16">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-amber-700 rounded-full flex items-center justify-center">
             <Sun className="text-amber-100" size={24} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-amber-900 font-playfair">AridGuard</h1>
        </div>
        
        <div className="organic-card p-1">
          <Wallet>
            <ConnectWallet className="bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold px-6 py-2 rounded-full transition-all">
              <Avatar className="h-6 w-6" />
              <Name />
            </ConnectWallet>
            <WalletDropdown>
              <Identity className="px-4 pt-3 pb-2" hasCopyAddressOnClick>
                <Avatar />
                <Name />
                <Address />
              </Identity>
              <WalletDropdownLink icon="wallet" href="https://keys.coinbase.com">
                Wallet
              </WalletDropdownLink>
              <WalletDropdownDisconnect />
            </WalletDropdown>
          </Wallet>
        </div>
      </nav>

      <div className="grid lg:grid-cols-2 gap-16 items-center">
        
        {/* Left Column: Hero */}
        <div className="space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-100/50 rounded-full text-amber-800 border border-amber-200 font-medium text-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
            </span>
            Chainlink CRE + Base Sepolia
          </div>
          
          <h2 className="text-6xl md:text-7xl font-bold text-amber-950 font-playfair leading-[1.1]">
            Deterministic <br/><span className="text-amber-700 italic">Drought</span> Protection.
          </h2>
          
          <p className="text-lg text-amber-900/80 leading-relaxed max-w-xl">
            AridGuard uses on-chain parametric execution to bypass traditional claims. If rainfall drops below a critical threshold, you get paid automatically in seconds.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <div className="flex items-center gap-3 px-6 py-4 bg-white/60 backdrop-blur-sm rounded-2xl border border-amber-900/10">
              <CloudRain className="text-amber-700" size={24} />
              <div>
                <p className="text-sm font-semibold text-amber-900">Oracle Data</p>
                <p className="text-xs text-amber-900/60">Median Aggregation</p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-6 py-4 bg-white/60 backdrop-blur-sm rounded-2xl border border-amber-900/10">
              <ShieldCheck className="text-amber-700" size={24} />
              <div>
                <p className="text-sm font-semibold text-amber-900">Instant Payouts</p>
                <p className="text-xs text-amber-900/60">No manual claims</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Interaction Card */}
        <div className="relative">
          <div className="absolute inset-0 bg-amber-700/5 translate-x-4 translate-y-4 rounded-[2.5rem] -z-10"></div>
          <div className="organic-card p-8 md:p-10 space-y-8">
            <div className="flex items-center justify-between border-b border-amber-900/10 pb-6">
              <h3 className="text-2xl font-bold font-playfair text-amber-950">Active Region</h3>
              <div className="flex items-center gap-2 text-sm font-medium text-amber-700 bg-amber-50 px-3 py-1.5 rounded-full">
                 <MapPin size={16} /> Kenya, Rift Valley
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center text-sm">
                <span className="text-amber-900/70">Premium (Testnet)</span>
                <span className="font-semibold text-amber-950">0.0001 ETH</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-amber-900/70">Coverage Amount</span>
                <span className="font-semibold text-green-700">0.001 ETH</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-amber-900/70">Trigger Threshold</span>
                <span className="font-semibold text-amber-950">&lt; 10mm / month</span>
              </div>
            </div>

            {mounted ? (
              isConnected ? (
                purchased ? (
                   <div className="bg-green-50 text-green-800 p-6 rounded-2xl border border-green-200 flex flex-col items-center justify-center text-center gap-3">
                     <ShieldCheck size={32} className="text-green-600" />
                     <div>
                       <h4 className="font-bold">Policy Active</h4>
                       <p className="text-sm text-green-700/80 mt-1">CRE workflow is now monitoring rainfall for your coordinates.</p>
                       {hash && (
                         <a 
                           href={`https://sepolia.basescan.org/tx/${hash}`} 
                           target="_blank" 
                           rel="noreferrer"
                           className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-green-700 hover:text-green-900 underline"
                         >
                           View on BaseScan <ExternalLink size={12} />
                         </a>
                       )}
                     </div>
                   </div>
                ) : (
                  <div className="space-y-3">
                    <button 
                      onClick={handlePurchase}
                      disabled={loading}
                      className="w-full py-4 bg-amber-800 hover:bg-amber-900 text-amber-50 font-semibold rounded-2xl transition-all flex items-center justify-center gap-2 disabled:opacity-70 shadow-lg shadow-amber-900/20"
                    >
                      {isWritePending ? "Confirm in Wallet..." : isConfirming ? "Confirming on Base..." : "Purchase Policy"}
                      {!loading && <ArrowRight size={18} />}
                    </button>
                    {hash && !isConfirmed && (
                      <p className="text-center text-xs text-amber-900/60">
                        Transaction submitted. Waiting for confirmation...
                      </p>
                    )}
                  </div>
                )
              ) : (
                 <div className="p-6 bg-amber-50 border border-amber-100 rounded-2xl text-center">
                    <p className="text-amber-900/80 text-sm mb-4">Connect your Smart Wallet to secure your crop.</p>
                    <Wallet>
                      <ConnectWallet className="w-full bg-amber-800 text-amber-50 py-3 rounded-xl justify-center font-medium">
                         Connect Wallet
                      </ConnectWallet>
                    </Wallet>
                 </div>
              )
            ) : (
              <div className="p-6 bg-amber-50 border border-amber-100 rounded-2xl text-center animate-pulse">
                <div className="h-12 bg-amber-200/50 rounded-xl w-full"></div>
              </div>
            )}
          </div>
        </div>

      </div>
    </main>
  );
}

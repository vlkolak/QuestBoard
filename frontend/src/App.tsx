import { useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { arcTestnet } from "./wagmi";
import { shortAddr, formatDistanceToNow } from "./utils";

const ADDR = (import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`) || "0x0000000000000000000000000000000000000000";
const ABI = [
  { name: "createQuest", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "description", type: "string" }, { name: "steps", type: "string[]" }], outputs: [{ type: "uint256" }] },
  { name: "completeStep", type: "function", stateMutability: "nonpayable", inputs: [{ name: "questId", type: "uint256" }, { name: "step", type: "uint256" }], outputs: [] },
  { name: "getQuest", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "creator", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "steps", type: "string[]" }, { name: "completedCount", type: "uint256" }, { name: "active", type: "bool" }] },
  { name: "getAll", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "tuple[]", components: [{ name: "id", type: "uint256" }, { name: "creator", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "steps", type: "string[]" }, { name: "completedCount", type: "uint256" }, { name: "createdAt", type: "uint256" }, { name: "active", type: "bool" }] }] },
  { name: "progress", type: "function", stateMutability: "view", inputs: [{ name: "questId", type: "uint256" }, { name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "completed", type: "function", stateMutability: "view", inputs: [{ name: "questId", type: "uint256" }, { name: "user", type: "address" }], outputs: [{ type: "bool" }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const AC = "#d97706";

export default function App() {
  const { isConnected, address } = useAccount();
  const [tab, setTab] = useState<"browse" | "create">("browse");
  const [title, setTitle] = useState(""); const [desc, setDesc] = useState(""); const [stepInput, setStepInput] = useState(""); const [steps, setSteps] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<bigint | null>(null);
  const [done, setDone] = useState(false);

  const { data: quests, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getAll", args: [BigInt(20)], query: { refetchInterval: 10000 } });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "total" });
  const { data: myProgress } = useReadContract({ address: ADDR, abi: ABI, functionName: "progress", args: [selectedId ?? 0n, address!], query: { enabled: !!address && selectedId !== null } });
  const { data: myCompleted } = useReadContract({ address: ADDR, abi: ABI, functionName: "completed", args: [selectedId ?? 0n, address!], query: { enabled: !!address && selectedId !== null } });

  const { data: hash, isPending, writeContract, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });
  if (isSuccess && !done) { setDone(true); refetch(); setTitle(""); setDesc(""); setSteps([]); setTimeout(() => setDone(false), 3000); }
  const isLoading = isPending || isConfirming;

  const list = (quests as any[]) ?? [];

  function addStep() {
    const s = stepInput.trim();
    if (s && steps.length < 10) { setSteps(prev => [...prev, s]); setStepInput(""); }
  }

  return (
    <div className="min-h-screen bg-[#080b14]">
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/10 sticky top-0 z-50 bg-[#080b14]/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🗺️</span>
          <span className="font-bold text-white text-lg">Quest<span style={{ color: AC }}>Board</span></span>
          <span className="hidden sm:block text-xs text-slate-500 bg-slate-800/60 px-2 py-0.5 rounded-full border border-slate-700">Arc Testnet</span>
        </div>
        <ConnectButton showBalance={false} chainStatus="icon" accountStatus="avatar" />
      </header>
      <main className="relative z-10 max-w-xl mx-auto px-4 py-8">
        <div className="text-center mb-6">
          <div className="text-6xl mb-4">🗺️</div>
          <h1 className="text-4xl font-black text-white mb-3">Quest<span style={{ color: AC }}>Board</span></h1>
          <p className="text-slate-400 text-sm">Community quests with on-chain completion proof. Step by step, forever.</p>
          <div className="mt-3 inline-flex items-center gap-2 bg-slate-800/60 px-4 py-2 rounded-full border border-slate-700 text-slate-400 text-sm">{total?.toString() ?? "0"} quests on Arc</div>
        </div>

        <div className="flex bg-slate-900/60 rounded-xl p-1 mb-5 border border-white/8">
          {(["browse", "create"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${tab === t ? "text-white" : "text-slate-400 hover:text-white"}`} style={tab === t ? { background: AC } : {}}>
              {t === "browse" ? "🗺️ Browse Quests" : "✚ Create Quest"}
            </button>
          ))}
        </div>

        {tab === "create" && (
          !isConnected ? <div className="text-center py-8 text-slate-500">Connect wallet to create a quest</div> : (
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 mb-5">
              <h2 className="font-bold text-white mb-4">Create a Quest 🗺️</h2>
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Quest title *" className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none mb-2" />
              <textarea value={desc} onChange={e => setDesc(e.target.value)} placeholder="Quest description (optional)" rows={2} className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm outline-none resize-none mb-3" />
              <div className="mb-3">
                <label className="text-xs text-slate-400 block mb-1">Steps (1–10, completed in order)</label>
                <div className="flex gap-2">
                  <input value={stepInput} onChange={e => setStepInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addStep()} placeholder={`Step ${steps.length + 1}…`} className="flex-1 bg-slate-800/60 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm outline-none" />
                  <button onClick={addStep} disabled={steps.length >= 10} className="px-3 py-2 rounded-xl text-sm font-bold text-white disabled:opacity-50" style={{ background: AC }}>+</button>
                </div>
                {steps.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {steps.map((s, i) => (
                      <div key={i} className="flex items-center gap-2 bg-slate-800/40 rounded-lg px-3 py-1.5">
                        <span className="text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center shrink-0" style={{ background: `${AC}30`, color: AC }}>{i + 1}</span>
                        <span className="text-slate-300 text-xs flex-1">{s}</span>
                        <button onClick={() => setSteps(prev => prev.filter((_, idx) => idx !== i))} className="text-slate-500 hover:text-red-400 text-xs transition-all">✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {done ? <div className="py-3 text-center rounded-xl font-bold text-sm" style={{ background: `${AC}20`, color: AC }}>🗺️ Quest created!</div>
                : <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "createQuest", args: [title, desc, steps] })} disabled={isLoading || !title || steps.length === 0} className="w-full py-3 rounded-xl font-bold text-sm text-white disabled:opacity-50" style={{ background: AC }}>{isLoading ? (isPending ? "Confirm..." : "Creating...") : `🗺️ Create Quest (${steps.length} step${steps.length !== 1 ? "s" : ""})`}</button>}
              {error && <p className="mt-2 text-red-400 text-xs text-center">{error.message?.includes("User rejected") ? "Cancelled" : error.message?.slice(0, 80)}</p>}
            </div>
          )
        )}

        {tab === "browse" && (
          <div className="space-y-3">
            {list.map((q: any, i: number) => {
              const isSelected = selectedId === q.id;
              const prog = isSelected ? (Number(myProgress ?? 0)) : 0;
              const done_ = isSelected ? (myCompleted === true) : false;
              return (
                <div key={i} className={`bg-slate-900/60 border rounded-2xl p-4 cursor-pointer transition-all ${isSelected ? "border-amber-500/30" : "border-white/8 hover:border-white/15"}`} onClick={() => setSelectedId(isSelected ? null : q.id)}>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div>
                      <span className="text-xs px-2 py-0.5 rounded-full mr-2 font-semibold" style={{ background: `${AC}25`, color: AC }}>{(q.steps as string[]).length} steps</span>
                      <span className="text-white font-bold text-sm">{q.title}</span>
                    </div>
                    <div className="text-right shrink-0">
                      {done_ && <span className="text-xs" style={{ color: "#22c55e" }}>✅ Done</span>}
                      {!done_ && isSelected && <span className="text-xs text-slate-400">{prog}/{(q.steps as string[]).length}</span>}
                    </div>
                  </div>
                  {q.description && <p className="text-slate-400 text-xs mb-2">{q.description}</p>}
                  <p className="text-slate-600 text-xs">by {shortAddr(q.creator)} · {Number(q.completedCount)} completed · {formatDistanceToNow(Number(q.createdAt))}</p>

                  {isSelected && (
                    <div className="mt-3 space-y-2">
                      {(q.steps as string[]).map((step: string, si: number) => {
                        const stepDone = si < prog || done_;
                        const isCurrent = si === prog && !done_;
                        return (
                          <div key={si} className={`flex items-center gap-3 rounded-xl p-2.5 border transition-all ${stepDone ? "border-green-500/20 bg-green-500/5" : isCurrent ? "border-amber-500/30 bg-amber-500/5" : "border-white/5"}`}>
                            <span className={`text-sm font-bold w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs ${stepDone ? "bg-green-500 text-white" : isCurrent ? "text-white" : "text-slate-600 bg-slate-800"}`} style={isCurrent ? { background: AC } : {}}>
                              {stepDone ? "✓" : si + 1}
                            </span>
                            <span className={`text-sm flex-1 ${stepDone ? "line-through text-slate-500" : isCurrent ? "text-white" : "text-slate-400"}`}>{step}</span>
                            {isCurrent && isConnected && (
                              <button onClick={e => { e.stopPropagation(); writeContract({ address: ADDR, abi: ABI, functionName: "completeStep", args: [q.id, BigInt(si)] }); }} disabled={isLoading} className="text-xs px-3 py-1.5 rounded-lg font-bold text-white disabled:opacity-50 shrink-0" style={{ background: AC }}>{isLoading ? "..." : "✓ Done"}</button>
                            )}
                          </div>
                        );
                      })}
                      {done && <p className="text-xs text-center" style={{ color: AC }}>Step marked complete!</p>}
                      {error && <p className="text-red-400 text-xs text-center">{error.message?.includes("User rejected") ? "Cancelled" : error.message?.slice(0, 80)}</p>}
                    </div>
                  )}
                </div>
              );
            })}
            {list.length === 0 && <div className="text-center py-10 text-slate-500">No quests yet — create the first adventure!</div>}
          </div>
        )}
        <footer className="mt-10 text-center text-xs text-slate-600"><p>QuestBoard · <a href={`https://testnet.arcscan.app/address/${ADDR}`} target="_blank" rel="noreferrer" className="hover:text-slate-400">{ADDR.slice(0,6)}...{ADDR.slice(-4)}</a> · Chain {arcTestnet.id}</p></footer>
      </main>
    </div>
  );
}

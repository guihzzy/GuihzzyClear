
import { useState, useEffect } from "react"
import { 
  Sparkles, 
  Search, 
  Loader2, 
  Plus, 
  CheckCircle, 
  XCircle, 
  KeyRound, 
  ScanLine, 
  ShieldCheck, 
  Zap, 
  ArrowRight,
  ChevronRight,
  Fingerprint,
  Home
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { api } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import { FundoBloom } from "./fundo-bloom"
import type { Badge } from "@/types/discord"

interface ScannedToken {
  token: string
  fullToken?: string
  source: string
  username?: string
  id?: string
  avatar?: string
  avatarUrl?: string | null
  badges?: Badge[]
  valid: boolean
  selected: boolean
}

interface OnboardingProps {
  onComplete: () => void
}

export function Onboarding({ onComplete }: OnboardingProps) {
  const [etapa, setEtapa] = useState<"inicio" | "scanning" | "resultados" | "manual">("inicio")
  const [tokensEncontradas, setTokensEncontradas] = useState<ScannedToken[]>([])
  const [salvando, setSalvando] = useState(false)
  const [manualLabel, setManualLabel] = useState("")
  const [manualToken, setManualToken] = useState("")
  const [manualAdding, setManualAdding] = useState(false)

  const handleScan = async () => {
    setEtapa("scanning")
    try {
      const res = await api.scanTokens()
      const rawResponse = res as any
      const data = (rawResponse.data || []) as Array<ScannedToken>
      const internalTokens = (rawResponse._internal || []) as Array<{ token: string; source: string }>
      
      const tokens = data.map((t, i) => ({
        ...t,
        fullToken: internalTokens[i]?.token || t.token,
        selected: true,
      }))
      setTokensEncontradas(tokens)
      setEtapa("resultados")
    } catch {
      setTokensEncontradas([])
      setEtapa("resultados")
    }
  }

  const toggleToken = (index: number) => {
    setTokensEncontradas((prev) =>
      prev.map((t, i) => (i === index ? { ...t, selected: !t.selected } : t))
    )
  }

  const handleAddSelected = async () => {
    const selected = tokensEncontradas.filter((t) => t.selected)
    if (selected.length === 0) return

    setSalvando(true)
    try {
      await api.addScannedTokens(
        selected.map((t) => ({
          token: t.fullToken || t.token,
          username: t.username,
        }))
      )
      onComplete()
    } catch {
    } finally {
      setSalvando(false)
    }
  }

  const handleManualAdd = async () => {
    if (!manualLabel.trim() || !manualToken.trim()) return
    setManualAdding(true)
    try {
      await api.addToken(manualLabel.trim(), manualToken.trim())
      setManualLabel("")
      setManualToken("")
      onComplete()
    } catch {} finally {
      setManualAdding(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
      <FundoBloom />

      <div className="absolute top-0 left-0 right-0 z-50 flex h-12 items-center justify-end px-4" style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}>
        {typeof window !== 'undefined' && (window as any).electronAPI && (
          <div className="flex items-center gap-1" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
            <button onClick={() => (window as any).electronAPI.window.minimize()} className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14"/></svg>
            </button>
            <button onClick={() => (window as any).electronAPI.window.close()} className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/80 hover:text-white">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
        )}
      </div>

      <div className="relative z-10 w-full max-w-[420px] px-6 py-12 animate-in fade-in duration-700">
        <div className="mb-10 flex flex-col items-center text-center">
          <div className="relative mb-6">
            <div className="absolute -inset-4 bg-primary/20 blur-2xl rounded-full animate-pulse" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-primary shadow-2xl shadow-primary/20 rotate-3 transition-transform hover:rotate-0 duration-500 group cursor-default">
              <Zap size={40} className="text-primary-foreground fill-primary-foreground/20 group-hover:scale-110 transition-transform duration-500" />
            </div>
          </div>
          
          <h1 className="text-3xl font-black tracking-tight text-foreground mb-1">
            GuihzzyClear
          </h1>
          <p className="text-[11px] font-black text-muted-foreground/40 uppercase tracking-[0.2em]">
            A Próxima Geração de Automação
          </p>
        </div>

        {etapa === "inicio" && (
          <div className="space-y-4">
            <div className="p-8 rounded-[2rem] border border-border/20 bg-card/40 backdrop-blur-xl flex flex-col gap-6">
              <div>
                <h3 className="text-[11px] font-black text-foreground uppercase tracking-widest mb-2 flex items-center gap-2">
                   Primeiros Passos
                </h3>
                <p className="text-[13px] text-muted-foreground/60 leading-relaxed">
                  Para começar, precisamos de uma conta do Discord conectada. Como deseja prosseguir?
                </p>
              </div>

              <div className="space-y-3">
                <button
                  onClick={handleScan}
                  className="flex items-center justify-between w-full p-4 rounded-2xl bg-primary text-primary-foreground hover:opacity-90 transition-all group shadow-xl shadow-primary/10"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-primary-foreground/10">
                      <ScanLine size={20} />
                    </div>
                    <div className="text-left">
                      <p className="text-[13px] font-black uppercase tracking-wider">Busca Automática</p>
                      <p className="text-[10px] font-bold opacity-50">Recomendado</p>
                    </div>
                  </div>
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </button>

                <button
                  onClick={() => setEtapa("manual")}
                  className="flex items-center justify-between w-full p-4 rounded-2xl bg-secondary/30 border border-border/30 text-foreground hover:bg-secondary/50 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-card/50 text-muted-foreground">
                      <Fingerprint size={20} />
                    </div>
                    <div className="text-left">
                      <p className="text-[13px] font-black uppercase tracking-wider">Entrada Manual</p>
                      <p className="text-[10px] font-bold text-muted-foreground/40 uppercase">Usar Token</p>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-muted-foreground group-hover:text-foreground" />
                </button>
              </div>
            </div>
            
            <p className="text-center text-[10px] font-bold text-muted-foreground/30 px-6 uppercase tracking-widest leading-relaxed">
              O GuihzzyClear nunca compartilha seus tokens com terceiros. Segurança em primeiro lugar.
            </p>
          </div>
        )}

        {etapa === "scanning" && (
          <div className="p-12 rounded-[2.5rem] border border-border/20 bg-card/40 backdrop-blur-xl flex flex-col items-center text-center gap-6">
            <div className="relative">
              <Loader2 size={48} className="animate-spin text-primary opacity-20" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Search size={20} className="text-primary" />
              </div>
            </div>
            <div>
              <h3 className="text-[11px] font-black text-foreground uppercase tracking-widest mb-2">Escaneando...</h3>
              <p className="text-[13px] text-muted-foreground/60 font-medium px-4">
                Procurando tokens ativos no seu computador.
              </p>
            </div>
          </div>
        )}

        {etapa === "resultados" && (
          <div className="p-6 rounded-[2rem] border border-border/20 bg-card/40 backdrop-blur-xl flex flex-col gap-6">
            <div className="flex items-center justify-between px-2">
              <div>
                <h3 className="text-[11px] font-black text-foreground uppercase tracking-widest">Resultados</h3>
                <p className="text-[10px] text-muted-foreground/40 font-black uppercase tracking-wider">
                  {tokensEncontradas.length} conta(s) detectada(s)
                </p>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setEtapa("inicio")} 
                className="h-7 px-2 rounded-lg text-[9px] font-black uppercase tracking-widest text-muted-foreground/30 hover:text-primary"
              >
                Limpar
              </Button>
            </div>

            <div className="space-y-2 max-h-[280px] overflow-y-auto pr-2 sidebar-nav-scroll">
              {tokensEncontradas.length > 0 ? (
                tokensEncontradas.map((token, i) => (
                  <div
                    key={i}
                    onClick={() => toggleToken(i)}
                    className={cn(
                      "group flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer",
                      token.selected 
                        ? "bg-primary/5 border-primary/20 ring-1 ring-primary/10" 
                        : "bg-secondary/20 border-border/20 opacity-40 hover:opacity-100"
                    )}
                  >
                    <div className={cn(
                      "h-10 w-10 shrink-0 rounded-xl overflow-hidden border transition-transform",
                      token.selected ? "border-primary/50" : "border-border/50"
                    )}>
                      {token.avatar ? (
                        <img
                          src={token.avatarUrl || `https://cdn.discordapp.com/avatars/${token.id}/${token.avatar}.png?size=40`}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full bg-secondary flex items-center justify-center">
                          <span className="text-xs font-black text-muted-foreground">
                            {(token.username || "?")[0].toUpperCase()}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-[13px] font-black text-foreground truncate uppercase tracking-tight">
                          {token.username || "Desconhecido"}
                        </p>
                        {token.badges && token.badges.length > 0 && (
                          <div className="flex items-center gap-0.5">
                            {token.badges.map((badge) => (
                              <img key={badge.name} src={badge.url} alt="" className="h-3 w-3 opacity-60" />
                            ))}
                          </div>
                        )}
                      </div>
                      <p className="text-[9px] font-black text-muted-foreground/30 uppercase tracking-widest truncate">
                        {token.source}
                      </p>
                    </div>

                    <div className={cn(
                      "h-5 w-5 rounded-lg flex items-center justify-center transition-colors border",
                      token.selected ? "bg-primary border-primary" : "bg-secondary/50 border-border/30"
                    )}>
                      {token.selected && <CheckCircle size={12} className="text-primary-foreground" />}
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 flex flex-col items-center text-center opacity-20">
                  <XCircle size={32} />
                  <p className="text-[10px] font-black uppercase tracking-widest mt-4">Vazio</p>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setEtapa("manual")}
                className="flex-1 h-12 rounded-2xl border-border/30 bg-card/40 hover:bg-primary/10 text-[11px] font-black uppercase tracking-widest"
              >
                Manual
              </Button>
              <Button
                onClick={handleAddSelected}
                disabled={salvando || !tokensEncontradas.some((t) => t.selected)}
                className="flex-[1.5] h-12 rounded-2xl bg-primary text-primary-foreground hover:opacity-90 font-black uppercase tracking-widest text-[11px]"
              >
                {salvando ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <>Adicionar ({tokensEncontradas.filter((t) => t.selected).length})</>
                )}
              </Button>
            </div>
          </div>
        )}

        {etapa === "manual" && (
          <div className="p-8 rounded-[2rem] border border-border/20 bg-card/40 backdrop-blur-xl flex flex-col gap-8">
            <div>
              <h3 className="text-[11px] font-black text-foreground uppercase tracking-widest mb-1 flex items-center gap-2">
                <Fingerprint size={14} className="text-primary" /> Entrada Manual
              </h3>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Insira o token para autenticar.</p>
            </div>

            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 ml-1">
                  Identificador
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/20 group-focus-within:text-primary transition-colors">
                    <Plus size={16} />
                  </div>
                  <Input
                    placeholder="Ex: Principal"
                    value={manualLabel}
                    onChange={(e) => setManualLabel(e.target.value)}
                    className="h-12 pl-12 border-border/30 bg-secondary/30 rounded-xl focus:ring-primary/10 text-[13px] font-bold"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 ml-1">
                  Token
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/20 group-focus-within:text-primary transition-colors">
                    <KeyRound size={16} />
                  </div>
                  <Input
                    placeholder="Cole o token aqui..."
                    value={manualToken}
                    onChange={(e) => setManualToken(e.target.value)}
                    className="h-12 pl-12 border-border/30 bg-secondary/30 rounded-xl focus:ring-primary/10 font-mono text-[13px]"
                    type="password"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-2">
                <Button
                  onClick={handleManualAdd}
                  disabled={manualAdding || !manualLabel.trim() || !manualToken.trim()}
                  className="h-14 rounded-2xl bg-primary text-primary-foreground hover:opacity-90 font-black uppercase tracking-widest text-[12px]"
                >
                  {manualAdding ? (
                    <Loader2 size={20} className="animate-spin" />
                  ) : (
                    "Autenticar"
                  )}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setEtapa("inicio")}
                  className="h-10 rounded-xl text-muted-foreground/30 hover:text-foreground text-[10px] font-black uppercase tracking-widest"
                >
                  Voltar
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

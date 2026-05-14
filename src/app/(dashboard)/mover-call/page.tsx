
import { useState, useEffect } from "react"
import {
  MoveRight,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  X,
  RotateCcw,
  Settings2,
  Users,
  Zap,
  Info,
  Hash,
  Activity,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ChannelPicker } from "@/components/channel-picker"
import { useTokens } from "@/hooks/use-tokens"
import { api } from "@/lib/api-client"

type Phase = "idle" | "completed" | "error"

export default function PaginaMoverCall() {
  const { activeToken } = useTokens()
  const [sourceChannelId, setSourceChannelId] = useState("")
  const [targetChannelId, setTargetChannelId] = useState("")
  const [starting, setStarting] = useState(false)
  const [phase, setPhase] = useState<Phase>("idle")
  const [error, setError] = useState("")
  const [resultado, setResultado] = useState<{ movidos: number; total: number } | null>(null)

  const handleStart = async () => {
    if (!activeToken || !sourceChannelId.trim() || !targetChannelId.trim()) return
    setStarting(true)
    setError("")
    try {
      const res = await api.runTool("call-utils", {
        tokenId: activeToken.id,
        action: "move-members",
        sourceChannelId: sourceChannelId.trim(),
        targetChannelId: targetChannelId.trim(),
      })
      const data = res.data as { movidos: number; total: number }
      setResultado(data)
      setPhase("completed")
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao mover membros")
      setPhase("error")
    } finally {
      setStarting(false)
    }
  }

  const handleReset = () => { setPhase("idle"); setError(""); setResultado(null) }

  if (phase === "idle") {
    return (
      <div className="space-y-6">
        <div className="home-fade-in home-stagger-1 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 border border-blue-500/20">
              <MoveRight size={24} className="text-blue-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Mover Call</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Mova todos os membros de um canal de voz para outro.</p>
            </div>
          </div>
        </div>

        {!activeToken && (
          <div className="home-fade-in home-stagger-2 flex items-center gap-4 rounded-2xl border border-yellow-500/20 bg-yellow-500/5 px-6 py-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-500/10">
              <AlertTriangle size={20} className="text-yellow-500" />
            </div>
            <div>
              <p className="text-sm font-bold text-yellow-400">Token Pendente</p>
              <p className="text-[12px] text-yellow-400/60 font-medium">Conecte uma conta antes de mover membros.</p>
            </div>
          </div>
        )}

        <div className="home-fade-in home-stagger-2 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-8">
              <div className="mb-8 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                  <Settings2 size={18} className="text-primary" />
                </div>
                <div>
                  <h2 className="text-[15px] font-bold text-foreground">Configuração da Migração</h2>
                  <p className="text-[11px] text-muted-foreground/40 font-medium">Selecione os canais de origem e destino.</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-2.5">
                  <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                    Canal de Origem
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                      <Hash size={18} />
                    </div>
                    <Input
                      placeholder="ID do canal de origem..."
                      value={sourceChannelId}
                      onChange={(e) => setSourceChannelId(e.target.value)}
                      className="h-12 pl-12 pr-12 border-border/30 bg-secondary/30 rounded-xl focus:ring-primary/20 font-mono text-[13px]"
                      disabled={!activeToken}
                    />
                    <div className="absolute inset-y-0 right-2 flex items-center">
                      <ChannelPicker onSelect={setSourceChannelId} disabled={!activeToken} type="voice" embedded />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex-1 h-px bg-border/30" />
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                    <MoveRight size={18} />
                  </div>
                  <div className="flex-1 h-px bg-border/30" />
                </div>

                <div className="space-y-2.5">
                  <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                    Canal de Destino
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                      <Hash size={18} />
                    </div>
                    <Input
                      placeholder="ID do canal de destino..."
                      value={targetChannelId}
                      onChange={(e) => setTargetChannelId(e.target.value)}
                      className="h-12 pl-12 pr-12 border-border/30 bg-secondary/30 rounded-xl focus:ring-primary/20 font-mono text-[13px]"
                      disabled={!activeToken}
                    />
                    <div className="absolute inset-y-0 right-2 flex items-center">
                      <ChannelPicker onSelect={setTargetChannelId} disabled={!activeToken} type="voice" embedded />
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/5 p-4 animate-in zoom-in-95">
                    <X size={18} className="shrink-0 text-red-400" />
                    <span className="text-[13px] font-medium text-red-400/80">{error}</span>
                  </div>
                )}

                <Button
                  onClick={handleStart}
                  disabled={starting || !activeToken || !sourceChannelId.trim() || !targetChannelId.trim()}
                  className="h-16 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-[16px] rounded-2xl shadow-xl shadow-blue-900/20 transition-all"
                >
                  {starting ? (
                    <Loader2 size={24} className="mr-3 animate-spin" />
                  ) : (
                    <MoveRight size={24} className="mr-3" />
                  )}
                  {starting ? "Movendo Membros..." : "Mover Todos os Membros"}
                </Button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                <Info size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Como funciona</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                Todos os membros atualmente presentes no canal de origem serão movidos instantaneamente para o canal de destino.
              </p>
            </div>

            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 mb-4">
                <Zap size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Execução Imediata</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                A operação é executada diretamente via API do Discord, garantindo velocidade máxima.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (phase === "completed") {
    return (
      <div className="home-fade-in space-y-6">
        <div className="rounded-3xl border border-emerald-500/20 bg-emerald-500/5 p-12 text-center">
          <div className="relative mx-auto w-fit mb-6">
            <div className="absolute -inset-4 rounded-full bg-emerald-500/20 blur-2xl animate-pulse" />
            <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-emerald-500 text-white shadow-2xl shadow-emerald-500/40 rotate-12">
              <CheckCircle2 size={48} />
            </div>
          </div>

          <h2 className="text-3xl font-black tracking-tight text-foreground">Membros Movidos!</h2>
          <p className="mt-2 text-[15px] text-muted-foreground/60 font-medium max-w-md mx-auto">
            A migração foi concluída com sucesso.
          </p>

          <div className="mt-12 grid grid-cols-2 gap-4 max-w-md mx-auto">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Movidos</p>
              <p className="text-xl font-black text-emerald-400">{resultado?.movidos ?? "?"}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Total no Canal</p>
              <p className="text-xl font-black text-foreground">{resultado?.total ?? "?"}</p>
            </div>
          </div>

          <div className="mt-12 flex items-center justify-center gap-4">
            <Button onClick={handleReset} className="h-12 px-8 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20">
              <RotateCcw size={18} className="mr-2" /> Nova Migração
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="home-fade-in space-y-6">
      <div className="rounded-[2.5rem] border border-red-500/20 bg-red-500/5 p-12 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-red-500/10 text-red-400 mx-auto mb-6">
          <AlertTriangle size={44} />
        </div>
        <h2 className="text-2xl font-black tracking-tight text-foreground mb-2">Erro na Migração</h2>
        <div className="max-w-md mx-auto p-4 rounded-xl bg-red-500/10 border border-red-500/20">
          <p className="text-[13px] text-red-400 font-bold leading-relaxed">{error}</p>
        </div>
        <Button onClick={handleReset} className="mt-8 h-12 px-10 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20">
          Tentar Novamente
        </Button>
      </div>
    </div>
  )
}

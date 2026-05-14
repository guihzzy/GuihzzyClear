
import { useState } from "react"
import {
  PhoneOff,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  X,
  RotateCcw,
  Settings2,
  Zap,
  Info,
  Hash,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ChannelPicker } from "@/components/channel-picker"
import { useTokens } from "@/hooks/use-tokens"
import { api } from "@/lib/api-client"

type Phase = "idle" | "completed" | "error"

export default function PaginaDesconectarCall() {
  const { activeToken } = useTokens()
  const [channelId, setChannelId] = useState("")
  const [starting, setStarting] = useState(false)
  const [phase, setPhase] = useState<Phase>("idle")
  const [error, setError] = useState("")
  const [resultado, setResultado] = useState<{ desconectados: number; total: number } | null>(null)

  const handleStart = async () => {
    if (!activeToken || !channelId.trim()) return
    setStarting(true)
    setError("")
    try {
      const res = await api.runTool("call-utils", {
        tokenId: activeToken.id,
        action: "disconnect-all",
        channelId: channelId.trim(),
      })
      const data = res.data as { desconectados: number; total: number }
      setResultado(data)
      setPhase("completed")
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao desconectar")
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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/10 border border-red-500/20">
              <PhoneOff size={24} className="text-red-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Desconectar Call</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Desconecte todos os membros de um canal de voz instantaneamente.</p>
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
              <p className="text-[12px] text-yellow-400/60 font-medium">Conecte uma conta antes de desconectar membros.</p>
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
                  <h2 className="text-[15px] font-bold text-foreground">Configuração</h2>
                  <p className="text-[11px] text-muted-foreground/40 font-medium">Selecione o canal alvo para desconexão em massa.</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-2.5">
                  <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                    ID do Canal de Voz
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                      <Hash size={18} />
                    </div>
                    <Input
                      placeholder="ID do canal de voz..."
                      value={channelId}
                      onChange={(e) => setChannelId(e.target.value)}
                      className="h-12 pl-12 pr-12 border-border/30 bg-secondary/30 rounded-xl focus:ring-primary/20 font-mono text-[13px]"
                      disabled={!activeToken}
                    />
                    <div className="absolute inset-y-0 right-2 flex items-center">
                      <ChannelPicker onSelect={setChannelId} disabled={!activeToken} type="voice" embedded />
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
                  disabled={starting || !activeToken || !channelId.trim()}
                  className="h-16 w-full bg-red-600 hover:bg-red-700 text-white font-bold text-[16px] rounded-2xl shadow-xl shadow-red-900/20 transition-all"
                >
                  {starting ? (
                    <Loader2 size={24} className="mr-3 animate-spin" />
                  ) : (
                    <PhoneOff size={24} className="mr-3" />
                  )}
                  {starting ? "Desconectando..." : "Desconectar Todos os Membros"}
                </Button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-400 mb-4">
                <Info size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Ação Irreversível</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                Todos os membros ativos no canal selecionado serão desconectados imediatamente.
              </p>
            </div>

            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 mb-4">
                <Zap size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Execução Imediata</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                A operação é processada via API do Discord, garantindo velocidade e eficiência máximas.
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

          <h2 className="text-3xl font-black tracking-tight text-foreground">Membros Desconectados!</h2>
          <p className="mt-2 text-[15px] text-muted-foreground/60 font-medium max-w-md mx-auto">
            A operação de desconexão em massa foi concluída com sucesso.
          </p>

          <div className="mt-12 grid grid-cols-2 gap-4 max-w-md mx-auto">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Desconectados</p>
              <p className="text-xl font-black text-emerald-400">{resultado?.desconectados ?? "?"}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Total no Canal</p>
              <p className="text-xl font-black text-foreground">{resultado?.total ?? "?"}</p>
            </div>
          </div>

          <div className="mt-12 flex items-center justify-center gap-4">
            <Button onClick={handleReset} className="h-12 px-8 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20">
              <RotateCcw size={18} className="mr-2" /> Voltar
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
        <h2 className="text-2xl font-black tracking-tight text-foreground mb-2">Erro na Desconexão</h2>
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



import { useState, useEffect } from "react"
import {
  VolumeX,
  Volume2,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  X,
  RotateCcw,
  Settings2,
  Activity,
  Zap,
  Info,
  Hash,
  Ban,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ChannelPicker } from "@/components/channel-picker"
import { useTokens } from "@/hooks/use-tokens"
import { api } from "@/lib/api-client"
import { useWSEvent } from "@/hooks/use-websocket"
import { ws } from "@/lib/ws-client"
import { cn } from "@/lib/utils"
import type { WSToolProgress, WSToolCompleted, WSToolError } from "@/types/websocket"

type Phase = "idle" | "running" | "completed" | "error"

export default function PaginaEnsurdecerCall() {
  const { activeToken } = useTokens()
  const [channelId, setChannelId] = useState("")
  const [ensurdecer, setEnsurdecer] = useState(true)
  const [starting, setStarting] = useState(false)

  const [taskId, setTaskId] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>("idle")
  const [progress, setProgress] = useState(0)
  const [total, setTotal] = useState(0)
  const [error, setError] = useState("")
  const [statusMessage, setStatusMessage] = useState("")
  const [resultado, setResultado] = useState<{ afetados: number; action: string } | null>(null)

  useEffect(() => {
    api.getRunningTasks().then(res => {
      const tasks = (res.data || []) as any[]
      const running = tasks.find((t: any) => t.tool === 'call-utils' && (t.config?.action === 'deafen-all' || t.config?.action === 'undeafen-all'))
      if (running) {
        setTaskId(running.id)
        setProgress(running.progress ?? 0)
        setTotal(running.total ?? 0)
        setEnsurdecer(running.config?.action === 'deafen-all')
        setChannelId(running.config?.channelId || '')
        if (running.lastMessage) setStatusMessage(running.lastMessage)
        setPhase('running')
      }
    }).catch(() => {})
  }, [])

  useWSEvent<WSToolProgress>("tool:progress", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setProgress(data.progress)
    setTotal(data.total)
    if (data.message) setStatusMessage(data.message)
    setPhase("running")
  })

  useWSEvent<WSToolCompleted>("tool:completed", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setResultado(data.results as any)
    setPhase("completed")
  })

  useWSEvent<WSToolError>("tool:error", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setPhase("error")
    setError(data.error || "Erro desconhecido")
  })

  const handleStart = async () => {
    if (!activeToken || !channelId.trim()) return
    setStarting(true)
    setError("")
    try {
      const res = await api.runTool("call-utils", {
        tokenId: activeToken.id,
        action: ensurdecer ? "deafen-all" : "undeafen-all",
        channelId: channelId.trim(),
      })
      const data = res.data as { taskId: string }
      setTaskId(data.taskId)
      setPhase("running")
      setProgress(0)
      setTotal(0)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro")
      setPhase("error")
    } finally {
      setStarting(false)
    }
  }

  const handleCancel = () => { if (taskId) ws.cancelTask(taskId) }
  const handleReset = () => {
    setTaskId(null)
    setPhase("idle")
    setProgress(0)
    setTotal(0)
    setError("")
    setStatusMessage("")
    setResultado(null)
  }

  if (phase === "idle") {
    return (
      <div className="space-y-6">
        <div className="home-fade-in home-stagger-1 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/10 border border-orange-500/20">
              <VolumeX size={24} className="text-orange-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Ensurdecer / Desensurdecer</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Gerencie a audição de todos os membros da call simultaneamente.</p>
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
              <p className="text-[12px] text-yellow-400/60 font-medium">Conecte uma conta antes de gerenciar a call.</p>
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
                  <h2 className="text-[15px] font-bold text-foreground">Configuração da Ação</h2>
                  <p className="text-[11px] text-muted-foreground/40 font-medium">Selecione o canal e a operação desejada.</p>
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
                      placeholder="ID do canal..."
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

                <div className="space-y-2.5">
                  <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                    Operação
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setEnsurdecer(true)}
                      disabled={!activeToken}
                      className={cn(
                        "flex flex-col items-center gap-3 p-6 rounded-2xl border transition-all hover:scale-[1.02] active:scale-[0.98]",
                        ensurdecer ? "border-orange-500/20 bg-orange-500/5 text-orange-400 shadow-lg shadow-orange-900/10" : "border-border/30 bg-secondary/10 text-muted-foreground/40"
                      )}
                    >
                      <div className={cn("h-12 w-12 rounded-xl flex items-center justify-center", ensurdecer ? "bg-orange-500/10" : "bg-card/40")}>
                        <VolumeX size={24} />
                      </div>
                      <span className="text-[12px] font-black uppercase tracking-widest">Ensurdecer Todos</span>
                    </button>

                    <button
                      onClick={() => setEnsurdecer(false)}
                      disabled={!activeToken}
                      className={cn(
                        "flex flex-col items-center gap-3 p-6 rounded-2xl border transition-all hover:scale-[1.02] active:scale-[0.98]",
                        !ensurdecer ? "border-green-500/20 bg-green-500/5 text-green-400 shadow-lg shadow-green-900/10" : "border-border/30 bg-secondary/10 text-muted-foreground/40"
                      )}
                    >
                      <div className={cn("h-12 w-12 rounded-xl flex items-center justify-center", !ensurdecer ? "bg-green-500/10" : "bg-card/40")}>
                        <Volume2 size={24} />
                      </div>
                      <span className="text-[12px] font-black uppercase tracking-widest">Desensurdecer</span>
                    </button>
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
                  className={cn(
                    "h-16 w-full text-white font-bold text-[16px] rounded-2xl shadow-xl transition-all",
                    ensurdecer ? "bg-orange-600 hover:bg-orange-700 shadow-orange-900/20 hover:shadow-orange-900/40" : "bg-green-600 hover:bg-green-700 shadow-green-900/20 hover:shadow-green-900/40"
                  )}
                >
                  {starting ? (
                    <Loader2 size={24} className="mr-3 animate-spin" />
                  ) : (
                    ensurdecer ? <VolumeX size={24} className="mr-3" /> : <Volume2 size={24} className="mr-3" />
                  )}
                  {starting ? "Iniciando..." : ensurdecer ? "Ensurdecer Membros da Call" : "Desensurdecer Membros da Call"}
                </Button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                <Info size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Dica de Uso</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                Esta ação afeta todos os membros presentes no canal selecionado no momento da execução.
              </p>
            </div>

            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 mb-4">
                <Zap size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Velocidade Máxima</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                O bot processa as permissões via WebSocket para garantir uma execução quase instantânea.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (phase === "running") {
    return (
      <div className="space-y-6">
        <div className="home-fade-in flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={cn("flex h-12 w-12 items-center justify-center rounded-2xl border", ensurdecer ? "border-orange-500/20 bg-orange-500/10 text-orange-400" : "border-green-500/20 bg-green-500/10 text-green-400")}>
              <Activity size={24} className="animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">{ensurdecer ? "Ensurdecendo Call" : "Desensurdecendo Call"}</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Processando membros do canal de voz...</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-12 rounded-3xl border border-border/30 bg-card/40 p-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-2xl font-black tracking-tight text-foreground">Ação Coletiva</h2>
                <div className="mt-4 flex flex-wrap justify-center md:justify-start gap-2">
                  <div className={cn("px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border", ensurdecer ? "border-orange-500/20 bg-orange-500/10 text-orange-400" : "border-green-500/20 bg-green-500/10 text-green-400")}>
                    {ensurdecer ? "ENSURDECER TUDO" : "DESENSURDECER TUDO"}
                  </div>
                  <div className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-border/20 bg-secondary/30 text-muted-foreground">
                    CANAL: {channelId}
                  </div>
                </div>
              </div>

              <div className="text-center md:text-right flex flex-col items-center md:items-end">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-1">Progresso</p>
                <div className="text-3xl font-black tabular-nums text-foreground">
                  {progress} <span className="text-lg text-muted-foreground/20">/ {total || "?"}</span>
                </div>
              </div>
            </div>

            <div className="mt-10 space-y-3">
              <div className="h-4 rounded-full bg-secondary/40 overflow-hidden border border-border/20 p-0.5">
                <div
                  className={cn("h-full rounded-full transition-all duration-700 ease-out", ensurdecer ? "bg-orange-500 shadow-[0_0_12px_rgba(249,115,22,0.4)]" : "bg-green-500 shadow-[0_0_12px_rgba(34,197,94,0.4)]")}
                  style={{ width: `${total > 0 ? (progress / total) * 100 : 0}%` }}
                />
              </div>
              <p className="text-[12px] font-bold text-foreground/80 truncate text-center">{statusMessage || "Iniciando operação..."}</p>
            </div>
          </div>

          <div className="lg:col-span-12">
            <Button
              onClick={handleCancel}
              variant="outline"
              className="h-14 w-full border-red-500/20 bg-red-500/5 text-red-400 font-bold hover:bg-red-500/10 transition-all rounded-2xl"
            >
              <Ban size={20} className="mr-3" /> Cancelar Operação
            </Button>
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
          
          <h2 className="text-3xl font-black tracking-tight text-foreground">Concluído!</h2>
          <p className="mt-2 text-[15px] text-muted-foreground/60 font-medium max-w-md mx-auto">
            A operação de {ensurdecer ? "ensurdecimento" : "desensurdecimento"} foi finalizada com sucesso.
          </p>

          <div className="mt-12 grid grid-cols-2 gap-4 max-w-md mx-auto">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Membros Afetados</p>
              <p className="text-xl font-black text-emerald-400">{resultado?.afetados || progress}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Canal</p>
              <p className="text-xl font-black text-foreground truncate max-w-full">{channelId}</p>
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
        <h2 className="text-2xl font-black tracking-tight text-foreground mb-2">Erro na Operação</h2>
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

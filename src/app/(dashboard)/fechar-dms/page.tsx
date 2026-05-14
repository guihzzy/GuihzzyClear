
import { useState, useEffect, useRef } from "react"
import {
  PhoneOff,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  X,
  RotateCcw,
  Activity,
  BarChart3,
  TrendingUp,
  Settings2,
  ShieldAlert,
  Clock,
  Trash2,
  Ban,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTokens } from "@/hooks/use-tokens"
import { api } from "@/lib/api-client"
import { useWSEvent } from "@/hooks/use-websocket"
import { ws } from "@/lib/ws-client"
import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"
import type { WSToolProgress, WSToolCompleted, WSToolError } from "@/types/websocket"

type Phase = "idle" | "running" | "completed" | "error"

export default function PaginaFecharDms() {
  const { activeToken } = useTokens()
  const [starting, setStarting] = useState(false)

  const [taskId, setTaskId] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>("idle")
  const [progress, setProgress] = useState(0)
  const [total, setTotal] = useState(0)
  const [error, setError] = useState("")
  const [statusMessage, setStatusMessage] = useState("")
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const startTimeRef = useRef<number>(0)

  useEffect(() => {
    if (phase !== "running") return
    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [phase])

  useWSEvent<WSToolProgress>("tool:progress", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setProgress(data.progress)
    setTotal(data.total)
    if (data.message) setStatusMessage(data.message)
    setPhase("running")
  })

  useWSEvent<WSToolCompleted>("tool:completed", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setPhase("completed")
  })

  useWSEvent<WSToolError>("tool:error", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setPhase("error")
    setError(data.error || "Erro desconhecido")
  })

  useEffect(() => {
    api.getTasks().then(res => {
      const tasks = ((res as any).data || []) as any[]
      const running = tasks.find((t: any) => t.status === 'running' && t.tool === 'fechar-dms')
      if (running) {
        setTaskId(running.id)
        setProgress(running.progress ?? 0)
        setTotal(running.total ?? 0)
        startTimeRef.current = new Date(running.startedAt).getTime()
        setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000))
        if (running.results?.length > 0) {
          setStatusMessage(running.results[running.results.length - 1].message)
        }
        setPhase('running')
      }
    }).catch(() => {})
  }, [])

  const handleStart = async () => {
    if (!activeToken) return
    setStarting(true)
    setError("")
    try {
      const res = await api.runTool("fechar-dms", {
        tokenId: activeToken.id,
      })
      const data = res.data as { taskId: string }
      setTaskId(data.taskId)
      setPhase("running")
      setProgress(0)
      setTotal(0)
      startTimeRef.current = Date.now()
      setElapsedSeconds(0)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao fechar DMs")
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
    setElapsedSeconds(0)
  }

  const fmt = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return m > 0 ? `${m}m ${sec.toString().padStart(2, "0")}s` : `${sec}s`
  }

  const pct = total > 0 ? Math.round((progress / total) * 100) : 0

  if (phase === "idle") {
    return (
      <div className="space-y-6">
        {/* ═══ HEADER ═══ */}
        <div className="home-fade-in home-stagger-1 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
              <PhoneOff size={24} className="text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Fechar DMs</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Limpe sua lista de conversas recentes sem apagar o histórico de mensagens.</p>
            </div>
          </div>
        </div>

        {!activeToken && (
          <div className="home-fade-in home-stagger-2 flex items-center gap-4 rounded-2xl border border-yellow-500/20 bg-yellow-500/5 px-6 py-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-500/10">
              <AlertTriangle size={20} className="text-yellow-500" />
            </div>
            <div>
              <p className="text-sm font-bold text-yellow-400">Autenticação Requerida</p>
              <p className="text-[12px] text-yellow-400/60 font-medium">Conecte sua conta para poder fechar as conversas em lote.</p>
            </div>
          </div>
        )}

        <div className="home-fade-in home-stagger-2 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 rounded-3xl border border-border/30 bg-card/40 p-8">
            <div className="mb-8 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <Settings2 size={18} className="text-primary" />
              </div>
              <div>
                <h2 className="text-[15px] font-bold text-foreground">Operação em Lote</h2>
                <p className="text-[11px] text-muted-foreground/40 font-medium">Remoção em massa da interface.</p>
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-border/20 bg-secondary/10 space-y-4">
              <p className="text-[13px] text-muted-foreground/80 leading-relaxed font-medium">
                Esta ferramenta percorrerá todas as suas Mensagens Diretas abertas e as fechará.
              </p>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-primary/5 border border-primary/10 text-primary">
                <ShieldAlert size={16} />
                <span className="text-[11px] font-bold uppercase tracking-wider">Histórico Preservado</span>
              </div>
              <p className="text-[12px] text-muted-foreground/40 italic">
                Nota: As mensagens continuarão existindo no Discord, elas apenas deixam de aparecer na sua barra lateral de DMs.
              </p>
            </div>

            {error && (
              <div className="mt-6 flex items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/5 p-4 animate-in zoom-in-95">
                <X size={18} className="shrink-0 text-red-400" />
                <span className="text-[13px] font-medium text-red-400/80">{error}</span>
              </div>
            )}

            <Button
              onClick={handleStart}
              disabled={starting || !activeToken}
              className="mt-8 h-14 w-full bg-primary text-primary-foreground font-bold text-[15px] rounded-2xl shadow-xl shadow-primary/10 hover:shadow-primary/20 hover:scale-[1.01] transition-all"
            >
              {starting ? (
                <Loader2 size={20} className="mr-2 animate-spin" />
              ) : (
                <PhoneOff size={20} className="mr-2" />
              )}
              Fechar Todas as DMs Abertas
            </Button>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                <Activity size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Limpeza de Interface</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                Ideal para contas com muitas conversas abertas que dificultam a navegação no dia a dia.
              </p>
            </div>

            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 mb-4">
                <CheckCircle2 size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Rápido e Seguro</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                Processo imediato que não interfere na integridade das suas mensagens ou amizades.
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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10">
              <PhoneOff size={24} className="text-primary animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Fechando Conversas</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Lote de DMs sendo processado agora.</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-12 rounded-3xl border border-border/30 bg-card/40 p-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-2xl font-black tracking-tight text-foreground">Ação Global</h2>
                <div className="mt-4 flex flex-wrap justify-center md:justify-start gap-2">
                  <div className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-primary/20 bg-primary/10 text-primary">
                    PROCESSANDO
                  </div>
                </div>
              </div>

              <div className="text-center md:text-right flex flex-col items-center md:items-end">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-1">Cronômetro</p>
                <div className="flex items-center gap-2 text-3xl font-black tabular-nums text-foreground">
                  <Clock size={20} className="text-muted-foreground/20" />
                  {fmt(elapsedSeconds)}
                </div>
              </div>
            </div>

            <div className="mt-10 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-bold text-foreground">Progresso do Lote</span>
                <span className="text-[13px] font-black tabular-nums text-foreground">{pct}%</span>
              </div>
              <div className="h-4 rounded-full bg-secondary/40 overflow-hidden border border-border/20 p-0.5">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out bg-primary"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 bg-primary" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                </span>
                <p className="text-[12px] font-bold text-foreground/80 truncate">{statusMessage || "Localizando DMs abertas..."}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <Trash2 size={12} />
                DMs Fechadas
              </div>
              <div className="text-2xl font-black tabular-nums text-primary">{progress}<span className="text-sm text-muted-foreground/30 ml-2">de {total || '?'}</span></div>
            </div>

            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <TrendingUp size={12} />
                Taxa de Sucesso
              </div>
              <div className="text-2xl font-black tabular-nums text-foreground">100%</div>
            </div>
          </div>

          <div className="lg:col-span-12">
            <Button
              onClick={handleCancel}
              variant="outline"
              className="h-12 w-full border-red-500/20 bg-red-500/5 text-red-400 font-bold hover:bg-red-500/10 transition-all rounded-xl"
            >
              <Ban size={18} className="mr-2" />
              Interromper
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
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500 text-white shadow-2xl shadow-emerald-500/40">
              <CheckCircle2 size={48} />
            </div>
          </div>
          
          <h2 className="text-3xl font-black tracking-tight text-foreground">Operação Concluída</h2>
          <p className="mt-2 text-[15px] text-muted-foreground/60 font-medium">
            Sua lista de mensagens recentes foi limpa com sucesso.
          </p>

          <div className="mt-8 flex justify-center">
            <div className="rounded-2xl border border-border/30 bg-card/40 px-8 py-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Total de DMs Fechadas</p>
              <p className="text-3xl font-black text-emerald-400">{progress}</p>
            </div>
          </div>

          <div className="mt-12 flex flex-col md:flex-row items-center justify-center gap-4">
            <Button onClick={handleReset} className="h-12 px-10 bg-primary text-primary-foreground font-bold rounded-xl">
              <RotateCcw size={18} className="mr-2" />
              Voltar
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Error View
  return (
    <div className="home-fade-in space-y-6">
      <div className="rounded-3xl border border-red-500/20 bg-red-500/5 p-12 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-500/20 text-red-400 mx-auto mb-6">
          <AlertTriangle size={40} />
        </div>
        <h2 className="text-2xl font-black tracking-tight text-foreground">Erro na Execução</h2>
        <p className="mt-2 text-[14px] text-red-400/60 font-medium max-w-md mx-auto">{error}</p>
        <Button onClick={handleReset} className="mt-8 h-12 px-8 bg-primary text-primary-foreground font-bold rounded-xl">
          Tentar Novamente
        </Button>
      </div>
    </div>
  )
}

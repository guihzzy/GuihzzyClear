
import { useState, useEffect, useRef } from "react"
import {
  UserMinus,
  Loader2,
  Play,
  CheckCircle2,
  AlertTriangle,
  X,
  RotateCcw,
  Timer,
  Clock,
  Activity,
  BarChart3,
  TrendingUp,
  Settings2,
  ArrowRight,
  ShieldAlert,
  UserX,
  Ban,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useTokens } from "@/hooks/use-tokens"
import { api } from "@/lib/api-client"
import { useWSEvent } from "@/hooks/use-websocket"
import { ws } from "@/lib/ws-client"
import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"
import type { WSToolProgress, WSToolCompleted, WSToolError } from "@/types/websocket"
import type { AppSettings } from "@/types/api"

type Phase = "idle" | "running" | "completed" | "error"

export default function PaginaRemoverAmigos() {
  const { activeToken } = useTokens()
  const [configDelay, setConfigDelay] = useState(1000)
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
    api.getSettings().then((res) => {
      const data = res.data as AppSettings
      if (data?.delay) setConfigDelay(data.delay)
    }).catch(() => {})
  }, [])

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
      const running = tasks.find((t: any) => t.status === 'running' && t.tool === 'remover-amigos')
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
      const res = await api.runTool("remover-amigos", {
        tokenId: activeToken.id,
        delay: configDelay,
      })
      const data = res.data as { taskId: string }
      setTaskId(data.taskId)
      setPhase("running")
      setProgress(0)
      setTotal(0)
      startTimeRef.current = Date.now()
      setElapsedSeconds(0)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao iniciar")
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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/10 border border-red-500/20">
              <UserX size={24} className="text-red-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Remover Amigos</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Limpe sua lista de amizades do Discord de forma automatizada.</p>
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
              <p className="text-[12px] text-yellow-400/60 font-medium">Conecte uma conta para poder remover amigos em lote.</p>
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
                <h2 className="text-[15px] font-bold text-foreground">Configurações da Tarefa</h2>
                <p className="text-[11px] text-muted-foreground/40 font-medium">Ajuste o comportamento da remoção.</p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-2.5">
                <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                  Delay entre Remoções
                </label>
                <div className="flex items-center gap-3 h-12 px-4 rounded-xl border border-border/30 bg-secondary/10">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary/50 text-muted-foreground/60">
                    <Timer size={14} />
                  </div>
                  <div className="flex-1">
                    <span className="text-[13px] font-bold text-foreground tabular-nums">{configDelay}ms</span>
                    <span className="text-[10px] text-muted-foreground/40 font-medium ml-2">por amigo</span>
                  </div>
                  <Link
                    to="/configuracoes"
                    className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-secondary/80 text-muted-foreground/30 hover:text-foreground transition-all"
                  >
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>

              <div className="p-6 rounded-2xl border border-red-500/20 bg-red-500/5 space-y-3">
                <div className="flex items-center gap-3 text-red-400">
                  <ShieldAlert size={18} />
                  <span className="text-[11px] font-black uppercase tracking-widest">Aviso de Segurança</span>
                </div>
                <p className="text-[13px] text-red-400/80 leading-relaxed font-medium">
                  Esta ação é <strong className="text-red-400">irreversível</strong>. Todos os amigos da conta ativa serão removidos permanentemente.
                </p>
              </div>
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
              className="mt-8 h-14 w-full bg-red-500 text-white font-bold text-[15px] rounded-2xl shadow-xl shadow-red-500/10 hover:bg-red-600 hover:scale-[1.01] transition-all"
            >
              {starting ? (
                <Loader2 size={20} className="mr-2 animate-spin" />
              ) : (
                <UserMinus size={20} className="mr-2" />
              )}
              Remover Todos os Amigos
            </Button>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-400 mb-4">
                <Activity size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Ação em Massa</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                Ideal para limpar contas secundárias ou resetar sua lista social rapidamente.
              </p>
            </div>

            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 mb-4">
                <TrendingUp size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Monitoramento</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                Acompanhe o status de cada remoção em tempo real através dos logs e barra de progresso.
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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
              <UserMinus size={24} className="text-red-400 animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Removendo Amigos</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Processando solicitações de remoção.</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-12 rounded-3xl border border-border/30 bg-card/40 p-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-2xl font-black tracking-tight text-foreground">Status do Lote</h2>
                <div className="mt-4 flex flex-wrap justify-center md:justify-start gap-2">
                  <div className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-red-500/20 bg-red-500/10 text-red-400">
                    EM EXECUÇÃO
                  </div>
                </div>
              </div>

              <div className="text-center md:text-right flex flex-col items-center md:items-end">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-1">Tempo de Atividade</p>
                <div className="flex items-center gap-2 text-3xl font-black tabular-nums text-foreground">
                  <Clock size={20} className="text-muted-foreground/20" />
                  {fmt(elapsedSeconds)}
                </div>
              </div>
            </div>

            <div className="mt-10 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-bold text-foreground">Progresso</span>
                <span className="text-[13px] font-black tabular-nums text-foreground">{pct}%</span>
              </div>
              <div className="h-4 rounded-full bg-secondary/40 overflow-hidden border border-border/20 p-0.5">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out bg-red-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 bg-red-500" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
                </span>
                <p className="text-[12px] font-bold text-foreground/80 truncate">{statusMessage || "Iniciando processo..."}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <UserMinus size={12} />
                Removidos
              </div>
              <div className="text-2xl font-black tabular-nums text-red-400">{progress}<span className="text-sm text-muted-foreground/30 ml-2">de {total || '?'}</span></div>
            </div>

            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <BarChart3 size={12} />
                Velocidade
              </div>
              <div className="text-2xl font-black tabular-nums text-foreground">
                {elapsedSeconds > 0 ? (progress / elapsedSeconds).toFixed(1) : "0"}<span className="text-[12px] font-bold text-muted-foreground/30 ml-1">/s</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-12">
            <Button
              onClick={handleCancel}
              variant="outline"
              className="h-12 w-full border-red-500/20 bg-red-500/5 text-red-400 font-bold hover:bg-red-500/10 transition-all rounded-xl"
            >
              <Ban size={18} className="mr-2" />
              Parar Execução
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
          
          <h2 className="text-3xl font-black tracking-tight text-foreground">Sucesso!</h2>
          <p className="mt-2 text-[15px] text-muted-foreground/60 font-medium">
            Sua lista de amigos foi limpa completamente.
          </p>

          <div className="mt-8 flex justify-center gap-4">
            <div className="rounded-2xl border border-border/30 bg-card/40 px-8 py-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Amigos Removidos</p>
              <p className="text-3xl font-black text-emerald-400">{progress}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 px-8 py-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Duração</p>
              <p className="text-3xl font-black text-foreground">{fmt(elapsedSeconds)}</p>
            </div>
          </div>

          <div className="mt-12">
            <Button onClick={handleReset} className="h-12 px-10 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20">
              <RotateCcw size={18} className="mr-2" />
              Recomeçar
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
        <h2 className="text-2xl font-black tracking-tight text-foreground">Interrupção</h2>
        <p className="mt-2 text-[14px] text-red-400/60 font-medium max-w-md mx-auto">{error}</p>
        <Button onClick={handleReset} className="mt-8 h-12 px-8 bg-primary text-primary-foreground font-bold rounded-xl">
          Voltar ao Início
        </Button>
      </div>
    </div>
  )
}

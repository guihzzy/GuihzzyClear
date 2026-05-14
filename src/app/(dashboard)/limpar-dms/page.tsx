
import { useState, useEffect, useRef } from "react"
import {
  Trash2,
  Loader2,
  Play,
  CheckCircle2,
  AlertTriangle,
  X,
  RotateCcw,
  Timer,
  Archive,
  HardDrive,
  PhoneOff,
  Activity,
  BarChart3,
  TrendingUp,
  Settings2,
  ArrowRight,
  ShieldAlert,
  Clock,
  Zap,
  Ban,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { useTokens } from "@/hooks/use-tokens"
import { api } from "@/lib/api-client"
import { useWSEvent } from "@/hooks/use-websocket"
import { ws } from "@/lib/ws-client"
import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"
import type { WSToolProgress, WSToolCompleted, WSToolError } from "@/types/websocket"
import type { AppSettings } from "@/types/api"

type Phase = "idle" | "running" | "completed" | "error"

export default function PaginaLimparDmsAbertas() {
  const { activeToken } = useTokens()
  const [configDelay, setConfigDelay] = useState(700)
  const [fazerBackup, setFazerBackup] = useState(false)
  const [salvarMidiaLocal, setSalvarMidiaLocal] = useState(false)
  const [fecharApos, setFecharApos] = useState(false)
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
    api.getRunningTasks().then((res) => {
      const tasks = (res.data || []) as Array<{
        id: string; tool: string; status: string; progress: number; total: number;
        startedAt?: string; lastMessage?: string
      }>
      const running = tasks.find((t) => t.tool === "limpar-dms-abertas" && (t.status === "running" || t.status === "paused"))
      if (running) {
        setTaskId(running.id)
        setProgress(running.progress)
        setTotal(running.total)
        if (running.lastMessage) setStatusMessage(running.lastMessage)
        setPhase("running")
        if (running.startedAt) startTimeRef.current = new Date(running.startedAt).getTime()
      }
    }).catch(() => {})
  }, [])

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

  const handleStart = async () => {
    if (!activeToken) return
    setStarting(true)
    setError("")
    try {
      const res = await api.runTool("limpar-dms-abertas", {
        tokenId: activeToken.id,
        delay: configDelay,
        fazerBackup,
        salvarMidiaLocal,
        fecharApos,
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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
              <Trash2 size={24} className="text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Limpar DMs Abertas</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Apaga suas mensagens em todas as conversas que estão na sua lista de mensagens.</p>
            </div>
          </div>
        </div>

        {!activeToken && (
          <div className="home-fade-in home-stagger-2 flex items-center gap-4 rounded-2xl border border-yellow-500/20 bg-yellow-500/5 px-6 py-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-500/10">
              <AlertTriangle size={20} className="text-yellow-500" />
            </div>
            <div>
              <p className="text-sm font-bold text-yellow-400">Conta não conectada</p>
              <p className="text-[12px] text-yellow-400/60 font-medium">Você precisa selecionar um token ativo antes de iniciar a limpeza em lote.</p>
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
                <p className="text-[11px] text-muted-foreground/40 font-medium">Defina como o processo deve ser executado.</p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-1">
              <div className="space-y-2.5">
                <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                  Delay de Execução
                </label>
                <div className="flex items-center gap-3 h-12 px-4 rounded-xl border border-border/30 bg-secondary/10">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary/50 text-muted-foreground/60">
                    <Timer size={14} />
                  </div>
                  <div className="flex-1">
                    <span className="text-[13px] font-bold text-foreground tabular-nums">{configDelay}ms</span>
                    <span className="text-[10px] text-muted-foreground/40 font-medium ml-2">por mensagem</span>
                  </div>
                  <Link
                    to="/configuracoes"
                    className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-secondary/80 text-muted-foreground/30 hover:text-foreground transition-all"
                  >
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-4">
              <h3 className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1 mb-4">Opções Adicionais</h3>
              
              <div className="grid gap-3">
                <div className="group flex items-center justify-between rounded-2xl border border-border/20 bg-secondary/10 p-4 transition-all hover:bg-secondary/20">
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 group-hover:scale-110 transition-transform">
                      <Archive size={18} />
                    </div>
                    <div>
                      <p className="text-[13px] font-bold text-foreground">Fazer Backup</p>
                      <p className="text-[11px] text-muted-foreground/40 font-medium">Salva o histórico de todas as DMs.</p>
                    </div>
                  </div>
                  <Switch checked={fazerBackup} onCheckedChange={setFazerBackup} />
                </div>

                {fazerBackup && (
                  <div className="ml-8 flex items-center justify-between rounded-2xl border border-border/20 bg-blue-500/5 p-4 animate-in slide-in-from-left-2 duration-300">
                    <div className="flex items-center gap-4">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                        <HardDrive size={16} />
                      </div>
                      <div>
                        <p className="text-[13px] font-bold text-foreground">Salvar Mídia</p>
                        <p className="text-[11px] text-muted-foreground/40 font-medium">Baixa arquivos de todas as conversas.</p>
                      </div>
                    </div>
                    <Switch checked={salvarMidiaLocal} onCheckedChange={setSalvarMidiaLocal} />
                  </div>
                )}

                <div className="group flex items-center justify-between rounded-2xl border border-border/20 bg-secondary/10 p-4 transition-all hover:bg-secondary/20">
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400 group-hover:scale-110 transition-transform">
                      <PhoneOff size={18} />
                    </div>
                    <div>
                      <p className="text-[13px] font-bold text-foreground">Fechar DM após limpar</p>
                      <p className="text-[11px] text-muted-foreground/40 font-medium">Limpa a lista de DMs abertas após o processo.</p>
                    </div>
                  </div>
                  <Switch checked={fecharApos} onCheckedChange={setFecharApos} />
                </div>
              </div>
            </div>

            <div className="mt-8 p-4 rounded-2xl border border-red-500/20 bg-red-500/5">
              <div className="flex items-center gap-3">
                <ShieldAlert size={18} className="shrink-0 text-red-400" />
                <p className="text-[12px] text-red-400 font-medium leading-relaxed">
                  <strong>Protocolo de Limpeza Total:</strong> Esta ação percorre todas as suas conversas abertas e apaga suas mensagens.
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
              className="mt-8 h-14 w-full bg-primary text-primary-foreground font-bold text-[15px] rounded-2xl shadow-xl shadow-primary/10 hover:shadow-primary/20 hover:scale-[1.01] transition-all"
            >
              {starting ? (
                <Loader2 size={20} className="mr-2 animate-spin" />
              ) : (
                <Play size={20} className="mr-2" />
              )}
              Iniciar Limpeza Global de DMs
            </Button>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                <Activity size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">DMs Abertas</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                Serão processadas apenas as conversas que aparecem na sua lista de mensagens diretas no Discord.
              </p>
            </div>

            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 mb-4">
                <ShieldAlert size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Segurança</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                O delay configurado ajuda a manter sua conta segura contra detecções de automação excessiva.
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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-500/10">
              <Activity size={24} className="text-blue-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Operação em Andamento</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Percorrendo todas as suas DMs abertas.</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-12 rounded-3xl border border-border/30 bg-card/40 p-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-2xl font-black tracking-tight text-foreground">Limpando Conversas</h2>
                <div className="mt-4 flex flex-wrap justify-center md:justify-start gap-2">
                  <div className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-blue-500/20 bg-blue-500/10 text-blue-400">
                    EXECUTANDO
                  </div>
                  <div className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-border/20 bg-secondary/30 text-muted-foreground">
                    BATCH MODE
                  </div>
                </div>
              </div>

              <div className="text-center md:text-right flex flex-col items-center md:items-end">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-1">Tempo Decorrido</p>
                <div className="flex items-center gap-2 text-3xl font-black tabular-nums text-foreground">
                  <Clock size={20} className="text-muted-foreground/20" />
                  {fmt(elapsedSeconds)}
                </div>
              </div>
            </div>

            <div className="mt-10 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-bold text-foreground">Progresso Global</span>
                <span className="text-[13px] font-black tabular-nums text-foreground">{pct}%</span>
              </div>
              <div className="h-4 rounded-full bg-secondary/40 overflow-hidden border border-border/20 p-0.5">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out bg-blue-400"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 bg-blue-400" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-500" />
                </span>
                <p className="text-[12px] font-bold text-foreground/80 truncate">{statusMessage || "Analisando DMs..."}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <Trash2 size={12} />
                Deletadas
              </div>
              <div className="text-2xl font-black tabular-nums text-primary">{progress}</div>
            </div>

            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <TrendingUp size={12} />
                Velocidade
              </div>
              <div className="text-2xl font-black tabular-nums text-foreground">
                {elapsedSeconds > 0 ? (progress / elapsedSeconds).toFixed(1) : "0"}<span className="text-[12px] font-bold text-muted-foreground/30 ml-1">/sec</span>
              </div>
            </div>

            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <Zap size={12} />
                Progresso
              </div>
              <div className="text-2xl font-black tabular-nums text-foreground">
                {progress}<span className="text-[12px] font-bold text-muted-foreground/30 ml-1">/{total > 0 ? total : '?'}</span>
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
              Cancelar Operação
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
          
          <h2 className="text-3xl font-black tracking-tight text-foreground">Concluído!</h2>
          <p className="mt-2 text-[15px] text-muted-foreground/60 font-medium">
            Todas as mensagens das suas DMs abertas foram removidas.
          </p>

          <div className="mt-12 grid grid-cols-2 md:grid-cols-3 gap-4 max-w-2xl mx-auto">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Deletadas</p>
              <p className="text-xl font-black text-emerald-400">{progress}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Duração</p>
              <p className="text-xl font-black text-foreground">{fmt(elapsedSeconds)}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Velocidade</p>
              <p className="text-xl font-black text-foreground">{elapsedSeconds > 0 ? (progress / elapsedSeconds).toFixed(1) : "0"} /s</p>
            </div>
          </div>

          <div className="mt-12 flex flex-col md:flex-row items-center justify-center gap-4">
            <Button onClick={handleReset} className="h-12 px-8 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20">
              <RotateCcw size={18} className="mr-2" />
              Recomeçar
            </Button>
            <Link to="/analytics">
              <Button variant="outline" className="h-12 px-8 border-border/40 font-bold rounded-xl">
                <BarChart3 size={18} className="mr-2" />
                Analytics
              </Button>
            </Link>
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
        <h2 className="text-2xl font-black tracking-tight text-foreground">Erro Crítico</h2>
        <p className="mt-2 text-[14px] text-red-400/60 font-medium max-w-md mx-auto">{error}</p>
        <Button onClick={handleReset} className="mt-8 h-12 px-8 bg-primary text-primary-foreground font-bold rounded-xl">
          Tentar Novamente
        </Button>
      </div>
    </div>
  )
}

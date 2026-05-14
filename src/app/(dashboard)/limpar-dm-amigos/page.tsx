
import { useState, useEffect, useRef } from "react"
import {
  Trash2,
  Loader2,
  Play,
  Search,
  CheckCircle2,
  AlertTriangle,
  X,
  RotateCcw,
  Timer,
  MessageSquare,
  Ban,
  Zap,
  Clock,
  Archive,
  HardDrive,
  PhoneOff,
  Users,
  TrendingUp,
  BarChart3,
  ShieldAlert,
  ArrowRight,
  Settings2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useTokens } from "@/hooks/use-tokens"
import { api } from "@/lib/api-client"
import { useWSEvent } from "@/hooks/use-websocket"
import { ws } from "@/lib/ws-client"
import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"
import type { WSToolProgress, WSToolCompleted, WSToolError } from "@/types/websocket"
import type { AppSettings } from "@/types/api"

type Phase = "idle" | "fetching" | "deleting" | "completed" | "error" | "backup"

function notify(title: string, body: string) {
  try { window.electronAPI?.notification.show({ title, body }) } catch {}
}

export default function PaginaLimparDmAmigos() {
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
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [statusMessage, setStatusMessage] = useState("")
  const [currentDm, setCurrentDm] = useState("")
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState<string | null>(null)
  const [dmIndex, setDmIndex] = useState(0)
  const [totalDms, setTotalDms] = useState(0)
  const startTimeRef = useRef<number>(0)
  const notificationsRef = useRef(true)
  const notifiedTaskRef = useRef<string | null>(null)

  useEffect(() => {
    api.getRunningTasks().then((res) => {
      const tasks = (res.data || []) as Array<{
        id: string; tool: string; status: string; progress: number; total: number;
        phase?: string; config: Record<string, unknown>; startedAt?: string; lastMessage?: string;
        extra?: Record<string, unknown>
      }>
      const running = tasks.find((t) => t.tool === "limpar-dm-amigos" && (t.status === "running" || t.status === "paused"))
      if (running) {
        setTaskId(running.id)
        setProgress(running.progress)
        setTotal(running.total)
        if (running.lastMessage) setStatusMessage(running.lastMessage)
        if (running.phase === "fetching" || running.phase === "deleting") setPhase(running.phase)
        else if (running.phase === "backup" || running.phase === "backup-media" || running.phase === "backup-saving") setPhase("backup")
        else setPhase("fetching")
        if (running.startedAt) startTimeRef.current = new Date(running.startedAt).getTime()
        if (running.extra) {
          if (running.extra.currentDm) setCurrentDm(running.extra.currentDm as string)
          if (running.extra.currentAvatarUrl) setCurrentAvatarUrl(running.extra.currentAvatarUrl as string)
          if (running.extra.dmIndex != null) setDmIndex(running.extra.dmIndex as number)
          if (running.extra.totalDms) setTotalDms(running.extra.totalDms as number)
        }
      }
    }).catch(() => {})
  }, [])

  useEffect(() => {
    api.getSettings().then((res) => {
      const data = res.data as AppSettings
      notificationsRef.current = data?.general?.notifications ?? true
      if (data?.delay) setConfigDelay(data.delay)
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (phase !== "fetching" && phase !== "deleting" && phase !== "backup") return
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
    if (data.phase === "fetching" || data.phase === "deleting") setPhase(data.phase)
    else if (data.phase === "backup" || data.phase === "backup-media" || data.phase === "backup-saving") setPhase("backup")
    else if (data.phase === "completed") setPhase("completed")
    const d = data as any
    if (d.currentDm) setCurrentDm(d.currentDm)
    if (d.currentAvatarUrl !== undefined) setCurrentAvatarUrl(d.currentAvatarUrl)
    if (d.dmIndex != null) setDmIndex(d.dmIndex)
    if (d.totalDms) setTotalDms(d.totalDms)
  })

  useWSEvent<WSToolCompleted>("tool:completed", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setPhase("completed")
    if (notificationsRef.current && notifiedTaskRef.current !== taskId) {
      notifiedTaskRef.current = taskId
      notify("GuihzzyClear", `Limpeza de DMs concluída! ${progress} mensagens deletadas`)
    }
  })

  useWSEvent<WSToolError>("tool:error", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setPhase("error")
    setError(data.error || "Erro desconhecido")
    if (notificationsRef.current && notifiedTaskRef.current !== taskId) {
      notifiedTaskRef.current = taskId
      notify("GuihzzyClear", `Erro na limpeza: ${data.error || "Erro desconhecido"}`)
    }
  })

  const handleStart = async () => {
    if (!activeToken) return
    setStarting(true)
    setError("")
    try {
      const res = await api.runTool("limpar-dm-amigos", {
        tokenId: activeToken.id,
        delay: configDelay,
        fazerBackup,
        salvarMidiaLocal,
        fecharApos,
      })
      const data = res.data as { taskId: string; totalAmigos: number }
      setTaskId(data.taskId)
      setPhase("fetching")
      setProgress(0)
      setTotal(0)
      setTotalDms(data.totalAmigos)
      setDmIndex(0)
      setError("")
      notifiedTaskRef.current = null
      startTimeRef.current = Date.now()
      setElapsedSeconds(0)
      if (notificationsRef.current) notify("GuihzzyClear", `Limpeza de DMs iniciada (${data.totalAmigos} amigos)`)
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
    setCurrentDm("")
    setCurrentAvatarUrl(null)
    setDmIndex(0)
    setTotalDms(0)
    setElapsedSeconds(0)
  }

  const fmt = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return m > 0 ? `${m}m ${sec.toString().padStart(2, "0")}s` : `${sec}s`
  }

  const pct = total > 0 ? Math.round((progress / total) * 100) : 0

  /* ─── IDLE ─── */
  if (phase === "idle") {
    return (
      <div className="space-y-6">
        {/* ═══ HEADER ═══ */}
        <div className="home-fade-in home-stagger-1 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
              <Users size={24} className="text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Limpar DM Amigos</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Remova suas mensagens de todas as DMs da sua lista de amigos.</p>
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
          {/* Configuração Principal */}
          <div className="lg:col-span-8 rounded-3xl border border-border/30 bg-card/40 p-8">
            <div className="mb-8 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <Settings2 size={18} className="text-primary" />
              </div>
              <div>
                <h2 className="text-[15px] font-bold text-foreground">Configurações da Tarefa</h2>
                <p className="text-[11px] text-muted-foreground/40 font-medium">Parâmetros para a limpeza automatizada.</p>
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
                      <p className="text-[11px] text-muted-foreground/40 font-medium">Salva as mensagens de cada amigo.</p>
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
                        <p className="text-[11px] text-muted-foreground/40 font-medium">Baixa arquivos localmente.</p>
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
                      <p className="text-[11px] text-muted-foreground/40 font-medium">Remove da lista de mensagens recentes.</p>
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
                  <strong>Ação em Massa Irreversível:</strong> Esta ferramenta percorrerá toda sua lista de amigos e removerá suas mensagens. Use com cautela.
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
              Iniciar Limpeza Coletiva
            </Button>
          </div>

          {/* Cards de Info Lateral */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                <Search size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Busca Completa</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                O sistema escaneia cada conversa individualmente para localizar suas mensagens históricas.
              </p>
            </div>

            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400 mb-4">
                <Zap size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Processamento em Lote</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                Execução sequencial para respeitar os limites de requisição do Discord.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  /* ─── PROGRESS VIEW ─── */
  if (phase === "fetching" || phase === "deleting" || phase === "backup") {
    const isDeleting = phase === "deleting"
    const isBackup = phase === "backup"
    const accentColor = isDeleting ? "text-red-400" : isBackup ? "text-yellow-400" : "text-blue-400"
    const accentBg = isDeleting ? "bg-red-500/10" : isBackup ? "bg-yellow-500/10" : "bg-blue-500/10"
    const accentBorder = isDeleting ? "border-red-500/20" : isBackup ? "border-yellow-500/20" : "border-blue-500/20"

    return (
      <div className="space-y-6">
        <div className="home-fade-in flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={cn("flex h-12 w-12 items-center justify-center rounded-2xl border", accentBg, accentBorder)}>
              <TrendingUp size={24} className={accentColor} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Limpeza em Lote Ativa</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Processando lista de amigos ({dmIndex + 1}/{totalDms})</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Status do Alvo Atual */}
          <div className="lg:col-span-12 rounded-3xl border border-border/30 bg-card/40 p-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="relative group/avatar">
                <div className={cn("absolute -inset-1 rounded-full blur-md opacity-40 animate-pulse", accentColor.replace('text-', 'bg-'))} />
                <Avatar className="h-24 w-24 border-4 border-card/60 relative ring-2 ring-border/20">
                  <AvatarImage src={currentAvatarUrl || undefined} alt={currentDm} />
                  <AvatarFallback className="text-2xl font-bold bg-secondary text-primary">{currentDm ? currentDm.charAt(0) : '?'}</AvatarFallback>
                </Avatar>
              </div>

              <div className="flex-1 text-center md:text-left">
                <h2 className="text-2xl font-black tracking-tight text-foreground truncate max-w-md">{currentDm || "Aguardando..."}</h2>
                <div className="mt-4 flex flex-wrap justify-center md:justify-start gap-2">
                  <div className={cn("px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border", accentBg, accentBorder, accentColor)}>
                    {phase.toUpperCase()}
                  </div>
                  <div className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-border/20 bg-secondary/30 text-muted-foreground">
                    AMIGO {dmIndex + 1} DE {totalDms}
                  </div>
                </div>
              </div>

              <div className="text-center md:text-right flex flex-col items-center md:items-end">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-1">Tempo Total</p>
                <div className="flex items-center gap-2 text-3xl font-black tabular-nums text-foreground">
                  <Clock size={20} className="text-muted-foreground/20" />
                  {fmt(elapsedSeconds)}
                </div>
              </div>
            </div>

            <div className="mt-10 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-bold text-foreground">Progresso da Conversa Atual</span>
                <span className="text-[13px] font-black tabular-nums text-foreground">{pct}%</span>
              </div>
              <div className="h-4 rounded-full bg-secondary/40 overflow-hidden border border-border/20 p-0.5">
                <div
                  className={cn("h-full rounded-full transition-all duration-700 ease-out", accentColor.replace('text-', 'bg-'))}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="relative flex h-2 w-2">
                  <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-75", accentColor.replace('text-', 'bg-'))} />
                  <span className={cn("relative inline-flex h-2 w-2 rounded-full", accentColor.replace('text-', 'bg-'))} />
                </span>
                <p className="text-[12px] font-bold text-foreground/80 truncate">{statusMessage || "Iniciando..."}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <MessageSquare size={12} />
                Mensagens
              </div>
              <div className="text-2xl font-black tabular-nums text-primary">{progress}</div>
            </div>

            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <Users size={12} />
                Lista Geral
              </div>
              <div className="text-2xl font-black tabular-nums text-foreground">{dmIndex + 1}<span className="text-sm text-muted-foreground/30">/{totalDms}</span></div>
            </div>

            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <Zap size={12} />
                Velocidade
              </div>
              <div className="text-2xl font-black tabular-nums text-foreground">
                {elapsedSeconds > 0 ? (progress / elapsedSeconds).toFixed(1) : "0"}<span className="text-[12px] font-bold text-muted-foreground/30 ml-1">/sec</span>
              </div>
            </div>

            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <Activity size={12} />
                Ação Global
              </div>
              <div className="text-2xl font-black tabular-nums text-foreground">
                {Math.round(((dmIndex + 1) / totalDms) * 100)}%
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
              Interromper Limpeza em Lote
            </Button>
          </div>
        </div>
      </div>
    )
  }

  /* ─── COMPLETED ─── */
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
            A limpeza em lote da lista de amigos foi finalizada com sucesso.
          </p>

          <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Total Deletadas</p>
              <p className="text-xl font-black text-emerald-400">{progress}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Amigos Limpos</p>
              <p className="text-xl font-black text-foreground">{totalDms}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Duração Global</p>
              <p className="text-xl font-black text-foreground">{fmt(elapsedSeconds)}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Média p/ Amigo</p>
              <p className="text-xl font-black text-foreground">{totalDms > 0 ? Math.round(progress / totalDms) : 0}</p>
            </div>
          </div>

          <div className="mt-12 flex flex-col md:flex-row items-center justify-center gap-4">
            <Button onClick={handleReset} className="h-12 px-8 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20">
              <RotateCcw size={18} className="mr-2" />
              Voltar ao Início
            </Button>
            <Link to="/analytics">
              <Button variant="outline" className="h-12 px-8 border-border/40 font-bold rounded-xl">
                <BarChart3 size={18} className="mr-2" />
                Ver Relatório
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
        <h2 className="text-2xl font-black tracking-tight text-foreground">Falha na Operação</h2>
        <p className="mt-2 text-[14px] text-red-400/60 font-medium max-w-md mx-auto">{error}</p>
        <Button onClick={handleReset} className="mt-8 h-12 px-8 bg-primary text-primary-foreground font-bold rounded-xl">
          Tentar Novamente
        </Button>
      </div>
    </div>
  )
}

function Activity(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  )
}

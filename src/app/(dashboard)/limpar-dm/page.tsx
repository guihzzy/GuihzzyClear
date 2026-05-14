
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
  Hash,
  Clock,
  ArrowRight,
  Archive,
  HardDrive,
  History,
  ShieldAlert,
  ChevronRight,
  ChevronDown,
  Activity,
  BarChart3,
  Settings2,
  TrendingUp,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useTokens } from "@/hooks/use-tokens"
import { api } from "@/lib/api-client"
import { useWSEvent } from "@/hooks/use-websocket"
import { ws } from "@/lib/ws-client"
import { Link } from "react-router-dom"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { WSToolProgress, WSToolCompleted, WSToolError } from "@/types/websocket"
import type { AppSettings } from "@/types/api"
import type { Badge } from "@/types/discord"

type Phase = "idle" | "fetching" | "deleting" | "completed" | "error" | "backup"

interface CleanupRecord {
  id: string
  username: string
  userId: string
  avatarUrl: string | null
  messagesDeleted: number
  messagesScanned: number
  duration: number
  date: string
  backup?: boolean
}

function notify(title: string, body: string) {
  try { window.electronAPI?.notification.show({ title, body }) } catch {}
}

function BadgeRow({ badges }: { badges: Badge[] }) {
  if (badges.length === 0) return null
  return (
    <div className="flex items-center gap-1.5 mt-1.5 bg-secondary/30 px-2 py-1 rounded-lg border border-border/20 w-fit">
      {badges.map((badge) => (
        <Tooltip key={badge.name}>
          <TooltipTrigger asChild>
            <img src={badge.url} alt={badge.tooltip} className="h-4 w-4 drop-shadow-sm" />
          </TooltipTrigger>
          <TooltipContent side="top" className="text-[10px] font-bold">{badge.tooltip}</TooltipContent>
        </Tooltip>
      ))}
    </div>
  )
}

export default function PaginaLimparDm() {
  const { activeToken } = useTokens()
  const [targetId, setTargetId] = useState("")
  const [configDelay, setConfigDelay] = useState(700)
  const [fazerBackup, setFazerBackup] = useState(false)
  const [salvarMidiaLocal, setSalvarMidiaLocal] = useState(false)
  const [removerAmizade, setRemoverAmizade] = useState(false)
  const [fecharDm, setFecharDm] = useState(false)
  const [starting, setStarting] = useState(false)

  const [taskId, setTaskId] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>("idle")
  const [username, setUsername] = useState("")
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [badges, setBadges] = useState<Badge[]>([])
  const [progress, setProgress] = useState(0)
  const [total, setTotal] = useState(0)
  const [error, setError] = useState("")
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [statusMessage, setStatusMessage] = useState("")
  const startTimeRef = useRef<number>(0)
  const notificationsRef = useRef(true)
  const notifiedTaskRef = useRef<string | null>(null)
  const [cleanupHistory, setCleanupHistory] = useState<CleanupRecord[]>([])
  
  const [recentDms, setRecentDms] = useState<{ id: string; recipientId?: string; name: string; avatarUrl: string | null; type: string }[]>([])
  const [loadingRecents, setLoadingRecents] = useState(false)
  const [popoverOpen, setPopoverOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")

  const filteredRecents = recentDms.filter(dm => 
    dm.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    dm.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (dm.recipientId && dm.recipientId.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  useEffect(() => {
    api.getRunningTasks().then((res) => {
      const tasks = (res.data || []) as Array<{
        id: string; tool: string; status: string; progress: number; total: number;
        phase?: string; config: Record<string, unknown>; startedAt?: string; lastMessage?: string
      }>
      const running = tasks.find((t) => t.tool === "limpar-dm" && (t.status === "running" || t.status === "paused"))
      if (running) {
        setTaskId(running.id)
        setProgress(running.progress)
        setTotal(running.total)
        setUsername((running.config.username as string) || "")
        setAvatarUrl((running.config.avatarUrl as string) || null)
        setBadges((running.config.badges as Badge[]) || [])
        if (running.lastMessage) setStatusMessage(running.lastMessage)
        if (running.phase === "fetching" || running.phase === "deleting") setPhase(running.phase)
        else if (running.phase === "backup" || running.phase === "backup-media" || running.phase === "backup-saving") setPhase("backup")
        else setPhase("fetching")
        if (running.startedAt) startTimeRef.current = new Date(running.startedAt).getTime()
      }
    }).catch(() => {})
  }, [])

  useEffect(() => {
    api.getAnalytics().then((res) => {
      const data = res.data as { cleanups?: CleanupRecord[] }
      if (data?.cleanups) {
        setCleanupHistory([...data.cleanups].reverse().slice(0, 10))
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
  })

  useWSEvent<WSToolCompleted>("tool:completed", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setPhase("completed")
    if (notificationsRef.current && notifiedTaskRef.current !== taskId) {
      notifiedTaskRef.current = taskId
      notify("GuihzzyClear", `Limpeza concluída! ${progress} mensagens deletadas de ${username}`)
    }
    api.getAnalytics().then((res) => {
      const d = res.data as { cleanups?: CleanupRecord[] }
      if (d?.cleanups) setCleanupHistory([...d.cleanups].reverse().slice(0, 10))
    }).catch(() => {})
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
    if (!activeToken || !targetId.trim()) return
    setStarting(true)
    setError("")
    try {
      const res = await api.runTool("limpar-dm", {
        tokenId: activeToken.id,
        targetId: targetId.trim(),
        delay: configDelay,
        aguardarFetch: true,
        fazerBackup,
        salvarMidiaLocal,
        removerAmizade,
        fecharDm,
      })
      const data = res.data as { taskId: string; username: string; avatarUrl: string | null; userId: string; badges?: Badge[] }
      setTaskId(data.taskId)
      setUsername(data.username)
      setAvatarUrl(data.avatarUrl)
      setBadges(data.badges || [])
      setPhase("fetching")
      setProgress(0)
      setTotal(0)
      setError("")
      notifiedTaskRef.current = null
      startTimeRef.current = Date.now()
      setElapsedSeconds(0)
      if (notificationsRef.current) notify("GuihzzyClear", `Limpeza iniciada com ${data.username}`)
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
    setUsername("")
    setAvatarUrl(null)
    setBadges([])
    setElapsedSeconds(0)
  }

  const fetchRecents = async () => {
    if (!activeToken) return
    setLoadingRecents(true)
    try {
      const res = await api.getTokenRecents(activeToken.id)
      setRecentDms(res.data || [])
    } catch {}
    setLoadingRecents(false)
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
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Limpar DM</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Remova suas mensagens de conversas privadas.</p>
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
              <p className="text-[12px] text-yellow-400/60 font-medium">Você precisa selecionar um token ativo antes de iniciar a limpeza.</p>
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
                <p className="text-[11px] text-muted-foreground/40 font-medium">Defina o alvo e os parâmetros da limpeza.</p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-2.5">
                <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                  ID do Usuário ou Canal
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-4 flex items-center text-muted-foreground/40 group-focus-within:text-primary transition-colors">
                    <Hash size={16} />
                  </div>
                  <Input
                    placeholder="845214569..."
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    className="h-12 pl-12 pr-12 border-border/30 bg-secondary/30 font-mono text-[13px] rounded-xl focus:ring-primary/20 transition-all"
                    disabled={!activeToken}
                  />
                  <div className="absolute inset-y-0 right-2 flex items-center">
                    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                      <PopoverTrigger asChild>
                        <button
                          onClick={() => !popoverOpen && fetchRecents()}
                          disabled={!activeToken}
                          className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-secondary/80 text-muted-foreground/40 hover:text-foreground transition-all disabled:opacity-30"
                        >
                          {loadingRecents ? <Loader2 size={14} className="animate-spin" /> : <ChevronDown size={16} />}
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="end" className="w-64 p-2 rounded-2xl border-border/30 bg-card/90 backdrop-blur-xl shadow-2xl">
                        <div className="mb-2 px-2 py-1 flex items-center justify-between">
                          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40">Conversas Recentes</p>
                        </div>
                        
                        <div className="px-2 pb-3">
                          <div className="relative group/search">
                            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/30 group-focus-within/search:text-primary transition-colors" />
                            <Input 
                              placeholder="Pesquisar nome ou ID..." 
                              value={searchTerm}
                              onChange={(e) => setSearchTerm(e.target.value)}
                              className="h-8 pl-8 pr-2 bg-secondary/20 border-border/10 text-[11px] rounded-lg focus:ring-primary/20 transition-all"
                            />
                          </div>
                        </div>

                        <div className="space-y-1 max-h-[240px] overflow-y-auto sidebar-nav-scroll pr-1">
                          {filteredRecents.length === 0 && !loadingRecents && (
                            <div className="py-8 text-center">
                              <Search size={20} className="mx-auto text-muted-foreground/10 mb-2" />
                              <p className="text-[10px] text-muted-foreground/40 font-medium">Nenhum resultado encontrado.</p>
                            </div>
                          )}
                          {filteredRecents.map((dm) => (
                            <button
                              key={dm.id}
                              onClick={() => {
                                setTargetId(dm.recipientId || dm.id)
                                setPopoverOpen(false)
                              }}
                              className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-secondary/40 transition-all group text-left"
                            >
                              <Avatar className="h-8 w-8 border border-border/20 group-hover:scale-105 transition-transform">
                                <AvatarImage src={dm.avatarUrl || undefined} />
                                <AvatarFallback className="text-[10px] bg-secondary font-bold">{dm.name.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <p className="text-[12px] font-bold text-foreground truncate group-hover:text-primary transition-colors">{dm.name}</p>
                                <p className="text-[10px] font-mono text-muted-foreground/40 truncate">{dm.recipientId || dm.id}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground/20 ml-1">Copie o ID clicando com o botão direito no usuário no Discord.</p>
              </div>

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
                      <p className="text-[13px] font-bold text-foreground">Backup de Mensagens</p>
                      <p className="text-[11px] text-muted-foreground/40 font-medium">Salva todo o histórico antes de apagar.</p>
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
                        <p className="text-[13px] font-bold text-foreground">Salvar Mídia Localmente</p>
                        <p className="text-[11px] text-muted-foreground/40 font-medium">Baixa fotos e vídeos no disco.</p>
                      </div>
                    </div>
                    <Switch checked={salvarMidiaLocal} onCheckedChange={setSalvarMidiaLocal} />
                  </div>
                )}

                <div className="group flex items-center justify-between rounded-2xl border border-border/20 bg-secondary/10 p-4 transition-all hover:bg-secondary/20">
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 group-hover:scale-110 transition-transform">
                      <ShieldAlert size={18} />
                    </div>
                    <div>
                      <p className="text-[13px] font-bold text-foreground">Remover Amizade</p>
                      <p className="text-[11px] text-muted-foreground/40 font-medium">Desfaz a amizade após a limpeza.</p>
                    </div>
                  </div>
                  <Switch checked={removerAmizade} onCheckedChange={setRemoverAmizade} />
                </div>

                <div className="group flex items-center justify-between rounded-2xl border border-border/20 bg-secondary/10 p-4 transition-all hover:bg-secondary/20">
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400 group-hover:scale-110 transition-transform">
                      <Ban size={18} />
                    </div>
                    <div>
                      <p className="text-[13px] font-bold text-foreground">Fechar Conversa (DM)</p>
                      <p className="text-[11px] text-muted-foreground/40 font-medium">Remove da lista de mensagens recentes.</p>
                    </div>
                  </div>
                  <Switch checked={fecharDm} onCheckedChange={setFecharDm} />
                </div>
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
              disabled={starting || !activeToken || !targetId.trim()}
              className="mt-8 h-14 w-full bg-primary text-primary-foreground font-bold text-[15px] rounded-2xl shadow-xl shadow-primary/10 hover:shadow-primary/20 hover:scale-[1.01] transition-all"
            >
              {starting ? (
                <Loader2 size={20} className="mr-2 animate-spin" />
              ) : (
                <Play size={20} className="mr-2" />
              )}
              Iniciar Protocolo de Limpeza
            </Button>
          </div>

          {/* Lateral: Info & Histórico */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10">
                  <History size={16} className="text-primary" />
                </div>
                <h3 className="text-[14px] font-bold text-foreground">Limpezas Recentes</h3>
              </div>

              <div className="space-y-4 max-h-[400px] overflow-y-auto sidebar-nav-scroll pr-2">
                {cleanupHistory.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <History size={32} className="text-muted-foreground/10 mb-2" />
                    <p className="text-[11px] text-muted-foreground/40 font-medium">Nenhum histórico encontrado.</p>
                  </div>
                ) : (
                  cleanupHistory.map((record) => (
                    <div key={record.id} className="relative timeline-item flex flex-col gap-1 pb-4 group">
                      <div className="absolute left-[5px] top-[24px] bottom-0 w-[1px] bg-border/40" />
                      <div className="flex items-center gap-3">
                        <div className="z-10 flex h-3 w-3 items-center justify-center rounded-full bg-border group-hover:bg-primary transition-colors ring-4 ring-card" />
                        <Avatar className="h-6 w-6 ring-1 ring-border/50">
                          <AvatarImage src={record.avatarUrl || undefined} />
                          <AvatarFallback className="text-[10px] bg-secondary font-bold">{record.username.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <span className="text-[12px] font-bold text-foreground truncate">{record.username}</span>
                      </div>
                      <div className="ml-7 flex items-center justify-between">
                        <p className="text-[10px] text-muted-foreground/40 font-medium">
                          {fmt(record.duration)} · {new Date(record.date).toLocaleDateString("pt-BR", { day: '2-digit', month: 'short' })}
                        </p>
                        <div className="flex items-center gap-1.5 bg-primary/5 px-2 py-0.5 rounded-lg border border-primary/10">
                          <Trash2 size={10} className="text-primary/60" />
                          <span className="text-[11px] font-black tabular-nums text-primary">{record.messagesDeleted}</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-border/30 bg-emerald-500/5 p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                  <ShieldAlert size={16} />
                </div>
                <h3 className="text-[14px] font-bold text-emerald-400">Dica de Segurança</h3>
              </div>
              <p className="text-[12px] text-emerald-400/60 leading-relaxed font-medium">
                Sempre use delays acima de 500ms para evitar que o Discord detecte comportamento automatizado e coloque sua conta em verificação.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ═══ PROGRESS VIEW (FETCHING/DELETING/BACKUP) ═══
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
              <Activity size={24} className={accentColor} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Tarefa em Execução</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Não feche o app enquanto a limpeza está ativa.</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Status do Usuário */}
          <div className="lg:col-span-12 rounded-3xl border border-border/30 bg-card/40 p-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="relative group/avatar">
                <div className={cn("absolute -inset-1 rounded-full blur-md opacity-40 animate-pulse", isDeleting ? "bg-red-500" : isBackup ? "bg-yellow-500" : "bg-blue-500")} />
                <Avatar className="h-24 w-24 border-4 border-card/60 relative ring-2 ring-border/20">
                  <AvatarImage src={avatarUrl || undefined} alt={username} />
                  <AvatarFallback className="text-2xl font-bold bg-secondary text-primary">{(username || "U").charAt(0)}</AvatarFallback>
                </Avatar>
              </div>

              <div className="flex-1 text-center md:text-left">
                <h2 className="text-2xl font-black tracking-tight text-foreground">{username}</h2>
                <BadgeRow badges={badges} />
                <div className="mt-4 flex flex-wrap justify-center md:justify-start gap-2">
                  <div className={cn("px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border", accentBg, accentBorder, accentColor)}>
                    FASE: {phase.toUpperCase()}
                  </div>
                  <div className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-border/20 bg-secondary/30 text-muted-foreground">
                    ALVO ID: {targetId}
                  </div>
                </div>
              </div>

              <div className="text-center md:text-right flex flex-col items-center md:items-end">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-1">Duração Atual</p>
                <div className="flex items-center gap-2 text-3xl font-black tabular-nums text-foreground">
                  <Clock size={20} className="text-muted-foreground/20" />
                  {fmt(elapsedSeconds)}
                </div>
              </div>
            </div>

            <div className="mt-10 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-bold text-foreground">Progresso da Operação</span>
                <span className="text-[13px] font-black tabular-nums text-foreground">{pct}%</span>
              </div>
              <div className="h-4 rounded-full bg-secondary/40 overflow-hidden border border-border/20 p-0.5">
                <div
                  className={cn("h-full rounded-full transition-all duration-700 ease-out", isDeleting ? "bg-red-400" : isBackup ? "bg-yellow-400" : "bg-blue-400")}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="relative flex h-2 w-2">
                  <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-75", isDeleting ? "bg-red-400" : isBackup ? "bg-yellow-400" : "bg-blue-400")} />
                  <span className={cn("relative inline-flex h-2 w-2 rounded-full", isDeleting ? "bg-red-500" : isBackup ? "bg-yellow-500" : "bg-blue-500")} />
                </span>
                <p className="text-[12px] font-bold text-foreground/80">{statusMessage || "Iniciando processo..."}</p>
              </div>
            </div>
          </div>

          {/* Estatísticas em Cartões */}
          <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <MessageSquare size={12} />
                {isDeleting ? "Deletadas" : isBackup ? "Salvas" : "Encontradas"}
              </div>
              <div className="text-2xl font-black tabular-nums text-primary">{(progress || 0).toLocaleString()}</div>
            </div>

            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <Hash size={12} />
                Total na Conversa
              </div>
              <div className="text-2xl font-black tabular-nums text-foreground">{total > 0 ? (total || 0).toLocaleString() : "..."}</div>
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
                <Activity size={12} />
                Mensagens p/ min
              </div>
              <div className="text-2xl font-black tabular-nums text-foreground">
                {elapsedSeconds > 0 ? Math.round((progress / elapsedSeconds) * 60) : "0"}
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
              Abortar Operação (Parada de Emergência)
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // ═══ COMPLETED VIEW ═══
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
          
          <h2 className="text-3xl font-black tracking-tight text-foreground">Protocolo Finalizado</h2>
          <p className="mt-2 text-[15px] text-muted-foreground/60 font-medium">
            Sua conversa com <span className="text-foreground font-bold">{username}</span> foi limpa com sucesso.
          </p>

          <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Deletadas</p>
              <p className="text-xl font-black text-emerald-400">{progress}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Duração</p>
              <p className="text-xl font-black text-foreground">{fmt(elapsedSeconds)}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Analizadas</p>
              <p className="text-xl font-black text-foreground">{total}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Backups</p>
              <p className="text-xl font-black text-foreground">{fazerBackup ? "1" : "0"}</p>
            </div>
          </div>

          <div className="mt-12 flex flex-col md:flex-row items-center justify-center gap-4">
            <Button onClick={handleReset} className="h-12 px-8 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20">
              <RotateCcw size={18} className="mr-2" />
              Limpar Outra DM
            </Button>
            <Link to="/analytics">
              <Button variant="outline" className="h-12 px-8 border-border/40 font-bold rounded-xl">
                <BarChart3 size={18} className="mr-2" />
                Ver Estatísticas
              </Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Error View (Fallback)
  return (
    <div className="home-fade-in space-y-6">
      <div className="rounded-3xl border border-red-500/20 bg-red-500/5 p-12 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-500/20 text-red-400 mx-auto mb-6">
          <AlertTriangle size={40} />
        </div>
        <h2 className="text-2xl font-black tracking-tight text-foreground">Ocorreu um Erro</h2>
        <p className="mt-2 text-[14px] text-red-400/60 font-medium max-w-md mx-auto">{error}</p>
        <Button onClick={handleReset} className="mt-8 h-12 px-8 bg-primary text-primary-foreground font-bold rounded-xl">
          Voltar ao Início
        </Button>
      </div>
    </div>
  )
}

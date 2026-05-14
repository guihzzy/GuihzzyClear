
import { useState, useEffect, useRef, useCallback } from "react"
import {
  Package,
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
  Upload,
  Users,
  FileArchive,
  Trash2,
  Hash,
  SkipForward,
  Activity,
  ArrowRight,
  Settings2,
  ShieldAlert,
  TrendingUp,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { useTokens } from "@/hooks/use-tokens"
import { api } from "@/lib/api-client"
import { useWSEvent } from "@/hooks/use-websocket"
import { ws } from "@/lib/ws-client"
import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"
import type { WSToolProgress, WSToolCompleted, WSToolError } from "@/types/websocket"
import type { AppSettings } from "@/types/api"

type Phase =
  | "idle"
  | "analyzing"
  | "ready"
  | "deleting"
  | "backup"
  | "completed"
  | "error"

interface PackageAnalysis {
  totalUsers: number
  totalChannels: number
  totalDMs: number
  userIds: string[]
  progress: {
    hasProgress: boolean
    idsProcessados: number
    idsRestantes: number
    totalMensagensApagadas: number
  } | null
}

function notify(title: string, body: string) {
  try { window.electronAPI?.notification.show({ title, body }) } catch {}
}

export default function PaginaLimparPackage() {
  const { activeToken } = useTokens()
  const [zipPath, setZipPath] = useState("")
  const [whitelist, setWhitelist] = useState("")
  const [configDelay, setConfigDelay] = useState(700)
  const [fazerBackup, setFazerBackup] = useState(false)
  const [salvarMidiaLocal, setSalvarMidiaLocal] = useState(false)
  const [continuar, setContinuar] = useState(false)

  const [phase, setPhase] = useState<Phase>("idle")
  const [analysis, setAnalysis] = useState<PackageAnalysis | null>(null)
  const [starting, setStarting] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)

  const [taskId, setTaskId] = useState<string | null>(null)
  const taskIdRef = useRef<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [total, setTotal] = useState(0)
  const [statusMessage, setStatusMessage] = useState("")
  const [error, setError] = useState("")
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const startTimeRef = useRef<number>(0)
  const notificationsRef = useRef(true)
  const notifiedTaskRef = useRef<string | null>(null)

  const [isDragging, setIsDragging] = useState(false)
  const [currentUser, setCurrentUser] = useState<{ username: string; avatarUrl: string | null } | null>(null)
  const [dmStatus, setDmStatus] = useState<'searching' | 'deleting' | 'no-messages' | null>(null)
  const [dmProgress, setDmProgress] = useState<{ deleted: number; total: number } | null>(null)

  useEffect(() => { taskIdRef.current = taskId }, [taskId])

  useEffect(() => {
    api.getSettings().then((res) => {
      const data = res.data as AppSettings
      notificationsRef.current = data?.general?.notifications ?? true
      if (data?.delay) setConfigDelay(data.delay)
    }).catch(() => {})
  }, [])

  useEffect(() => {
    api.getRunningTasks().then((res) => {
      const tasks = (res.data || []) as Array<{
        id: string
        tool: string
        status: string
        progress: number
        total: number
        phase?: string
        startedAt: string
      }>
      const running = tasks.find((t) => t.tool === 'limpar-package')
      if (running) {
        setTaskId(running.id)
        setProgress(running.progress)
        setTotal(running.total)
        startTimeRef.current = new Date(running.startedAt).getTime()
        setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000))
        if (running.phase === 'backup') setPhase('backup')
        else setPhase('deleting')
      }
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (phase !== "deleting" && phase !== "backup") return
    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [phase])

  useWSEvent<WSToolProgress>("tool:progress", (data) => {
    if (!taskIdRef.current || data.taskId !== taskIdRef.current) return
    setProgress(data.progress)
    setTotal(data.total)
    if (data.message) setStatusMessage(data.message)
    if (data.currentUser) setCurrentUser(data.currentUser)
    if (data.dmStatus) setDmStatus(data.dmStatus)
    if (data.dmProgress) setDmProgress(data.dmProgress)
    else if (data.dmStatus === 'searching' || data.dmStatus === 'no-messages') setDmProgress(null)
    if (data.phase === "fetching" || data.phase === "deleting") setPhase("deleting")
    else if (data.phase === "backup" || data.phase === "backup-media" || data.phase === "backup-saving") setPhase("backup")
    else if (data.phase === "completed") setPhase("completed")
  })

  useWSEvent<WSToolCompleted>("tool:completed", (data) => {
    if (!taskIdRef.current || data.taskId !== taskIdRef.current) return
    setPhase("completed")
    if (notificationsRef.current && notifiedTaskRef.current !== taskIdRef.current) {
      notifiedTaskRef.current = taskIdRef.current
      notify("GuihzzyClear", `Package limpo! ${progress} usuários processados`)
    }
  })

  useWSEvent<WSToolError>("tool:error", (data) => {
    if (!taskIdRef.current || data.taskId !== taskIdRef.current) return
    setPhase("error")
    setError(data.error || "Erro desconhecido")
    if (notificationsRef.current && notifiedTaskRef.current !== taskIdRef.current) {
      notifiedTaskRef.current = taskIdRef.current
      notify("GuihzzyClear", `Erro no package: ${data.error || "Erro desconhecido"}`)
    }
  })

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const files = e.dataTransfer.files
    if (files.length > 0) {
      const file = files[0]
      if (file.name.endsWith(".zip")) {
        const filePath = window.electronAPI?.webUtils.getPathForFile(file)
        if (filePath) {
          setZipPath(filePath)
          setAnalysis(null)
          setPhase("idle")
        }
      }
    }
  }, [])

  const handleFileSelect = useCallback(async () => {
    const filePath = await window.electronAPI?.dialog.openFile([
      { name: "ZIP files", extensions: ["zip"] },
    ])
    if (filePath) {
      setZipPath(filePath)
      setAnalysis(null)
      setPhase("idle")
    }
  }, [])

  const handleAnalyze = async () => {
    if (!activeToken || !zipPath.trim()) return
    setAnalyzing(true)
    setError("")
    setPhase("analyzing")

    try {
      const whitelistArray = whitelist
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)

      const res = await api.post<PackageAnalysis>("/tools/limpar-package/analisar", {
        tokenId: activeToken.id,
        zipPath: zipPath.trim(),
        whitelist: whitelistArray,
      })

      const data = res.data as PackageAnalysis
      setAnalysis(data)
      setPhase("ready")

      if (data.progress?.hasProgress) {
        setContinuar(true)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao analisar package")
      setPhase("error")
    } finally {
      setAnalyzing(false)
    }
  }

  const handleStart = async () => {
    if (!activeToken || !zipPath.trim()) return
    setStarting(true)
    setError("")

    try {
      const whitelistArray = whitelist
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)

      const res = await api.runTool("limpar-package", {
        tokenId: activeToken.id,
        zipPath: zipPath.trim(),
        whitelist: whitelistArray,
        delay: configDelay,
        fazerBackup,
        salvarMidiaLocal,
        continuar,
      })

      const data = res.data as {
        taskId: string
        totalUsers: number
        resumed: boolean
      }

      setTaskId(data.taskId)
      setTotal(data.totalUsers)
      setProgress(0)
      setPhase("deleting")
      setDmStatus(null)
      setDmProgress(null)
      setCurrentUser(null)
      notifiedTaskRef.current = null
      startTimeRef.current = Date.now()
      setElapsedSeconds(0)

      if (notificationsRef.current) {
        notify("GuihzzyClear", `Limpeza de package iniciada (${data.totalUsers} usuários)`)
      }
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
    setAnalysis(null)
    setCurrentUser(null)
    setDmStatus(null)
    setDmProgress(null)
  }

  const fmt = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return m > 0 ? `${m}m ${sec.toString().padStart(2, "0")}s` : `${sec}s`
  }

  const pct = total > 0 ? Math.round((progress / total) * 100) : 0
  const dmPct = dmProgress && dmProgress.total > 0 ? Math.round((dmProgress.deleted / dmProgress.total) * 100) : 0

  /* ─── IDLE / ANALYZING / READY ─── */
  if (phase === "idle" || phase === "analyzing" || phase === "ready") {
    return (
      <div className="space-y-6">
        {/* ═══ HEADER ═══ */}
        <div className="home-fade-in home-stagger-1 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
              <Package size={24} className="text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Limpar Package</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Use seu pacote de dados do Discord para automatizar a limpeza global.</p>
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
              <p className="text-[12px] text-yellow-400/60 font-medium">Conecte uma conta antes de processar o package.</p>
            </div>
          </div>
        )}

        <div className="home-fade-in home-stagger-2 grid gap-6 lg:grid-cols-12">
          {/* Dropzone Area */}
          <div className="lg:col-span-12">
            <div
              className={cn(
                "relative flex flex-col items-center justify-center rounded-[2.5rem] border-2 border-dashed p-12 transition-all duration-500 overflow-hidden",
                isDragging
                  ? "border-primary bg-primary/5 scale-[0.99] shadow-2xl shadow-primary/10"
                  : zipPath
                    ? "border-primary/30 bg-primary/5 shadow-inner"
                    : "border-border/30 bg-card/40 hover:border-primary/20 hover:bg-card/60 cursor-pointer"
              )}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={zipPath ? undefined : handleFileSelect}
            >
              {isDragging && <div className="absolute inset-0 bg-primary/5 backdrop-blur-[2px] animate-in fade-in" />}
              
              {zipPath ? (
                <div className="flex flex-col items-center text-center animate-in zoom-in-95">
                  <div className="relative mb-6">
                    <div className="absolute -inset-4 rounded-full bg-primary/20 blur-xl animate-pulse" />
                    <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-primary text-white shadow-2xl shadow-primary/20">
                      <FileArchive size={32} />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-black text-foreground truncate max-w-lg">{zipPath.split(/[/\\]/).pop()}</h3>
                    <p className="text-[12px] text-muted-foreground/40 font-mono">{zipPath}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => { e.stopPropagation(); setZipPath(""); setAnalysis(null); setPhase("idle") }}
                    className="mt-6 h-9 px-4 rounded-xl border border-border/20 text-muted-foreground hover:bg-red-500/10 hover:text-red-400"
                  >
                    <X size={14} className="mr-2" /> Remover Arquivo
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary/30 text-muted-foreground mb-6 group-hover:scale-110 transition-transform">
                    <Upload size={32} />
                  </div>
                  <h3 className="text-lg font-bold text-foreground">Importar Package JSON</h3>
                  <p className="text-[13px] text-muted-foreground/40 font-medium mt-1">Arraste seu ZIP do Discord ou clique para explorar.</p>
                  <div className="mt-8 flex items-center gap-4 text-[11px] font-black uppercase tracking-widest text-muted-foreground/20">
                    <div className="h-px w-8 bg-border/20" />
                    PROCEDIMENTO SEGURO
                    <div className="h-px w-8 bg-border/20" />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-8">
              <div className="grid gap-8">
                <div className="space-y-4">
                  <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                    IDs para Ignorar (Whitelist)
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                      <ShieldAlert size={18} />
                    </div>
                    <Input
                      placeholder="IDs separados por vírgula..."
                      value={whitelist}
                      onChange={(e) => setWhitelist(e.target.value)}
                      className="h-14 pl-12 border-border/30 bg-secondary/10 rounded-2xl focus:ring-primary/20 font-mono text-[13px]"
                      disabled={!activeToken}
                    />
                  </div>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-3">
                    <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                      Delay
                    </label>
                    <div className="flex items-center gap-3 h-12 px-4 rounded-xl border border-border/30 bg-secondary/10">
                      <Timer size={14} className="text-muted-foreground/30" />
                      <span className="text-[13px] font-bold text-foreground tabular-nums">{configDelay}ms</span>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                      Backup Prévio
                    </label>
                    <div className="flex items-center justify-between h-12 px-4 rounded-xl border border-border/30 bg-secondary/10">
                      <span className="text-[13px] font-bold text-foreground">Ativar Backup</span>
                      <Switch checked={fazerBackup} onCheckedChange={setFazerBackup} />
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleAnalyze}
                  disabled={analyzing || !activeToken || !zipPath.trim()}
                  className="h-14 w-full bg-primary text-primary-foreground font-bold text-[15px] rounded-2xl shadow-xl shadow-primary/10 hover:shadow-primary/20 transition-all"
                >
                  {analyzing ? (
                    <Loader2 size={20} className="mr-2 animate-spin" />
                  ) : (
                    <Search size={20} className="mr-2" />
                  )}
                  {analyzing ? "Analisando Pacote..." : "Analisar Estrutura do Package"}
                </Button>
              </div>
            </div>

            {analysis && phase === "ready" && (
              <div className="animate-in slide-in-from-bottom-4 duration-500 space-y-6">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-border/30 bg-card/60 p-5 group transition-all hover:bg-card">
                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3 group-hover:text-primary transition-colors">
                      <Users size={12} />
                      Usuários
                    </div>
                    <div className="text-2xl font-black tabular-nums text-foreground">{analysis.totalUsers}</div>
                  </div>
                  <div className="rounded-2xl border border-border/30 bg-card/60 p-5 group transition-all hover:bg-card">
                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3 group-hover:text-primary transition-colors">
                      <Hash size={12} />
                      Canais
                    </div>
                    <div className="text-2xl font-black tabular-nums text-foreground">{analysis.totalChannels}</div>
                  </div>
                  <div className="rounded-2xl border border-border/30 bg-card/60 p-5 group transition-all hover:bg-card">
                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3 group-hover:text-primary transition-colors">
                      <MessageSquare size={12} />
                      DMs
                    </div>
                    <div className="text-2xl font-black tabular-nums text-primary">{analysis.totalDMs}</div>
                  </div>
                </div>

                {analysis.progress && (
                  <div className="rounded-3xl border border-yellow-500/20 bg-yellow-500/5 p-6">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-500/10 text-yellow-500">
                        <SkipForward size={20} />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-foreground">Sessão Anterior Detectada</h3>
                        <p className="text-[11px] text-muted-foreground/40 font-medium">Você já processou parte deste package.</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between p-4 rounded-2xl border border-border/20 bg-secondary/10">
                      <div>
                        <span className="text-[13px] font-bold text-foreground">Retomar de onde parou</span>
                        <p className="text-[11px] text-muted-foreground/40 font-medium">Processar apenas os {analysis.progress.idsRestantes} restantes.</p>
                      </div>
                      <Switch checked={continuar} onCheckedChange={setContinuar} />
                    </div>
                  </div>
                )}

                <Button
                  onClick={handleStart}
                  disabled={starting || !activeToken || analysis.totalUsers === 0}
                  className="h-16 w-full bg-red-500 text-white font-bold text-[16px] rounded-[1.5rem] shadow-xl shadow-red-500/10 hover:bg-red-600 hover:scale-[1.01] transition-all"
                >
                  <Play size={24} className="mr-3" />
                  {continuar && analysis.progress
                    ? `Retomar Limpeza (${analysis.progress.idsRestantes} Usuários)`
                    : `Iniciar Limpeza Coletiva (${analysis.totalUsers} Usuários)`
                  }
                </Button>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                <FileArchive size={20} />
              </div>
              <h4 className="text-sm font-bold text-foreground mb-2">Instruções de Obtencão</h4>
              <ul className="space-y-4">
                {[
                  "Acesse Configurações → Privacidade",
                  "Solicite seus dados (Mensagens)",
                  "Aguarde o link no seu e-mail",
                  "Baixe o ZIP e arraste-o aqui"
                ].map((step, i) => (
                  <li key={i} className="flex gap-3 text-[11px] font-medium text-muted-foreground/60 leading-relaxed">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-black text-foreground">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 mb-4">
                <TrendingUp size={20} />
              </div>
              <h4 className="text-sm font-bold text-foreground mb-1">Algoritmo Inteligente</h4>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                Detecta automaticamente os IDs das conversas através dos metadados JSON, garantindo 100% de cobertura.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  /* ─── ACTIVE PROGRESS (BACKUP / DELETING) ─── */
  if (phase === "deleting" || phase === "backup") {
    const isBackup = phase === "backup"
    const accentColor = isBackup ? "text-yellow-400" : "text-red-400"
    const accentBg = isBackup ? "bg-yellow-500/10" : "bg-red-500/10"
    const accentBorder = isBackup ? "border-yellow-500/20" : "border-red-500/20"

    return (
      <div className="space-y-6">
        <div className="home-fade-in flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={cn("flex h-12 w-12 items-center justify-center rounded-2xl border", accentBg, accentBorder)}>
              <Activity size={24} className={accentColor} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Operação Package</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">
                {isBackup ? "Criando backups de segurança..." : "Removendo mensagens do servidor..."}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Target Dashboard */}
          <div className="lg:col-span-12 rounded-3xl border border-border/30 bg-card/40 p-8 relative overflow-hidden">
            <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
              <div className="relative group">
                <div className={cn("absolute -inset-2 rounded-full blur-xl opacity-30 animate-pulse", isBackup ? "bg-yellow-500" : "bg-red-500")} />
                <Avatar className="h-28 w-28 border-4 border-card/80 ring-2 ring-border/20 shadow-2xl relative">
                  <AvatarImage src={currentUser?.avatarUrl || undefined} />
                  <AvatarFallback className="text-3xl font-black bg-secondary text-primary">{currentUser?.username?.charAt(0) || '?'}</AvatarFallback>
                </Avatar>
              </div>

              <div className="flex-1 text-center md:text-left">
                <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
                  <span className={cn("px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-[0.2em] border", accentBg, accentBorder, accentColor)}>
                    {phase.toUpperCase()}
                  </span>
                  <span className="text-[11px] font-mono text-muted-foreground/40">USER #{progress + 1}</span>
                </div>
                <h2 className="text-3xl font-black tracking-tighter text-foreground truncate max-w-xl">
                  {currentUser?.username || "Aguardando Usuário..."}
                </h2>
                
                {/* DM Progress Bar (Individual) */}
                <div className="mt-8 space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-muted-foreground/40 uppercase tracking-widest">Processo Interno</span>
                    <span className={accentColor}>{dmPct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-secondary/30 overflow-hidden border border-border/10">
                    <div
                      className={cn("h-full transition-all duration-500", isBackup ? "bg-yellow-500" : "bg-red-500")}
                      style={{ width: `${dmPct}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex h-5 w-5 items-center justify-center rounded-md bg-secondary/50">
                      <div className={cn("h-1.5 w-1.5 rounded-full animate-pulse", isBackup ? "bg-yellow-500" : "bg-red-500")} />
                    </div>
                    <span className="text-[11px] font-bold text-foreground/60">{statusMessage || "Iniciando..."}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center md:items-end gap-4 min-w-[140px]">
                <div className="text-center md:text-right">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-1">Tempo Total</p>
                  <p className="text-3xl font-black tabular-nums text-foreground">{fmt(elapsedSeconds)}</p>
                </div>
                <div className="text-center md:text-right">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-1">Processo Global</p>
                  <p className="text-2xl font-black tabular-nums text-primary">{pct}%</p>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="lg:col-span-12 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-2">
                <Users size={12} />
                Usuários
              </div>
              <div className="text-2xl font-black tabular-nums text-foreground">
                {progress}<span className="text-sm text-muted-foreground/30 ml-1">/{total}</span>
              </div>
            </div>
            
            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-2">
                <Trash2 size={12} />
                Mensagens
              </div>
              <div className="text-2xl font-black tabular-nums text-primary">
                {dmProgress?.deleted || 0}<span className="text-sm text-muted-foreground/30 ml-1">/{dmProgress?.total || '?'}</span>
              </div>
            </div>

            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-2">
                <Zap size={12} />
                Delay
              </div>
              <div className="text-2xl font-black tabular-nums text-foreground">{configDelay}ms</div>
            </div>

            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-2">
                <TrendingUp size={12} />
                Fase
              </div>
              <div className={cn("text-lg font-black tracking-widest uppercase", accentColor)}>{phase}</div>
            </div>
          </div>

          <div className="lg:col-span-12">
            <Button
              onClick={handleCancel}
              variant="outline"
              className="h-14 w-full border-red-500/20 bg-red-500/5 text-red-400 font-bold hover:bg-red-500/10 transition-all rounded-2xl"
            >
              <Ban size={20} className="mr-3" /> Interromper Processamento do Package
            </Button>
          </div>
        </div>
      </div>
    )
  }

  /* ─── COMPLETED VIEW ─── */
  if (phase === "completed") {
    return (
      <div className="home-fade-in space-y-6">
        <div className="rounded-[3rem] border border-emerald-500/20 bg-emerald-500/5 p-16 text-center shadow-2xl shadow-emerald-500/5">
          <div className="relative mx-auto w-fit mb-8">
            <div className="absolute -inset-8 rounded-full bg-emerald-500/10 blur-3xl animate-pulse" />
            <div className="relative flex h-28 w-28 items-center justify-center rounded-3xl bg-emerald-500 text-white shadow-2xl shadow-emerald-500/40 rotate-12">
              <CheckCircle2 size={56} />
            </div>
          </div>
          
          <h2 className="text-4xl font-black tracking-tighter text-foreground mb-3">Package Finalizado!</h2>
          <p className="text-lg text-muted-foreground/60 font-medium max-w-xl mx-auto">
            O pacote de dados foi totalmente processado e suas mensagens foram removidas das DMs encontradas.
          </p>

          <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-2">Processados</p>
              <p className="text-2xl font-black text-emerald-400">{total}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-2">Tempo Gasto</p>
              <p className="text-2xl font-black text-foreground">{fmt(elapsedSeconds)}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-2">DMs Analisadas</p>
              <p className="text-2xl font-black text-foreground">{analysis?.totalDMs || total}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-2">Rate-Limits</p>
              <p className="text-2xl font-black text-foreground">0</p>
            </div>
          </div>

          <div className="mt-12 flex flex-col md:flex-row items-center justify-center gap-4">
            <Button onClick={handleReset} className="h-14 px-10 bg-primary text-primary-foreground font-black text-[16px] rounded-2xl shadow-xl shadow-primary/20">
              <RotateCcw size={20} className="mr-3" /> Concluir e Sair
            </Button>
            <Link to="/backups">
              <Button variant="outline" className="h-14 px-10 border-border/40 font-black rounded-2xl bg-secondary/10">
                <Archive size={20} className="mr-3" /> Ver Backups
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
      <div className="rounded-[2.5rem] border border-red-500/20 bg-red-500/5 p-12 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-red-500/10 text-red-400 mx-auto mb-6">
          <AlertTriangle size={44} />
        </div>
        <h2 className="text-2xl font-black tracking-tight text-foreground mb-2">Falha no Processamento</h2>
        <div className="max-w-md mx-auto p-4 rounded-xl bg-red-500/10 border border-red-500/20">
          <p className="text-[13px] text-red-400 font-bold leading-relaxed">{error}</p>
        </div>
        <Button onClick={handleReset} className="mt-8 h-12 px-10 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20">
          Voltar e Corrigir
        </Button>
      </div>
    </div>
  )
}

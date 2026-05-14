
import { useState, useEffect, useRef } from "react"
import {
  Timer,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  StopCircle,
  Radio,
  Mic,
  MicOff,
  EarOff,
  Ear,
  Users,
  Hash,
  X,
  Zap,
  Info,
  ShieldCheck,
  Layers,
  Cpu,
  Activity,
  TrendingUp,
  RotateCcw,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ChannelPicker } from "@/components/channel-picker"
import { useTokens } from "@/hooks/use-tokens"
import { useWSEvent } from "@/hooks/use-websocket"
import { api } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import type { WSToolProgress, WSToolCompleted, WSToolError } from "@/types/websocket"
import type { ToolTask } from "@/types/tools"

type Phase = "idle" | "running" | "completed" | "error"

interface ChannelMember {
  userId: string
  username: string
  avatar: string | null
}

export default function PaginaFarmCall() {
  const { activeToken } = useTokens()
  const [channelId, setChannelId] = useState("")
  const [selfMute, setSelfMute] = useState(false)
  const [selfDeaf, setSelfDeaf] = useState(false)
  const [starting, setStarting] = useState(false)
  const [phase, setPhase] = useState<Phase>("idle")
  const [error, setError] = useState("")
  const [taskId, setTaskId] = useState<string | null>(null)
  const [status, setStatus] = useState("")
  const [elapsed, setElapsed] = useState(0)
  const [guildName, setGuildName] = useState("")
  const [guildIcon, setGuildIcon] = useState<string | null>(null)
  const [channelName, setChannelName] = useState("")
  const [isMuted, setIsMuted] = useState(false)
  const [isDeaf, setIsDeaf] = useState(false)
  const [members, setMembers] = useState<Map<string, ChannelMember>>(new Map())
  const [timerTick, setTimerTick] = useState(false)
  const [connectingStep, setConnectingStep] = useState(0)
  const startTime = useRef<number | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const connectingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    api.getRunningTasks().then(res => {
      const tasks = (res.data || []) as any[]
      const running = tasks.find(t => t.tool === 'call-utils' && t.config?.subAction === 'farm-hours')
      if (running) {
        setTaskId(running.id)
        setChannelName(running.config?.channelName || '')
        setGuildName(running.config?.guildName || '')
        setGuildIcon(running.config?.guildIcon || null)
        setIsMuted(running.config?.selfMute ?? false)
        setIsDeaf(running.config?.selfDeaf ?? false)
        startTime.current = new Date(running.startedAt).getTime()
        setElapsed(Math.floor((Date.now() - startTime.current) / 1000))
        if (running.lastMessage) setStatus(running.lastMessage)
        timerRef.current = setInterval(() => {
          setElapsed(Math.floor((Date.now() - (startTime.current ?? Date.now())) / 1000))
          setTimerTick(t => !t)
        }, 1000)
        setPhase('running')
      }
    }).catch(() => {})
  }, [])

  useWSEvent<{
    taskId: string
    userId: string
    username: string
    avatar: string | null
    speaking: boolean
  }>("audio:speaking", (data) => {
    if (data.taskId !== taskId) return
    setMembers(prev => {
      const next = new Map(prev)
      if (data.speaking) {
        next.set(data.userId, { userId: data.userId, username: data.username, avatar: data.avatar })
      } else {
        next.delete(data.userId)
      }
      return next
    })
  })

  useWSEvent<WSToolProgress>("tool:progress", (data) => {
    if (data.taskId !== taskId) return
    if (data.message) setStatus(data.message)
  })

  useWSEvent<WSToolCompleted>("tool:completed", (data) => {
    if (data.taskId !== taskId) return
    setPhase("completed")
    if (timerRef.current) clearInterval(timerRef.current)
  })

  useWSEvent<WSToolError>("tool:error", (data) => {
    if (data.taskId !== taskId) return
    setError((data as any).error || "Erro desconhecido")
    setPhase("error")
    if (timerRef.current) clearInterval(timerRef.current)
  })

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (connectingRef.current) clearInterval(connectingRef.current)
    }
  }, [])

  const handleStart = async () => {
    if (!activeToken || !channelId.trim()) return
    setStarting(true)
    setConnectingStep(0)
    setError("")

    const steps = [0, 1, 2, 3]
    let stepIdx = 0
    connectingRef.current = setInterval(() => {
      stepIdx = Math.min(stepIdx + 1, steps.length - 1)
      setConnectingStep(stepIdx)
      if (stepIdx >= steps.length - 1 && connectingRef.current) {
        clearInterval(connectingRef.current)
      }
    }, 600)

    try {
      const res = await api.runTool("call-utils", {
        tokenId: activeToken.id,
        action: "farm-hours",
        channelId: channelId.trim(),
        selfMute,
        selfDeaf,
      })
      const data = res.data as { taskId: string; channel: string; guild: string; guildId: string; guildIcon: string | null; selfMute: boolean; selfDeaf: boolean }
      setTaskId(data.taskId)
      setChannelName(data.channel)
      setGuildName(data.guild || '')
      setGuildIcon(data.guildIcon || null)
      setIsMuted(data.selfMute)
      setIsDeaf(data.selfDeaf)
      setStatus(`Farmando em ${data.channel}...`)
      setPhase("running")
      startTime.current = Date.now()
      timerRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - (startTime.current ?? Date.now())) / 1000))
        setTimerTick(t => !t)
      }, 1000)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro")
      setPhase("error")
    } finally {
      if (connectingRef.current) clearInterval(connectingRef.current)
      setStarting(false)
    }
  }

  const handleStop = async () => {
    if (!taskId) return
    try {
      await api.delete(`/tools/call-utils/${taskId}`)
      setPhase("completed")
      if (timerRef.current) clearInterval(timerRef.current)
    } catch {}
  }

  const handleToggleMute = async () => {
    if (!taskId) return
    const newMute = !isMuted
    try {
      await api.patch(`/tools/call-utils/${taskId}/mute`, { mute: newMute })
      setIsMuted(newMute)
    } catch {}
  }

  const handleToggleDeaf = async () => {
    if (!taskId) return
    const newDeaf = !isDeaf
    try {
      await api.patch(`/tools/call-utils/${taskId}/deaf`, { deaf: newDeaf })
      setIsDeaf(newDeaf)
    } catch {}
  }

  const handleReset = () => {
    setPhase("idle"); setError(""); setTaskId(null); setStatus(""); setElapsed(0)
    setGuildName(""); setGuildIcon(null); setChannelName(""); setMembers(new Map())
    startTime.current = null
  }

  const fmt = (s: number) => {
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`
  }

  const fmtWords = (s: number) => {
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    if (h > 0) return `${h}h ${m}m ${sec}s`
    if (m > 0) return `${m}m ${sec}s`
    return `${sec}s`
  }

  const CONNECTING_STEPS = [
    { label: "Autenticando token...",        done: connectingStep > 0 },
    { label: "Conectando ao canal de voz...", done: connectingStep > 1 },
    { label: "Configurando áudio...",         done: connectingStep > 2 },
    { label: "Iniciando sessão de farm...",   done: connectingStep > 3 },
  ]

  if (starting) {
    return (
      <div className="home-fade-in flex min-h-[420px] flex-col items-center justify-center gap-8 px-4">
        <div className="relative flex items-center justify-center">
          <div className="absolute h-28 w-28 rounded-full border border-green-500/10 animate-ping" style={{ animationDuration: "2s" }} />
          <div className="absolute h-20 w-20 rounded-full border border-green-500/15 animate-ping" style={{ animationDuration: "1.5s", animationDelay: "0.3s" }} />
          <div className="absolute h-28 w-28 flex items-center justify-center animate-[spin_1.8s_linear_infinite]">
            <div className="h-2 w-2 rounded-full bg-green-400 shadow-[0_0_6px_2px_rgba(74,222,128,0.6)]" />
          </div>
          <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border border-green-500/30 bg-green-500/10 animate-pulse">
            <Timer size={22} className="text-green-400" />
          </div>
        </div>

        <div className="text-center space-y-1">
          <p className="text-sm font-black uppercase tracking-widest text-foreground">Iniciando Farm</p>
          <p className="text-[11px] text-muted-foreground font-mono">
            {channelId.trim() || "canal de voz"}
          </p>
        </div>

        <div className="w-full max-w-xs space-y-4">
          <div className="h-1 w-full rounded-full bg-secondary/60 overflow-hidden p-px">
            <div className="h-full rounded-full bg-gradient-to-r from-green-600 to-emerald-400 animate-[loading-bar_2s_ease-in-out_infinite]" style={{ width: '40%' }} />
          </div>

          <div className="space-y-2">
            {CONNECTING_STEPS.map((step, i) => (
              <div key={step.label} className="flex items-center gap-3 transition-opacity duration-300" style={{ opacity: i <= connectingStep ? 1 : 0.3 }}>
                <div className={cn(
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-all",
                  step.done ? "border-green-500 bg-green-500" : "border-border/30 bg-transparent"
                )}>
                  {step.done && <CheckCircle2 size={10} className="text-white" />}
                </div>
                <span className={cn("text-[11px] font-bold uppercase tracking-tight", step.done ? "text-green-400" : "text-muted-foreground")}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (phase === "idle") {
    return (
      <div className="space-y-6">
        <div className="home-fade-in home-stagger-1 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-500/10 border border-green-500/20">
              <Timer size={24} className="text-green-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Farm de Horas</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Otimize o tempo de atividade da sua conta de forma automatizada.</p>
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
              <p className="text-[12px] text-yellow-400/60 font-medium">Conecte uma conta antes de iniciar o farm.</p>
            </div>
          </div>
        )}

        <div className="home-fade-in home-stagger-2 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-8">
              <div className="mb-8 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                  <Radio size={18} className="text-primary" />
                </div>
                <div>
                  <h2 className="text-[15px] font-bold text-foreground">Configuração do Canal</h2>
                  <p className="text-[11px] text-muted-foreground/40 font-medium">Selecione o canal de voz para farmar.</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="relative group">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                    <Hash size={18} />
                  </div>
                  <input
                    placeholder="ID do Canal de Voz..."
                    value={channelId}
                    onChange={(e) => setChannelId(e.target.value)}
                    disabled={!activeToken}
                    className="h-12 w-full pl-12 pr-12 border border-border/30 bg-secondary/30 rounded-xl focus:ring-primary/20 font-mono text-[13px] text-foreground focus:outline-none transition-all"
                  />
                  <div className="absolute inset-y-0 right-2 flex items-center">
                    <ChannelPicker onSelect={setChannelId} disabled={!activeToken} type="voice" embedded />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => setSelfMute(!selfMute)}
                    disabled={!activeToken}
                    className={cn(
                      "flex items-center gap-4 p-5 rounded-2xl border transition-all hover:scale-[1.02] active:scale-[0.98]",
                      selfMute ? "border-yellow-500/20 bg-yellow-500/5 text-yellow-500" : "border-green-500/20 bg-green-500/5 text-green-500"
                    )}
                  >
                    <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center", selfMute ? "bg-yellow-500/10" : "bg-green-500/10")}>
                      {selfMute ? <MicOff size={20} /> : <Mic size={20} />}
                    </div>
                    <div className="text-left">
                      <p className="text-[11px] font-black uppercase tracking-widest opacity-40">Microfone</p>
                      <p className="text-sm font-bold">{selfMute ? "Desligado" : "Ligado"}</p>
                    </div>
                  </button>

                  <button
                    onClick={() => setSelfDeaf(!selfDeaf)}
                    disabled={!activeToken}
                    className={cn(
                      "flex items-center gap-4 p-5 rounded-2xl border transition-all hover:scale-[1.02] active:scale-[0.98]",
                      selfDeaf ? "border-yellow-500/20 bg-yellow-500/5 text-yellow-500" : "border-green-500/20 bg-green-500/5 text-green-500"
                    )}
                  >
                    <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center", selfDeaf ? "bg-yellow-500/10" : "bg-green-500/10")}>
                      {selfDeaf ? <EarOff size={20} /> : <Ear size={20} />}
                    </div>
                    <div className="text-left">
                      <p className="text-[11px] font-black uppercase tracking-widest opacity-40">Áudio</p>
                      <p className="text-sm font-bold">{selfDeaf ? "Desligado" : "Ligado"}</p>
                    </div>
                  </button>
                </div>

                {error && (
                  <div className="flex items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/5 p-4">
                    <X size={18} className="shrink-0 text-red-400" />
                    <span className="text-[13px] font-medium text-red-400/80">{error}</span>
                  </div>
                )}

                <Button
                  onClick={handleStart}
                  disabled={starting || !activeToken || !channelId.trim()}
                  className="h-16 w-full bg-green-600 text-white font-bold text-[16px] rounded-2xl shadow-xl shadow-green-900/20 hover:shadow-green-900/40 hover:bg-green-700 hover:scale-[1.01] transition-all"
                >
                  {starting ? (
                    <Loader2 size={24} className="mr-3 animate-spin" />
                  ) : (
                    <Timer size={24} className="mr-3" />
                  )}
                  {starting ? "Iniciando..." : "Iniciar Sessão de Farm"}
                </Button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                <Info size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Informações</h3>
              <div className="mt-4 space-y-4">
                {[
                  { icon: <Cpu size={14} />, title: "Persistência", desc: "Continua ativo mesmo minimizado." },
                  { icon: <ShieldCheck size={14} />, title: "Anti-Detecção", desc: "Simulação de tráfego humano." },
                  { icon: <Layers size={14} />, title: "Multitarefa", desc: "Use outras funções livremente." },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="mt-0.5 text-primary/40">{item.icon}</div>
                    <div>
                      <p className="text-[11px] font-black uppercase tracking-wider text-foreground">{item.title}</p>
                      <p className="text-[11px] text-muted-foreground/60 leading-relaxed font-medium">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10 text-green-400 mb-4">
                <Zap size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Modo Silencioso</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                O farm opera totalmente em background via WebSocket, sem consumir processamento excessivo.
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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-green-500/20 bg-green-500/10">
              <Activity size={24} className="text-green-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Sessão Ativa</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Farmando horas no canal de voz.</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-green-500/20 bg-green-500/10 px-4 py-1.5 shadow-[0_0_15px_rgba(34,197,94,0.15)]">
            <div className="relative flex h-2 w-2">
              <div className="absolute inset-0 animate-ping rounded-full bg-green-500" />
              <div className="relative h-2 w-2 rounded-full bg-green-500 shadow-[0_0_5px_rgba(34,197,94,1)]" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-green-400">AO VIVO</span>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-8 relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
              
              <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
                <div className="relative">
                  <div className="h-24 w-24 rounded-[2.5rem] bg-secondary/40 overflow-hidden border-2 border-border/50 flex items-center justify-center shrink-0 shadow-2xl transition-transform duration-500 group-hover:scale-110">
                    {guildIcon ? (
                      <img src={guildIcon} alt={guildName} className="h-full w-full object-cover" />
                    ) : (
                      <Timer size={40} className="text-green-500/20" />
                    )}
                  </div>
                  <div className="absolute -bottom-1 -right-1 h-6 w-6 rounded-xl border-2 border-card bg-green-500 flex items-center justify-center animate-pulse shadow-lg">
                    <Radio size={12} className="text-white" />
                  </div>
                </div>

                <div className="flex-1 text-center md:text-left">
                  <h2 className="text-2xl font-black tracking-tighter text-foreground truncate max-w-sm">
                    {guildName || "Servidor Discord"}
                  </h2>
                  <p className="mt-2 text-sm text-green-400/80 font-bold flex items-center justify-center md:justify-start gap-2 uppercase tracking-widest text-[11px]">
                    <Zap size={12} className="animate-bounce" /> {channelName || "Canal de Voz"}
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center md:justify-start gap-2">
                    <div className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-border/20 bg-secondary/30 text-muted-foreground">
                      STATUS: {isMuted ? "MUTADO" : "FALANDO"}
                    </div>
                  </div>
                </div>

                <div className="text-center md:text-right flex flex-col items-center md:items-end p-6 rounded-3xl bg-secondary/10 border border-border/20">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-2">Cronômetro</p>
                  <div className="text-4xl font-black tabular-nums text-foreground tracking-tighter flex items-baseline gap-1">
                    {fmt(elapsed)}
                  </div>
                  <p className="mt-1 text-[11px] font-bold text-green-400/60 uppercase">{fmtWords(elapsed)}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <button
                onClick={handleToggleMute}
                className={cn(
                  "p-6 rounded-3xl border transition-all hover:scale-[1.03] active:scale-[0.97] group flex flex-col items-center gap-3",
                  isMuted ? "border-yellow-500/20 bg-yellow-500/5 text-yellow-500 shadow-lg shadow-yellow-900/5" : "border-border/30 bg-card/40 text-muted-foreground"
                )}
              >
                <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110", isMuted ? "bg-yellow-500/20 shadow-xl" : "bg-secondary/40")}>
                  {isMuted ? <MicOff size={22} /> : <Mic size={22} />}
                </div>
                <span className="text-[11px] font-black uppercase tracking-widest">Microfone</span>
              </button>

              <button
                onClick={handleToggleDeaf}
                className={cn(
                  "p-6 rounded-3xl border transition-all hover:scale-[1.03] active:scale-[0.97] group flex flex-col items-center gap-3",
                  isDeaf ? "border-yellow-500/20 bg-yellow-500/5 text-yellow-500 shadow-lg shadow-yellow-900/5" : "border-border/30 bg-card/40 text-muted-foreground"
                )}
              >
                <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110", isDeaf ? "bg-yellow-500/20 shadow-xl" : "bg-secondary/40")}>
                  {isDeaf ? <EarOff size={22} /> : <Ear size={22} />}
                </div>
                <span className="text-[11px] font-black uppercase tracking-widest">Áudio</span>
              </button>

              <button
                onClick={handleStop}
                className="p-6 rounded-3xl border border-red-500/20 bg-red-500/5 text-red-500 transition-all hover:scale-[1.03] active:scale-[0.97] group flex flex-col items-center gap-3 hover:bg-red-500/10 shadow-lg shadow-red-900/5"
              >
                <div className="h-12 w-12 rounded-2xl bg-red-500/20 flex items-center justify-center transition-transform group-hover:scale-110 shadow-xl shadow-red-500/20">
                  <StopCircle size={22} />
                </div>
                <span className="text-[11px] font-black uppercase tracking-widest">Encerrar</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6 shadow-xl">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  <Users size={18} />
                </div>
                <div>
                  <h3 className="text-[14px] font-bold text-foreground">Call Hub</h3>
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30">{members.size} Membros</p>
                </div>
                {members.size > 0 && <div className="ml-auto h-2 w-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,1)]" />}
              </div>

              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {members.size === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 gap-3 opacity-30">
                    <div className="h-14 w-14 rounded-full border-2 border-dashed border-muted-foreground/30 flex items-center justify-center animate-spin-slow">
                      <Users size={24} />
                    </div>
                    <p className="text-[10px] font-black uppercase tracking-tighter">Aguardando...</p>
                  </div>
                ) : (
                  Array.from(members.values()).map((user, i) => (
                    <div
                      key={user.userId}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-secondary/10 border border-border/20 hover:bg-secondary/20 transition-all duration-300 animate-in slide-in-from-right-2"
                      style={{ animationDelay: `${i * 100}ms` }}
                    >
                      <div className="relative">
                        {user.avatar ? (
                          <img src={user.avatar} className="h-9 w-9 rounded-xl object-cover border border-border/30" />
                        ) : (
                          <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-black">
                            {user.username[0].toUpperCase()}
                          </div>
                        )}
                        <div className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full bg-green-500 border-2 border-card" />
                      </div>
                      <span className="text-[12px] font-bold text-foreground/90 truncate">{user.username}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-9 w-9 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-400">
                  <TrendingUp size={18} />
                </div>
                <h3 className="text-[14px] font-bold text-foreground uppercase tracking-tight">Estatísticas</h3>
              </div>
              <div className="space-y-4">
                {[
                  { label: "Uptime", value: fmt(elapsed), color: "text-foreground" },
                  { label: "Média Membros", value: members.size, color: "text-green-400" },
                  { label: "Consumo API", value: "Muito Baixo", color: "text-blue-400" },
                ].map((stat, i) => (
                  <div key={i} className="flex items-center justify-between group">
                    <span className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/30 group-hover:text-muted-foreground/50 transition-colors">{stat.label}</span>
                    <span className={cn("text-[13px] font-black tabular-nums", stat.color)}>{stat.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (phase === "completed") {
    return (
      <div className="home-fade-in space-y-6">
        <div className="rounded-[3rem] border border-emerald-500/20 bg-emerald-500/5 p-16 text-center shadow-2xl">
          <div className="relative mx-auto w-fit mb-8">
            <div className="absolute -inset-6 rounded-full bg-emerald-500/10 blur-3xl animate-pulse" />
            <div className="relative flex h-28 w-28 items-center justify-center rounded-[2.5rem] bg-emerald-500 text-white shadow-2xl shadow-emerald-500/40 rotate-12">
              <CheckCircle2 size={56} />
            </div>
          </div>
          
          <h2 className="text-4xl font-black tracking-tighter text-foreground">Sessão Encerrada</h2>
          <p className="mt-3 text-lg text-muted-foreground/60 font-medium max-w-xl mx-auto leading-relaxed">
            Seu tempo foi registrado com sucesso. Você farmou um total de <span className="text-emerald-400 font-black tabular-nums">{fmtWords(elapsed)}</span>.
          </p>

          <div className="mt-12 grid grid-cols-2 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-2">Tempo Total</p>
              <p className="text-3xl font-black text-foreground tabular-nums">{fmt(elapsed)}</p>
            </div>
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-2">Servidor</p>
              <p className="text-lg font-black text-foreground truncate">{guildName || "Discord"}</p>
            </div>
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-2">Data</p>
              <p className="text-lg font-black text-foreground uppercase">{new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</p>
            </div>
          </div>

          <div className="mt-12">
            <Button onClick={handleReset} className="h-16 px-12 bg-primary text-primary-foreground font-black text-[17px] rounded-2xl shadow-xl shadow-primary/20 hover:scale-[1.02] transition-all">
              <RotateCcw size={22} className="mr-3" /> Iniciar Novo Farm
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="home-fade-in space-y-6">
      <div className="rounded-[3rem] border border-red-500/20 bg-red-500/5 p-16 text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-[2.5rem] bg-red-500/10 text-red-400 mx-auto mb-8 shadow-inner shadow-red-500/20">
          <AlertTriangle size={56} />
        </div>
        <h2 className="text-3xl font-black tracking-tight text-foreground mb-3">Erro na Conexão</h2>
        <div className="max-w-lg mx-auto p-5 rounded-3xl bg-red-500/10 border border-red-500/20 shadow-xl">
          <p className="text-[14px] text-red-400 font-bold leading-relaxed">{error}</p>
        </div>
        <Button onClick={handleReset} className="mt-10 h-14 px-12 bg-primary text-primary-foreground font-bold rounded-2xl shadow-xl shadow-primary/20">
          Tentar Reestabelecer
        </Button>
      </div>
    </div>
  )
}

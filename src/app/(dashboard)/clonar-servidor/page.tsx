

import { useState, useEffect, useRef } from "react"
import {
  Copy,
  Loader2,
  Play,
  CheckCircle2,
  AlertTriangle,
  X,
  RotateCcw,
  ArrowRight,
  Settings2,
  Zap,
  Activity,
  Clock,
  TrendingUp,
  ShieldAlert,
  Ban,
  Monitor,
  Server,
  Layers,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { GuildPicker } from "@/components/guild-picker"
import { useTokens } from "@/hooks/use-tokens"
import { api } from "@/lib/api-client"
import { useWSEvent } from "@/hooks/use-websocket"
import { ws } from "@/lib/ws-client"
import { cn } from "@/lib/utils"
import type { WSToolProgress, WSToolCompleted, WSToolError } from "@/types/websocket"

type Phase = "idle" | "running" | "completed" | "error"

export default function PaginaClonarServidor() {
  const { activeToken } = useTokens()
  const [sourceGuildId, setSourceGuildId] = useState("")
  const [targetGuildId, setTargetGuildId] = useState("")
  const [starting, setStarting] = useState(false)

  const [taskId, setTaskId] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>("idle")
  const [progress, setProgress] = useState(0)
  const [total, setTotal] = useState(0)
  const [error, setError] = useState("")
  const [statusMessage, setStatusMessage] = useState("")
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const startTimeRef = useRef<number>(0)
  const [sourceGuildName, setSourceGuildName] = useState("")
  const [sourceGuildIcon, setSourceGuildIcon] = useState<string | null>(null)
  const [targetGuildName, setTargetGuildName] = useState("")
  const [targetGuildIcon, setTargetGuildIcon] = useState<string | null>(null)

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
    api.getRunningTasks().then(res => {
      const tasks = (res.data || []) as any[]
      const running = tasks.find((t: any) => t.tool === 'clonar-servidor')
      if (running) {
        setTaskId(running.id)
        setProgress(running.progress ?? 0)
        setTotal(running.total ?? 0)
        startTimeRef.current = new Date(running.startedAt).getTime()
        setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000))
        setSourceGuildName(running.config?.sourceGuildName || '')
        setSourceGuildIcon(running.config?.sourceGuildIcon || null)
        setTargetGuildName(running.config?.targetGuildName || '')
        setTargetGuildIcon(running.config?.targetGuildIcon || null)
        if (running.lastMessage) setStatusMessage(running.lastMessage)
        setPhase('running')
      }
    }).catch(() => {})
  }, [])

  const handleStart = async () => {
    if (!activeToken || !sourceGuildId.trim() || !targetGuildId.trim()) return
    setStarting(true)
    setError("")
    try {
      const res = await api.runTool("clonar-servidor", {
        tokenId: activeToken.id,
        sourceGuildId: sourceGuildId.trim(),
        targetGuildId: targetGuildId.trim(),
      })
      const data = res.data as { taskId: string; sourceGuild: { id: string; name: string; icon: string | null }; targetGuild: { id: string; name: string; icon: string | null } }
      setTaskId(data.taskId)
      setSourceGuildName(data.sourceGuild.name)
      setSourceGuildIcon(data.sourceGuild.icon)
      setTargetGuildName(data.targetGuild.name)
      setTargetGuildIcon(data.targetGuild.icon)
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
    setSourceGuildName("")
    setSourceGuildIcon(null)
    setTargetGuildName("")
    setTargetGuildIcon(null)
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
              <Copy size={24} className="text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Clonar Servidor</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Replique a estrutura completa de um servidor em segundos.</p>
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
              <p className="text-[12px] text-yellow-400/60 font-medium">Conecte uma conta antes de iniciar a clonagem.</p>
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
                  <h2 className="text-[15px] font-bold text-foreground">Configuração de Fluxo</h2>
                  <p className="text-[11px] text-muted-foreground/40 font-medium">Defina a origem e o destino da cópia.</p>
                </div>
              </div>

              <div className="space-y-8">
                <div className="grid gap-6 md:grid-cols-1">
                  <div className="space-y-3">
                    <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                      Servidor Origem (Fonte)
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                        <Server size={18} />
                      </div>
                      <Input
                        placeholder="ID do servidor origem..."
                        value={sourceGuildId}
                        onChange={(e) => setSourceGuildId(e.target.value)}
                        className="h-12 pl-12 pr-12 border-border/30 bg-secondary/30 rounded-xl focus:ring-primary/20 font-mono text-[13px]"
                        disabled={!activeToken}
                      />
                      <div className="absolute inset-y-0 right-2 flex items-center">
                        <GuildPicker onSelect={setSourceGuildId} disabled={!activeToken} embedded />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-center -my-2 relative z-10">
                    <div className="h-10 w-10 rounded-xl bg-card border border-border/40 flex items-center justify-center shadow-lg text-muted-foreground/30">
                      <ArrowRight size={20} className="rotate-90 md:rotate-0" />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                      Servidor Destino (Receptor)
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                        <Monitor size={18} />
                      </div>
                      <Input
                        placeholder="ID do servidor destino..."
                        value={targetGuildId}
                        onChange={(e) => setTargetGuildId(e.target.value)}
                        className="h-12 pl-12 pr-12 border-border/30 bg-secondary/30 rounded-xl focus:ring-primary/20 font-mono text-[13px]"
                        disabled={!activeToken}
                      />
                      <div className="absolute inset-y-0 right-2 flex items-center">
                        <GuildPicker onSelect={setTargetGuildId} disabled={!activeToken} embedded />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl border border-yellow-500/20 bg-yellow-500/5">
                  <div className="flex items-center gap-3">
                    <ShieldAlert size={18} className="shrink-0 text-yellow-500" />
                    <p className="text-[12px] text-yellow-500 font-medium leading-relaxed">
                      <strong>Aviso:</strong> Canais, cargos e emojis existentes no destino serão <strong>substituídos</strong> pela nova estrutura.
                    </p>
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
                  disabled={starting || !activeToken || !sourceGuildId.trim() || !targetGuildId.trim()}
                  className="h-16 w-full bg-primary text-primary-foreground font-bold text-[16px] rounded-2xl shadow-xl shadow-primary/10 hover:shadow-primary/20 hover:scale-[1.01] transition-all"
                >
                  {starting ? (
                    <Loader2 size={24} className="mr-3 animate-spin" />
                  ) : (
                    <Copy size={24} className="mr-3" />
                  )}
                  {starting ? "Iniciando Clonagem..." : "Iniciar Cópia Completa"}
                </Button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                <Layers size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">O que será copiado?</h3>
              <ul className="mt-4 space-y-3">
                {[
                  "Hierarquia de Cargos",
                  "Categorias e Canais",
                  "Permissões Avançadas",
                  "Emojis e Stickers",
                  "Configurações do Servidor"
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3 text-[12px] text-muted-foreground/60 font-medium">
                    <div className="h-1.5 w-1.5 rounded-full bg-primary/40" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 mb-4">
                <Zap size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Modo Turbo</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                Algoritmo otimizado para criar centenas de canais e cargos em poucos segundos sem causar interrupções.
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
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Clonagem Ativa</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Sincronizando estruturas entre servidores.</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-12 rounded-3xl border border-border/30 bg-card/40 p-8 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none" />
            
            <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
              <div className="flex items-center gap-6">
                <div className="h-20 w-20 rounded-2xl bg-secondary/40 overflow-hidden border-2 border-border/50 flex items-center justify-center shrink-0 shadow-2xl">
                  {sourceGuildIcon ? (
                    <img src={sourceGuildIcon} alt={sourceGuildName} className="h-full w-full object-cover" />
                  ) : (
                    <Copy size={32} className="text-primary/40" />
                  )}
                </div>
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary animate-pulse">
                  <ArrowRight size={20} />
                </div>
                <div className="h-20 w-20 rounded-2xl bg-secondary/40 overflow-hidden border-2 border-border/50 flex items-center justify-center shrink-0 shadow-2xl">
                  {targetGuildIcon ? (
                    <img src={targetGuildIcon} alt={targetGuildName} className="h-full w-full object-cover" />
                  ) : (
                    <Copy size={32} className="text-primary/40" />
                  )}
                </div>
              </div>

              <div className="flex-1 text-center md:text-left">
                <h2 className="text-2xl font-black tracking-tight text-foreground truncate max-w-md">
                  {targetGuildName || "Servidor Destino"}
                </h2>
                <div className="mt-3 flex flex-wrap justify-center md:justify-start gap-2">
                  <div className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-blue-500/20 bg-blue-500/10 text-blue-400">
                    SINCRO {pct}%
                  </div>
                  <div className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-border/20 bg-secondary/30 text-muted-foreground">
                    ORIGEM: {sourceGuildName || "DESCONHECIDO"}
                  </div>
                </div>
              </div>

              <div className="text-center md:text-right flex flex-col items-center md:items-end">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-1">Tempo de Cópia</p>
                <div className="flex items-center gap-2 text-3xl font-black tabular-nums text-foreground">
                  <Clock size={20} className="text-muted-foreground/20" />
                  {fmt(elapsedSeconds)}
                </div>
              </div>
            </div>

            <div className="mt-12 space-y-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[13px] font-bold text-foreground">Progresso da Estrutura</span>
                <span className="text-[13px] font-black tabular-nums text-primary">{pct}%</span>
              </div>
              <div className="h-5 rounded-full bg-secondary/40 overflow-hidden border border-border/20 p-1">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out bg-primary shadow-[0_0_15px_rgba(var(--primary-rgb),0.5)]"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 bg-primary" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                </span>
                <p className="text-[12px] font-bold text-foreground/80 truncate">{statusMessage || "Iniciando clonagem..."}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <Layers size={12} />
                Etapa
              </div>
              <div className="text-2xl font-black tabular-nums text-foreground">{progress}<span className="text-sm text-muted-foreground/30 ml-1">/{total > 0 ? total : '?'}</span></div>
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
                Ação
              </div>
              <div className="text-lg font-black tracking-widest uppercase text-primary">Sincronizando</div>
            </div>
          </div>

          <div className="lg:col-span-12">
            <Button
              onClick={handleCancel}
              variant="outline"
              className="h-14 w-full border-red-500/20 bg-red-500/5 text-red-400 font-bold hover:bg-red-500/10 transition-all rounded-2xl"
            >
              <Ban size={20} className="mr-3" /> Interromper Clonagem
            </Button>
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
            <div className="relative flex h-28 w-28 items-center justify-center rounded-[2rem] bg-emerald-500 text-white shadow-2xl shadow-emerald-500/40 rotate-6 transition-transform hover:rotate-0 duration-500">
              <CheckCircle2 size={56} />
            </div>
          </div>
          
          <h2 className="text-4xl font-black tracking-tighter text-foreground">Servidor Clonado!</h2>
          <p className="mt-3 text-lg text-muted-foreground/60 font-medium max-w-xl mx-auto leading-relaxed">
            A estrutura foi replicada com sucesso. Verifique o servidor destino para ver as alterações.
          </p>

          <div className="mt-12 grid grid-cols-2 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6 group transition-all hover:bg-card">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-2 group-hover:text-emerald-400">Etapas Concluídas</p>
              <p className="text-3xl font-black text-foreground tabular-nums">{total}</p>
            </div>
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6 group transition-all hover:bg-card">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-2 group-hover:text-emerald-400">Tempo de Cópia</p>
              <p className="text-3xl font-black text-foreground tabular-nums">{fmt(elapsedSeconds)}</p>
            </div>
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6 group transition-all hover:bg-card">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-2 group-hover:text-emerald-400">Erros de API</p>
              <p className="text-3xl font-black text-emerald-500 tabular-nums">0</p>
            </div>
          </div>

          <div className="mt-12">
            <Button onClick={handleReset} className="h-16 px-12 bg-primary text-primary-foreground font-black text-[17px] rounded-2xl shadow-xl shadow-primary/20 hover:scale-[1.02] transition-all">
              <RotateCcw size={22} className="mr-3" /> Voltar ao Início
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Error View
  return (
    <div className="home-fade-in space-y-6">
      <div className="rounded-[3rem] border border-red-500/20 bg-red-500/5 p-16 text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-[2rem] bg-red-500/10 text-red-400 mx-auto mb-8 shadow-inner">
          <AlertTriangle size={56} />
        </div>
        <h2 className="text-3xl font-black tracking-tight text-foreground mb-3">Falha na Sincronização</h2>
        <div className="max-w-lg mx-auto p-5 rounded-2xl bg-red-500/10 border border-red-500/20">
          <p className="text-[14px] text-red-400 font-bold leading-relaxed">{error}</p>
        </div>
        <Button onClick={handleReset} className="mt-10 h-14 px-12 bg-primary text-primary-foreground font-bold rounded-2xl shadow-xl shadow-primary/20">
          Ajustar e Tentar Novamente
        </Button>
      </div>
    </div>
  )
}

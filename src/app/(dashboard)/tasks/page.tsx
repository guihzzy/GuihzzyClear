
import { useState, useEffect, useCallback } from "react"
import {
  ListTodo,
  Loader2,
  StopCircle,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Pause,
  XCircle,
  RefreshCw,
  Timer,
  Link2,
  Shield,
  Copy,
  Trash,
  UserMinus,
  LogOut,
  PhoneOff,
  Image,
  Package,
  Terminal,
  MoveRight,
  MicOff,
  VolumeX,
  Users,
  Activity,
  Zap,
  CheckCheck,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api-client"
import { useWSEvent } from "@/hooks/use-websocket"
import type { ToolTask } from "@/types/tools"
import type { WSToolProgress, WSToolCompleted, WSToolError } from "@/types/websocket"

/* ─── Tool metadata ──────────────────────────────────────────────────────── */

const TOOL_META: Record<string, { name: string; icon: React.ReactNode; color: string; bg: string }> = {
  "limpar-dm":          { name: "Limpar DM",          icon: <Trash size={15} />,    color: "text-red-400",     bg: "bg-red-500/10" },
  "limpar-dms-abertas": { name: "Limpar DMs Abertas",  icon: <Trash size={15} />,    color: "text-red-400",     bg: "bg-red-500/10" },
  "limpar-package":     { name: "Limpar Package",      icon: <Package size={15} />,  color: "text-orange-400",  bg: "bg-orange-500/10" },
  "fechar-dms":         { name: "Fechar DMs",          icon: <PhoneOff size={15} />, color: "text-yellow-400",  bg: "bg-yellow-500/10" },
  "remover-amigos":     { name: "Remover Amigos",      icon: <UserMinus size={15} />,color: "text-pink-400",    bg: "bg-pink-500/10" },
  "remover-servidores": { name: "Sair de Servidores",  icon: <LogOut size={15} />,   color: "text-purple-400",  bg: "bg-purple-500/10" },
  "clonar-servidor":    { name: "Clonar Servidor",     icon: <Copy size={15} />,     color: "text-primary",     bg: "bg-primary/10" },
  "scraper-icons":      { name: "Scraper Ícones",      icon: <Image size={15} />,    color: "text-cyan-400",    bg: "bg-cyan-500/10" },
  "backup":             { name: "Backup",              icon: <Package size={15} />,  color: "text-blue-400",    bg: "bg-blue-500/10" },
  "prefix-commands":    { name: "Prefix Commands",     icon: <Terminal size={15} />, color: "text-zinc-400",    bg: "bg-zinc-500/10" },
}

const CALL_UTILS_META: Record<string, { name: string; icon: React.ReactNode; color: string; bg: string }> = {
  "farm-hours":     { name: "Farm Call",          icon: <Timer size={15} />,    color: "text-green-400",   bg: "bg-green-500/10" },
  "elevator":       { name: "Elevador",           icon: <MoveRight size={15} />,color: "text-amber-400",   bg: "bg-amber-500/10" },
  "leash":          { name: "Coleira",            icon: <Link2 size={15} />,    color: "text-indigo-400",  bg: "bg-indigo-500/10" },
  "protect":        { name: "Proteger User",      icon: <Shield size={15} />,   color: "text-emerald-400", bg: "bg-emerald-500/10" },
  "disconnect-all": { name: "Desconectar Call",   icon: <PhoneOff size={15} />, color: "text-red-400",     bg: "bg-red-500/10" },
  "move-members":   { name: "Mover Call",         icon: <MoveRight size={15} />,color: "text-blue-400",    bg: "bg-blue-500/10" },
  "mute-all":       { name: "Mutar Call",         icon: <MicOff size={15} />,   color: "text-yellow-400",  bg: "bg-yellow-500/10" },
  "unmute-all":     { name: "Desmutar Call",      icon: <MicOff size={15} />,   color: "text-green-400",   bg: "bg-green-500/10" },
  "deafen-all":     { name: "Ensurdecer Call",    icon: <VolumeX size={15} />,  color: "text-orange-400",  bg: "bg-orange-500/10" },
  "undeafen-all":   { name: "Desensurdecer Call", icon: <VolumeX size={15} />,  color: "text-green-400",   bg: "bg-green-500/10" },
  "list-members":   { name: "Listar Call",        icon: <Users size={15} />,    color: "text-cyan-400",    bg: "bg-cyan-500/10" },
}

function getToolMeta(task: ToolTask) {
  if (task.tool === "call-utils") {
    const sub = (task.config as any)?.subAction || (task.config as any)?.action
    return CALL_UTILS_META[sub] || { name: "Call Utils", icon: <PhoneOff size={15} />, color: "text-zinc-400", bg: "bg-zinc-500/10" }
  }
  return TOOL_META[task.tool] || { name: task.tool, icon: <ListTodo size={15} />, color: "text-zinc-400", bg: "bg-zinc-500/10" }
}

function getGuildInfo(task: ToolTask): { name?: string; icon?: string | null } | null {
  const cfg = task.config as any
  if (cfg?.guildName) return { name: cfg.guildName, icon: cfg.guildIcon }
  if (cfg?.sourceGuildName) return { name: cfg.sourceGuildName, icon: cfg.sourceGuildIcon }
  return null
}

function getStatusBadge(status: string) {
  switch (status) {
    case "running":   return { label: "Rodando",   icon: <Loader2 size={10} className="animate-spin" />, cls: "bg-green-500/10 text-green-400 border-green-500/20" }
    case "paused":    return { label: "Pausado",   icon: <Pause size={10} />,        cls: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20" }
    case "completed": return { label: "Concluído", icon: <CheckCircle2 size={10} />, cls: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" }
    case "error":     return { label: "Erro",      icon: <AlertTriangle size={10} />,cls: "bg-red-500/10 text-red-400 border-red-500/20" }
    case "cancelled": return { label: "Cancelado", icon: <XCircle size={10} />,      cls: "bg-secondary text-muted-foreground border-border/40" }
    default:          return { label: "Idle",      icon: <Clock size={10} />,        cls: "bg-secondary text-muted-foreground border-border/40" }
  }
}

function formatElapsed(startedAt: string, completedAt?: string) {
  const start = new Date(startedAt).getTime()
  const end = completedAt ? new Date(completedAt).getTime() : Date.now()
  const s = Math.floor((end - start) / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}h ${m}m ${sec}s`
  if (m > 0) return `${m}m ${sec}s`
  return `${sec}s`
}

function getLastMessage(task: ToolTask): string | null {
  if (task.results?.length) return task.results[task.results.length - 1].message
  return null
}

type Filter = "all" | "running" | "completed" | "error"

/* ─── Stat card ──────────────────────────────────────────────────────────── */
function StatCard({
  label, value, icon, color, bg, active, onClick, delay,
}: {
  label: string; value: number; icon: React.ReactNode
  color: string; bg: string; active: boolean; onClick: () => void; delay: number
}) {
  return (
    <button
      onClick={onClick}
      style={{ animationDelay: `${delay}s` }}
      className={`cfg-fade-in cfg-opt-btn relative flex flex-col gap-3 rounded-xl border p-4 text-left transition-all duration-200 ${
        active
          ? "border-primary/40 bg-primary/5 shadow-[0_0_0_1px_hsl(var(--primary)/0.15)]"
          : "border-border/40 bg-card/40 hover:border-border/70 hover:bg-card/60"
      }`}
    >
      {active && <span className="absolute right-3 top-3 h-1.5 w-1.5 rounded-full bg-primary" />}
      <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${bg} ${color}`}>
        {icon}
      </div>
      <div>
        <p className={`text-2xl font-bold tabular-nums ${color}`}>{value}</p>
        <p className="text-[11px] text-muted-foreground">{label}</p>
      </div>
    </button>
  )
}

/* ─── Task card ──────────────────────────────────────────────────────────── */
function TaskCard({
  task, cancelling, onCancel, index,
}: {
  task: ToolTask; cancelling: boolean; onCancel: () => void; index: number
}) {
  const meta = getToolMeta(task)
  const badge = getStatusBadge(task.status)
  const guild = getGuildInfo(task)
  const pct = task.total > 0 ? Math.round((task.progress / task.total) * 100) : 0
  const lastMsg = getLastMessage(task)
  const isActive = task.status === "running" || task.status === "paused"
  const cfg = task.config as any

  return (
    <div
      className="farm-member-enter rounded-xl border bg-card/40 overflow-hidden transition-all duration-300 hover:bg-card/60"
      style={{
        animationDelay: `${index * 0.05}s`,
        borderColor: isActive ? "hsl(var(--primary)/0.25)" : "hsl(var(--border)/0.4)",
      }}
    >
      {/* Active top accent */}
      {isActive && (
        <div className="h-[2px] w-full bg-gradient-to-r from-primary/60 via-primary/30 to-transparent" />
      )}

      <div className="p-4">
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className="relative shrink-0">
            {guild?.icon ? (
              <div className="h-10 w-10 rounded-xl overflow-hidden border border-border/40 bg-secondary/40">
                <img src={guild.icon} alt={guild.name} className="h-full w-full object-cover" />
              </div>
            ) : (
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${meta.bg} ${meta.color}`}>
                {meta.icon}
              </div>
            )}
            {isActive && (
              <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card bg-green-500 animate-pulse" />
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            {/* Title row */}
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-sm font-semibold text-foreground">{meta.name}</span>
              <span className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${badge.cls}`}>
                {badge.icon} {badge.label}
              </span>
            </div>

            {/* Guild */}
            {guild?.name && (
              <p className="text-xs text-muted-foreground mb-1">{guild.name}</p>
            )}

            {/* Channel */}
            {cfg?.channelName && (
              <p className="text-xs text-muted-foreground/70 mb-1">Canal: {cfg.channelName}</p>
            )}

            {/* Targets */}
            {cfg?.usernames && (
              <p className="text-xs text-muted-foreground/70 mb-1 truncate">
                Alvos: {(cfg.usernames as string[]).join(", ")}
              </p>
            )}

            {/* Progress bar */}
            {isActive && task.total > 0 && (
              <div className="mt-2 mb-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] text-muted-foreground tabular-nums">{task.progress}/{task.total}</span>
                  <span className="text-[10px] font-medium text-primary tabular-nums">{pct}%</span>
                </div>
                <div className="h-1 w-full rounded-full bg-secondary/60 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Last message */}
            {lastMsg && (
              <p className="text-[11px] text-muted-foreground/60 truncate mt-1">{lastMsg}</p>
            )}

            {/* Error */}
            {task.error && (
              <p className="text-[11px] text-red-400/80 mt-1 flex items-center gap-1">
                <AlertTriangle size={10} /> {task.error}
              </p>
            )}

            {/* Footer meta */}
            <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground/50">
              <span className="flex items-center gap-1">
                <Clock size={9} />
                {formatElapsed(task.startedAt, task.completedAt)}
              </span>
              <span className="font-mono">{task.id.slice(0, 8)}</span>
            </div>
          </div>

          {/* Cancel button */}
          {isActive && (
            <div className="shrink-0">
              <button
                onClick={onCancel}
                disabled={cancelling}
                className="flex items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-1.5 text-xs font-medium text-red-400 transition-all duration-200 hover:bg-red-500/10 hover:border-red-500/40 hover:scale-[1.02] active:scale-[0.97] disabled:opacity-50"
              >
                {cancelling
                  ? <Loader2 size={12} className="animate-spin" />
                  : <StopCircle size={12} />
                }
                Cancelar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ─── Main page ──────────────────────────────────────────────────────────── */
export default function PaginaTasks() {
  const [tasks, setTasks] = useState<ToolTask[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<Filter>("all")
  const [cancelling, setCancelling] = useState<Set<string>>(new Set())
  const [refreshing, setRefreshing] = useState(false)

  const fetchTasks = useCallback(async () => {
    try {
      const res = await api.getTasks()
      setTasks(((res as any).data || []) as ToolTask[])
    } catch {} finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  // Tick for elapsed timers
  const [, setTick] = useState(0)
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 1000)
    return () => clearInterval(interval)
  }, [])

  useWSEvent<WSToolProgress>("tool:progress", (data) => {
    setTasks((prev) => {
      const exists = prev.find((t) => t.id === data.taskId)
      if (!exists) { fetchTasks(); return prev }
      return prev.map((t) =>
        t.id === data.taskId
          ? {
              ...t,
              progress: data.progress,
              total: data.total,
              status: "running" as const,
              results: data.message
                ? [...(t.results || []), { timestamp: new Date().toISOString(), success: true, message: data.message }]
                : t.results,
            }
          : t
      )
    })
  })

  useWSEvent<WSToolCompleted>("tool:completed", (data) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === data.taskId
          ? { ...t, status: "completed" as const, completedAt: new Date().toISOString(), results: data.results || t.results }
          : t
      )
    )
  })

  useWSEvent<WSToolError>("tool:error", (data) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === data.taskId
          ? { ...t, status: "error" as const, error: data.error, completedAt: new Date().toISOString() }
          : t
      )
    )
  })

  const handleCancel = async (taskId: string) => {
    setCancelling((prev) => new Set(prev).add(taskId))
    try {
      await api.cancelTask(taskId)
      setTasks((prev) =>
        prev.map((t) => t.id === taskId ? { ...t, status: "cancelled" as const, completedAt: new Date().toISOString() } : t)
      )
    } catch {}
    setCancelling((prev) => { const n = new Set(prev); n.delete(taskId); return n })
  }

  const handleClearCompleted = async () => {
    try {
      await api.clearCompletedTasks()
      setTasks((prev) => prev.filter((t) => ["running", "paused", "idle"].includes(t.status)))
    } catch {}
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchTasks()
    setRefreshing(false)
  }

  const filtered = tasks
    .filter((t) => {
      if (filter === "running")   return t.status === "running" || t.status === "paused"
      if (filter === "completed") return t.status === "completed"
      if (filter === "error")     return t.status === "error" || t.status === "cancelled"
      return true
    })
    .sort((a, b) => {
      const order: Record<string, number> = { running: 0, paused: 1, idle: 2, error: 3, cancelled: 4, completed: 5 }
      const diff = (order[a.status] ?? 9) - (order[b.status] ?? 9)
      if (diff !== 0) return diff
      return new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
    })

  const runningCount  = tasks.filter((t) => t.status === "running" || t.status === "paused").length
  const completedCount = tasks.filter((t) => t.status === "completed").length
  const errorCount    = tasks.filter((t) => t.status === "error" || t.status === "cancelled").length

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="home-fade-in home-stagger-1 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Tasks</h1>
          <p className="text-sm text-muted-foreground">
            {runningCount > 0
              ? `${runningCount} tarefa${runningCount > 1 ? "s" : ""} em execução`
              : "Nenhuma tarefa em execução"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 rounded-lg border border-border/40 bg-card/40 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all duration-200 hover:border-border/70 hover:text-foreground hover:scale-[1.02] active:scale-[0.97] disabled:opacity-50"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            Atualizar
          </button>
          {(completedCount > 0 || errorCount > 0) && (
            <button
              onClick={handleClearCompleted}
              className="flex items-center gap-1.5 rounded-lg border border-border/40 bg-card/40 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all duration-200 hover:border-border/70 hover:text-foreground hover:scale-[1.02] active:scale-[0.97]"
            >
              <Trash2 size={13} />
              Limpar finalizadas
            </button>
          )}
        </div>
      </div>

      {/* ── Stat cards ── */}
      <div className="home-fade-in home-stagger-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Total"      value={tasks.length}   icon={<ListTodo size={15} />}
          color="text-foreground" bg="bg-secondary/60"
          active={filter === "all"}       onClick={() => setFilter("all")}       delay={0.04}
        />
        <StatCard
          label="Rodando"    value={runningCount}   icon={<Activity size={15} />}
          color="text-green-400"  bg="bg-green-500/10"
          active={filter === "running"}   onClick={() => setFilter("running")}   delay={0.08}
        />
        <StatCard
          label="Concluídas" value={completedCount} icon={<CheckCheck size={15} />}
          color="text-emerald-400" bg="bg-emerald-500/10"
          active={filter === "completed"} onClick={() => setFilter("completed")} delay={0.12}
        />
        <StatCard
          label="Erros"      value={errorCount}     icon={<AlertTriangle size={15} />}
          color="text-red-400"    bg="bg-red-500/10"
          active={filter === "error"}     onClick={() => setFilter("error")}     delay={0.16}
        />
      </div>

      {/* ── Task list ── */}
      <div key={filter} className="cfg-panel-in">
        {filtered.length === 0 ? (
          <div className="cfg-fade-in flex flex-col items-center justify-center rounded-xl border border-dashed border-border/40 py-16 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary/40">
              <ListTodo size={20} className="text-muted-foreground/40" />
            </div>
            <p className="text-sm font-medium text-muted-foreground">
              {filter === "all" ? "Nenhuma tarefa registrada" : "Nenhuma tarefa neste filtro"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground/50">
              {filter === "all" ? "Execute uma ferramenta para ver as tasks aqui" : "Tente outro filtro"}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((task, i) => (
              <TaskCard
                key={task.id}
                task={task}
                index={i}
                cancelling={cancelling.has(task.id)}
                onCancel={() => handleCancel(task.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}


import { useEffect, useState, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import {
  Activity,
  Zap,
  Trash2,
  Copy,
  UserMinus,
  LogOut,
  PhoneOff,
  MoveRight,
  Timer,
  MicOff,
  VolumeX,
  Anchor,
  Shield,
  Image,
  Package,
  Gamepad2,
  Terminal,
  Settings,
  Archive,
  MessageSquare,
  BarChart3,
  Clock,
  ArrowRight,
  Sparkles,
  User,
  Bell,
  CheckCircle2,
  Server,
  PhoneCall,
  Wrench,
  ChevronRight,
  TrendingUp,
  Calendar,
  Rocket,
  MoreVertical,
  History,
  LayoutDashboard,
  Radio,
  ArrowUpRight,
  ChevronLeft,
  Search,
} from "lucide-react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Tooltip as RechartsTooltip } from "recharts"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useWebSocket } from "@/hooks/use-websocket"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { useTasks } from "@/hooks/use-tasks"
import { useTokens } from "@/hooks/use-tokens"
import { api } from "@/lib/api-client"
import type { ServerStatus } from "@/types/api"

interface ToolActionRecord {
  id: string
  type: string
  date: string
  duration: number
  details: Record<string, number | string>
}

interface CleanupRecord {
  id: string
  username: string
  userId: string
  avatarUrl: string | null
  messagesDeleted: number
  messagesScanned: number
  duration: number
  date: string
}

interface AnalyticsData {
  totalMessagesDeleted: number
  totalUsersCleanedUnique: number
  totalCleanups: number
  totalTimeSpent: number
  cleanups: CleanupRecord[]
  toolActions: ToolActionRecord[]
}

const NITRO_LEVELS = [
  { days: 30,   name: "Bronze",    img: "https://ik.imagekit.io/xys3wb0qo/badges/bronze.png" },
  { days: 90,   name: "Prata",     img: "https://ik.imagekit.io/xys3wb0qo/badges/silver.png" },
  { days: 180,  name: "Ouro",      img: "https://ik.imagekit.io/xys3wb0qo/badges/gold.png" },
  { days: 365,  name: "Platina",   img: "https://ik.imagekit.io/xys3wb0qo/badges/platinum.png" },
  { days: 730,  name: "Diamante",  img: "https://ik.imagekit.io/xys3wb0qo/badges/diamond.png" },
  { days: 1095, name: "Esmeralda", img: "https://ik.imagekit.io/xys3wb0qo/badges/emerald.png" },
  { days: 1825, name: "Rubi",      img: "https://ik.imagekit.io/xys3wb0qo/badges/ruby.png" },
  { days: 2190, name: "Opala",     img: "https://ik.imagekit.io/xys3wb0qo/badges/opal.png" },
]

function getNitroProgress(premiumSince: string) {
  const totalDays = Math.floor((Date.now() - new Date(premiumSince).getTime()) / 86400000)
  let currentIdx = -1
  let nextIdx = 0
  for (let i = 0; i < NITRO_LEVELS.length; i++) {
    if (totalDays >= NITRO_LEVELS[i].days) {
      currentIdx = i
      if (i + 1 < NITRO_LEVELS.length) nextIdx = i + 1
      else nextIdx = -1
    } else {
      nextIdx = i
      break
    }
  }
  const current = currentIdx >= 0 ? NITRO_LEVELS[currentIdx] : null
  const next = nextIdx >= 0 ? NITRO_LEVELS[nextIdx] : null
  const prevDays = current ? current.days : 0
  const nextDays = next ? next.days : prevDays
  const rangeProgress = next ? ((totalDays - prevDays) / (nextDays - prevDays)) * 100 : 100
  const daysToNext = next ? Math.max(0, nextDays - totalDays) : 0
  return { totalDays, current, next, currentIdx, progress: Math.min(100, Math.max(0, rangeProgress)), daysToNext }
}

const BOOST_LEVELS: Record<number, string> = {
  1:  "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost1.svg",
  2:  "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost2.svg",
  3:  "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost3.svg",
  6:  "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost4.svg",
  9:  "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost5.svg",
  12: "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost6.svg",
  15: "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost7.svg",
  18: "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost8.svg",
  24: "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost9.svg",
}
const BOOST_THRESHOLDS = [1, 2, 3, 6, 9, 12, 15, 18, 24]

function getBoostProgress(boostSince: string) {
  const now = Date.now()
  const start = new Date(boostSince).getTime()
  const monthsElapsed = (now - start) / (30.44 * 24 * 60 * 60 * 1000)
  let prevMonth = 1
  let nextMonth = 2
  for (const m of BOOST_THRESHOLDS) {
    if (monthsElapsed >= m) prevMonth = m
    else { nextMonth = m; break }
  }
  if (monthsElapsed >= 24) { prevMonth = 24; nextMonth = -1 }
  const currentImg = BOOST_LEVELS[prevMonth]
  const nextImg = nextMonth > 0 ? BOOST_LEVELS[nextMonth] : null
  const rangeDays = nextMonth > 0 ? (nextMonth - prevMonth) * 30.44 : 1
  const elapsed = monthsElapsed - prevMonth > 0 ? (monthsElapsed - prevMonth) * 30.44 : 0
  const progress = nextMonth > 0 ? Math.min(100, (elapsed / rangeDays) * 100) : 100
  const daysToNext = nextMonth > 0 ? Math.max(0, Math.ceil((nextMonth * 30.44 * 86400000 - (now - start)) / 86400000)) : 0
  return { prevMonth, nextMonth, currentImg, nextImg, progress, daysToNext, monthsElapsed: Math.floor(monthsElapsed) }
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  return `${h}h`
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return "agora"
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h`
  return `${Math.floor(hours / 24)}d`
}

const TOOL_LABELS: Record<string, string> = {
  'limpar-dm': 'Limpeza de DM',
  'limpar-dms-abertas': 'Limpar DMs',
  'limpar-package': 'Package',
  'backup': 'Backup',
  'clonar-servidor': 'Clonagem',
  'fechar-dms': 'Fechar DMs',
  'remover-amigos': 'Remover Amigos',
  'remover-servidores': 'Sair Servidores',
  'scraper-icons': 'Scraper',
  'call-utils': 'Call Utils',
  'prefix-commands': 'Prefix Cmds',
}

export default function PaginaInicial() {
  const navigate = useNavigate()
  const { connected } = useWebSocket()
  const { tasks, runningTasks } = useTasks()
  const { activeToken } = useTokens()
  const [status, setStatus] = useState<ServerStatus | null>(null)
  const [apiOnline, setApiOnline] = useState(false)
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)

  useEffect(() => {
    const fetchStatus = () => {
      api.getStatus().then((res) => {
        setStatus(res.data as ServerStatus)
        setApiOnline(true)
      }).catch(() => {
        setApiOnline(false)
      })
    }
    fetchStatus()
    const interval = setInterval(fetchStatus, 5000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    api.getAnalytics()
      .then((res) => setAnalytics(res.data as AnalyticsData))
      .catch(() => {})
  }, [])

  const statsData = useMemo(() => {
    if (!analytics) return null
    const toolActions = analytics.toolActions || []
    
    const recentActivity = [...analytics.cleanups.map(c => ({
      id: c.id,
      type: 'cleanup',
      label: `Limpeza: ${c.username}`,
      date: c.date,
      value: `${c.messagesDeleted} msgs`,
      color: 'text-emerald-400'
    })), ...toolActions.map(a => ({
      id: a.id,
      type: 'tool',
      label: TOOL_LABELS[a.type] || a.type,
      date: a.date,
      value: a.duration > 0 ? formatDuration(a.duration) : 'OK',
      color: 'text-primary'
    }))].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10)

    const chartData = []
    const now = new Date()
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(d.getDate() - i)
      const label = d.toLocaleDateString('pt-BR', { weekday: 'short' })
      const start = new Date(d.setHours(0,0,0,0)).getTime()
      const end = start + 86400000
      const count = [...analytics.cleanups, ...toolActions].filter(a => {
        const t = new Date(a.date).getTime()
        return t >= start && t < end
      }).length
      chartData.push({ name: label, value: count })
    }

    return { recentActivity, chartData }
  }, [analytics])

  const user = activeToken?.user
  const isOnline = apiOnline || connected

  return (
    <div className="h-full flex flex-col gap-5 animate-in fade-in duration-700 overflow-hidden">
      {/* ── Header Area (Compact) ── */}
      <div className="flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar className="h-12 w-12 border border-primary/20 shadow-xl relative">
              <AvatarImage src={activeToken?.avatarUrl} />
              <AvatarFallback className="bg-secondary/40 text-lg font-black">
                {user?.username?.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 border-2 border-background shadow-md" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-foreground flex items-center gap-2">
              Olá, {user?.global_name || user?.username || "Suíte"}
              {activeToken?.badges?.length > 0 && (
                <div className="flex items-center gap-1 bg-card/40 border border-border/30 px-1.5 py-0.5 rounded-lg backdrop-blur-md">
                  {activeToken.badges.slice(0, 3).map((badge) => (
                    <img key={badge.name} src={badge.url} className="h-3 w-3 drop-shadow-md" />
                  ))}
                </div>
              )}
            </h1>
            <p className="text-[11px] text-muted-foreground/40 font-bold uppercase tracking-widest">Painel de Controle • GuihzzyClear v1.5.8</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-xl border backdrop-blur-md font-black text-[9px] uppercase tracking-widest transition-all",
            isOnline ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-red-500/10 border-red-500/20 text-red-400"
          )}>
            <div className={cn("h-1 w-1 rounded-full", isOnline ? "bg-emerald-400 animate-pulse" : "bg-red-400")} />
            {isOnline ? "Online" : "Offline"}
          </div>
          <Button variant="outline" size="icon" className="rounded-xl h-9 w-9 border-border/30 bg-card/40 hover:bg-primary/10">
            <Bell size={16} />
          </Button>
          <Button variant="outline" size="icon" className="rounded-xl h-9 w-9 border-border/30 bg-card/40 hover:bg-primary/10" onClick={() => navigate("/configuracoes")}>
            <Settings size={16} />
          </Button>
        </div>
      </div>

      {/* ── Stat Grid (Very Compact) ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 shrink-0">
        {[
          { label: "Msgs Limpas", value: analytics?.totalMessagesDeleted || 0, icon: Trash2, color: "text-emerald-400", bg: "bg-emerald-400/10" },
          { label: "Ações Suite", value: (analytics?.totalCleanups || 0) + (analytics?.toolActions?.length || 0), icon: Zap, color: "text-primary", bg: "bg-primary/10" },
          { label: "Tasks Ativas", value: runningTasks.length, icon: Activity, color: "text-red-400", bg: "bg-red-400/10" },
          { label: "Uptime", value: formatDuration(analytics?.totalTimeSpent || 0), icon: Clock, color: "text-blue-400", bg: "bg-blue-400/10" },
        ].map((stat, i) => (
          <div key={i} className="flex items-center gap-4 rounded-2xl border border-border/20 bg-card/30 p-3 backdrop-blur-md">
            <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", stat.bg)}>
              <stat.icon size={16} className={stat.color} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-black text-muted-foreground/30 uppercase tracking-widest leading-none mb-1">{stat.label}</p>
              <p className="text-lg font-black tracking-tighter text-foreground truncate">{typeof stat.value === 'number' ? stat.value.toLocaleString() : stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 overflow-hidden min-h-0">
        {/* ── Main Dashboard Section ── */}
        <div className="lg:col-span-8 flex flex-col gap-5 min-h-0">
          {/* Charts Area (Compact) */}
          <div className="flex-1 min-h-[180px] rounded-3xl border border-border/20 bg-card/40 p-5 backdrop-blur-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-black text-foreground uppercase tracking-widest flex items-center gap-2">
                <BarChart3 size={14} className="text-primary" /> Atividade Semanal
              </h2>
              <Button variant="ghost" size="sm" className="h-6 rounded-lg text-[9px] font-black uppercase tracking-widest text-muted-foreground/30 hover:text-primary" onClick={() => navigate("/analytics")}>
                Analytics <ArrowRight size={10} className="ml-1" />
              </Button>
            </div>
            
            <div className="flex-1 w-full">
              {statsData ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={statsData.chartData}>
                    <defs>
                      <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.02)" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.2)', fontSize: 9, fontWeight: 'bold' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.2)', fontSize: 9, fontWeight: 'bold' }} />
                    <RechartsTooltip contentStyle={{ backgroundColor: 'rgba(15,15,15,0.9)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', backdropFilter: 'blur(10px)', fontSize: '10px' }} />
                    <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2.5} fillOpacity={1} fill="url(#colorValue)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground/10" />
                </div>
              )}
            </div>
          </div>

          {/* Quick Access (Grid 2x4 Compact) */}
          <div className="grid grid-cols-4 gap-3 shrink-0">
            {[
              { label: "Limpar", href: "/limpar-dm", icon: Trash2, color: "text-red-400", bg: "bg-red-400/10" },
              { label: "Monitor", href: "/monitoramento", icon: LayoutDashboard, color: "text-emerald-400", bg: "bg-emerald-400/10" },
              { label: "Clonar", href: "/clonar-servidor", icon: Copy, color: "text-blue-400", bg: "bg-blue-400/10" },
              { label: "Backups", href: "/backups", icon: Archive, color: "text-primary", bg: "bg-primary/10" },
              { label: "Call", href: "/mutar-call", icon: PhoneCall, color: "text-orange-400", bg: "bg-orange-400/10" },
              { label: "Farm", href: "/farm-call", icon: Timer, color: "text-indigo-400", bg: "bg-indigo-400/10" },
              { label: "Coleira", href: "/coleira", icon: Anchor, color: "text-cyan-400", bg: "bg-cyan-400/10" },
              { label: "RPC", href: "/rpc", icon: Gamepad2, color: "text-purple-400", bg: "bg-purple-400/10" },
            ].map((tool, i) => (
              <button
                key={i}
                onClick={() => navigate(tool.href)}
                className="group flex flex-col items-center justify-center gap-2 rounded-2xl border border-border/20 bg-card/30 p-3 backdrop-blur-md transition-all hover:bg-primary/5 hover:border-primary/20"
              >
                <tool.icon size={16} className={cn(tool.color, "transition-transform group-hover:scale-110")} />
                <span className="text-[8px] font-black uppercase tracking-widest text-muted-foreground/40 group-hover:text-foreground">
                  {tool.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Sidebar Dashboard Section ── */}
        <div className="lg:col-span-4 flex flex-col gap-5 min-h-0">
          {/* Active Tasks Sidebar */}
          <div className="flex-[0.4] min-h-[120px] rounded-3xl border border-border/20 bg-card/40 p-4 backdrop-blur-xl flex flex-col gap-3 overflow-hidden">
            <h3 className="text-[10px] font-black text-foreground uppercase tracking-widest flex items-center gap-2">
              <Activity size={12} className="text-red-400" /> Tasks Ativas
            </h3>
            <div className="flex-1 overflow-y-auto sidebar-nav-scroll space-y-2">
              {runningTasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full opacity-10">
                  <Zap size={24} />
                </div>
              ) : (
                runningTasks.map((task) => (
                  <div key={task.id} className="rounded-xl border border-border/10 bg-background/20 p-2.5">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[10px] font-black text-foreground truncate pr-2">{TOOL_LABELS[task.tool] || task.tool}</p>
                      <span className="text-[9px] font-black text-primary">{task.total > 0 ? Math.round((task.progress/task.total)*100) : 0}%</span>
                    </div>
                    <div className="h-1 w-full rounded-full bg-secondary/20 overflow-hidden">
                      <div className="h-full bg-primary transition-all duration-500" style={{ width: `${task.total > 0 ? (task.progress/task.total)*100 : 5}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Activity Feed Sidebar */}
          <div className="flex-[0.6] min-h-[180px] rounded-3xl border border-border/20 bg-card/40 p-4 backdrop-blur-xl flex flex-col gap-3 overflow-hidden">
            <h3 className="text-[10px] font-black text-foreground uppercase tracking-widest flex items-center gap-2">
              <History size={12} className="text-emerald-400" /> Histórico
            </h3>
            <div className="flex-1 overflow-y-auto sidebar-nav-scroll space-y-3">
              {statsData?.recentActivity.map((activity, i) => (
                <div key={activity.id} className="flex gap-3">
                  <div className={cn("h-1.5 w-1.5 rounded-full mt-1 shrink-0", activity.type === 'cleanup' ? "bg-emerald-500" : "bg-primary")} />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-foreground leading-none mb-1 truncate">{activity.label}</p>
                    <p className={cn("text-[9px] font-black uppercase tracking-tight", activity.color)}>{activity.value} • {timeAgo(activity.date)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Nitro / Boost Focus (Ultra Compact) ── */}
      {(activeToken?.profileData?.premiumSince || activeToken?.profileData?.premiumGuildSince) && (
        <div className="flex gap-4 shrink-0">
          {activeToken.profileData.premiumSince && (() => {
            const nitro = getNitroProgress(activeToken.profileData.premiumSince!)
            return (
              <div className="flex-1 flex items-center gap-4 rounded-2xl border border-border/20 bg-card/30 p-3 backdrop-blur-md">
                <img src={nitro.current?.img || ""} className="h-8 w-8 object-contain drop-shadow-xl" />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-1">
                    <p className="text-[9px] font-black text-purple-400 uppercase tracking-widest">{nitro.current?.name}</p>
                    <p className="text-[8px] font-bold text-muted-foreground/30">{nitro.daysToNext}d p/ evoluir</p>
                  </div>
                  <div className="h-1 w-full rounded-full bg-secondary/20 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-purple-500 to-indigo-500" style={{ width: `${nitro.progress}%` }} />
                  </div>
                </div>
              </div>
            )
          })()}
          {activeToken.profileData.premiumGuildSince && (() => {
            const boost = getBoostProgress(activeToken.profileData.premiumGuildSince!)
            return (
              <div className="flex-1 flex items-center gap-4 rounded-2xl border border-border/20 bg-card/30 p-3 backdrop-blur-md">
                <img src={boost.currentImg} className="h-8 w-8 object-contain drop-shadow-xl" />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-1">
                    <p className="text-[9px] font-black text-pink-400 uppercase tracking-widest">{boost.prevMonth} Meses</p>
                    <p className="text-[8px] font-bold text-muted-foreground/30">{boost.daysToNext}d p/ evoluir</p>
                  </div>
                  <div className="h-1 w-full rounded-full bg-secondary/20 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-pink-500 to-rose-500" style={{ width: `${boost.progress}%` }} />
                  </div>
                </div>
              </div>
            )
          })()}
        </div>
      )}
    </div>
  )
}

function Loader2(props: any) {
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
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  )
}

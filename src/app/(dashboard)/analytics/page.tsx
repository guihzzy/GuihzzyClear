
import { useEffect, useState, useMemo } from "react"
import {
  Users,
  Clock,
  BarChart3,
  MessageSquare,
  Zap,
  CalendarDays,
  Activity,
  Target,
  Timer,
  Hash,
  Database,
  Copy,
  X,
  UserMinus,
  ServerOff,
  Image as ImageIcon,
  Wrench,
  Phone,
  Terminal,
  TrendingUp,
  Layers,
  Shield,
  Eye,
  Mic,
  Globe,
  ArrowUpDown,
  History,
  TrendingDown,
  LayoutDashboard,
  Loader2,
} from "lucide-react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, Bar, BarChart, ResponsiveContainer, Tooltip, Cell } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { api } from "@/lib/api-client"
import { cn } from "@/lib/utils"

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

interface ToolActionRecord {
  id: string
  type: string
  date: string
  duration: number
  details: Record<string, number | string>
}

interface AnalyticsData {
  totalMessagesDeleted: number
  totalUsersCleanedUnique: number
  totalCleanups: number
  totalTimeSpent: number
  cleanups: CleanupRecord[]
  toolActions: ToolActionRecord[]
}

interface MonitoringAggregate {
  totalCallSessions: number
  totalCallTime: number
  totalMessages: number
  totalDeleted: number
  totalMentions: number
  totalMedia: number
  uniqueParticipants: number
  totalServers: number
  dailyCalls: Array<{ date: string; totalTime: number; count: number }>
  topChannels: Array<{ channelId: string; channelName: string; guildName: string; messageCount: number; callTime: number }>
  topParticipants: Array<{ userId: string; username: string; avatar: string | null; avatarUrl?: string; callTime: number; messageCount: number }>
}

const TOOL_META: Record<string, { label: string; icon: React.ReactNode; color: string; bg: string }> = {
  'backup':             { label: 'Backup',             icon: <Database size={14} />,  color: 'text-blue-400', bg: 'bg-blue-500/10' },
  'clonar-servidor':    { label: 'Clonar Servidor',    icon: <Copy size={14} />,      color: 'text-purple-400', bg: 'bg-purple-500/10' },
  'fechar-dms':         { label: 'Fechar DMs',         icon: <X size={14} />,         color: 'text-orange-400', bg: 'bg-orange-500/10' },
  'remover-amigos':     { label: 'Remover Amigos',     icon: <UserMinus size={14} />, color: 'text-red-400', bg: 'bg-red-500/10' },
  'remover-servidores': { label: 'Sair de Servidores', icon: <ServerOff size={14} />, color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
  'scraper-icons':      { label: 'Scraper Icons',      icon: <ImageIcon size={14} />,     color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  'call-utils':         { label: 'Call Utils',          icon: <Phone size={14} />,     color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
  'prefix-commands':    { label: 'Prefix Commands',     icon: <Terminal size={14} />,  color: 'text-pink-400', bg: 'bg-pink-500/10' },
}

const CALL_ACTION_LABELS: Record<string, string> = {
  'farm-hours': 'Farm Horas',
  'elevator': 'Elevador',
  'leash': 'Coleira',
  'protect': 'Proteger',
  'disconnect-all': 'Desconectar Todos',
  'move-members': 'Mover Membros',
  'mute-all': 'Mutar Todos',
  'unmute-all': 'Desmutar Todos',
  'deafen-all': 'Ensurdecer Todos',
  'undeafen-all': 'Desensurdecer Todos',
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`
  const m = Math.floor(seconds / 60)
  const s = Math.round(seconds % 60)
  if (m < 60) return `${m}m ${s}s`
  const h = Math.floor(m / 60)
  return `${h}h ${m % 60}m`
}

function formatDurationMs(ms: number): string {
  return formatDuration(ms / 1000)
}

function toolDetailsSummary(action: ToolActionRecord): string {
  const d = action.details
  switch (action.type) {
    case 'backup':
      return `${d.messagesBackedUp ?? 0} msgs, ${d.attachmentsDownloaded ?? 0} anexos`
    case 'clonar-servidor':
      return `${d.sourceGuild} → ${d.targetGuild}`
    case 'fechar-dms':
      return `${d.dmsClosed ?? 0} DMs fechadas`
    case 'remover-amigos':
      return `${d.friendsRemoved ?? 0} amigos removidos`
    case 'remover-servidores':
      return `${d.serversLeft ?? 0} servidores deixados`
    case 'scraper-icons':
      return `${d.imagesSent ?? 0} ícones coletados`
    case 'call-utils': {
      const a = CALL_ACTION_LABELS[String(d.action)] || String(d.action || '').replace(/-/g, ' ')
      return a
    }
    default:
      return Object.entries(d).map(([k, v]) => `${k}: ${v}`).join(', ')
  }
}

function StatCard({ icon, label, value, sub, color, bg }: {
  icon: React.ReactNode
  label: string
  value: string | number
  sub?: string
  color: string
  bg: string
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border/30 bg-card/40 p-5 transition-all hover:border-primary/20 hover:bg-card/60">
      <div className={cn("absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.08] transition-all duration-500 scale-150 rotate-12", color)}>
        {icon}
      </div>
      <div className="flex items-center gap-4 relative z-10">
        <div className={cn("flex h-11 w-11 items-center justify-center rounded-2xl transition-transform group-hover:scale-110", bg, color)}>
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/40 mb-1">{label}</p>
          <p className="text-xl font-black text-foreground tracking-tighter">
            {typeof value === 'number' ? value.toLocaleString("pt-BR") : value}
          </p>
          {sub && <p className="text-[10px] text-muted-foreground/30 font-bold uppercase tracking-tighter mt-1">{sub}</p>}
        </div>
      </div>
    </div>
  )
}

export default function PaginaAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [monitoring, setMonitoring] = useState<MonitoringAggregate | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.getAnalytics().then((res) => setData(res.data as AnalyticsData)).catch(() => {}),
      api.getMonitoringAggregate().then((res) => setMonitoring(res.data as MonitoringAggregate)).catch(() => {}),
    ]).finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary/40" />
      </div>
    )
  }

  if (!data) return null

  return (
    <div className="space-y-8 pb-12 max-w-[1400px] mx-auto">
      <div className="home-fade-in flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-foreground uppercase">Analytics Hub</h1>
          <p className="text-[13px] text-muted-foreground/60 font-medium">Insights profundos e métricas de desempenho da sua atividade.</p>
        </div>
        <div className="flex items-center gap-2 bg-card/40 backdrop-blur-xl border border-border/20 p-1.5 rounded-2xl shadow-xl">
           <div className="px-4 py-2 rounded-xl bg-primary/10 text-primary flex items-center gap-2">
              <Activity size={14} className="animate-pulse" />
              <span className="text-[11px] font-black uppercase tracking-widest">Tempo Real</span>
           </div>
        </div>
      </div>

      <Tabs defaultValue="geral" className="w-full">
        <div className="home-fade-in mb-8">
          <TabsList className="h-14 w-full justify-start gap-1 bg-secondary/10 border border-border/30 p-1.5 rounded-3xl backdrop-blur-md overflow-x-auto no-scrollbar">
            <TabsTrigger value="geral" className="flex-1 sm:flex-none h-full px-8 gap-2 text-[11px] font-black uppercase tracking-wider data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg data-[state=active]:shadow-primary/20 rounded-2xl transition-all">
              <LayoutDashboard size={16} /> Geral
            </TabsTrigger>
            <TabsTrigger value="limpezas" className="flex-1 sm:flex-none h-full px-8 gap-2 text-[11px] font-black uppercase tracking-wider data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-2xl transition-all">
              <MessageSquare size={16} /> Limpezas
            </TabsTrigger>
            <TabsTrigger value="calls" className="flex-1 sm:flex-none h-full px-8 gap-2 text-[11px] font-black uppercase tracking-wider data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-2xl transition-all">
              <Phone size={16} /> Calls
            </TabsTrigger>
            <TabsTrigger value="servidores" className="flex-1 sm:flex-none h-full px-8 gap-2 text-[11px] font-black uppercase tracking-wider data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-2xl transition-all">
              <Globe size={16} /> Servidores
            </TabsTrigger>
            <TabsTrigger value="conta" className="flex-1 sm:flex-none h-full px-8 gap-2 text-[11px] font-black uppercase tracking-wider data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-2xl transition-all">
              <Shield size={16} /> Conta
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="geral" className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
           <GeralContent data={data} monitoring={monitoring} />
        </TabsContent>

        <TabsContent value="limpezas" className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
           <LimpezasContent data={data} />
        </TabsContent>

        <TabsContent value="calls" className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
           <CallsContent monitoring={monitoring} data={data} />
        </TabsContent>

        <TabsContent value="servidores" className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
           <ServidoresContent data={data} />
        </TabsContent>

        <TabsContent value="conta" className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
           <ContaContent data={data} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function GeralContent({ data, monitoring }: { data: AnalyticsData, monitoring: MonitoringAggregate | null }) {
  const toolActions = data.toolActions || []
  const totalToolTime = toolActions.reduce((sum, a) => sum + a.duration, 0)
  const totalAllTime = data.totalTimeSpent + totalToolTime
  const totalActions = data.totalCleanups + toolActions.length

  const chartData = useMemo(() => {
    const now = new Date()
    return Array.from({ length: 14 }, (_, idx) => {
      const d = new Date(now)
      d.setDate(d.getDate() - (13 - idx))
      const dateStr = d.toISOString().slice(0, 10)
      const dayCleanups = data.cleanups.filter(c => c.date.slice(0, 10) === dateStr)
      return {
        label: d.toLocaleDateString("pt-BR", { weekday: "short" }).toUpperCase(),
        msgs: dayCleanups.reduce((sum, c) => sum + c.messagesDeleted, 0),
        count: dayCleanups.length,
      }
    })
  }, [data.cleanups])

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Zap size={18} />} label="Total Ações" value={totalActions} color="text-primary" bg="bg-primary/10" />
        <StatCard icon={<Clock size={18} />} label="Tempo Total" value={formatDuration(totalAllTime)} color="text-orange-400" bg="bg-orange-500/10" />
        <StatCard icon={<MessageSquare size={18} />} label="Msgs Deletadas" value={data.totalMessagesDeleted} color="text-red-400" bg="bg-red-500/10" />
        <StatCard icon={<Layers size={18} />} label="Ferramentas" value={new Set(toolActions.map(a => a.type)).size} color="text-purple-400" bg="bg-purple-500/10" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
         <div className="lg:col-span-8 space-y-8">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-8">
               <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                     <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <TrendingUp size={20} />
                     </div>
                     <div>
                        <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Fluxo de Atividade</h3>
                        <p className="text-[11px] text-muted-foreground/40 font-medium">Volume de mensagens processadas nos últimos 14 dias.</p>
                     </div>
                  </div>
               </div>
               <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                     <AreaChart data={chartData}>
                        <defs>
                           <linearGradient id="colorMsgs" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                           </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#666", fontWeight: "bold" }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#666", fontWeight: "bold" }} />
                        <Tooltip
                           contentStyle={{ background: "rgba(10, 10, 15, 0.9)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "16px", backdropFilter: "blur(20px)" }}
                           itemStyle={{ fontSize: "12px", fontWeight: "black" }}
                        />
                        <Area type="monotone" dataKey="msgs" stroke="var(--primary)" strokeWidth={4} fillOpacity={1} fill="url(#colorMsgs)" />
                     </AreaChart>
                  </ResponsiveContainer>
               </div>
            </div>

            <div className="rounded-3xl border border-border/30 bg-card/40 overflow-hidden">
               <div className="p-6 border-b border-border/20 bg-secondary/5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                     <History size={18} className="text-muted-foreground/40" />
                     <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Histórico de Atividades</h3>
                  </div>
                  <span className="text-[10px] font-black text-muted-foreground/20 uppercase tracking-widest">{toolActions.length} registros</span>
               </div>
               <div className="divide-y divide-border/10 max-h-[500px] overflow-y-auto sidebar-nav-scroll">
                  {toolActions.slice(-20).reverse().map(action => {
                     const meta = TOOL_META[action.type] || { label: action.type, icon: <Wrench size={14} />, color: 'text-muted-foreground', bg: 'bg-secondary/10' }
                     return (
                        <div key={action.id} className="flex items-center gap-4 p-5 hover:bg-secondary/5 transition-all group">
                           <div className={cn("flex h-11 w-11 items-center justify-center rounded-2xl shrink-0 group-hover:scale-110 transition-transform", meta.bg, meta.color)}>
                              {meta.icon}
                           </div>
                           <div className="flex-1 min-w-0">
                              <p className="text-[13px] font-black text-foreground uppercase tracking-wider">{meta.label}</p>
                              <p className="text-[11px] text-muted-foreground/40 font-medium truncate">{toolDetailsSummary(action)}</p>
                           </div>
                           <div className="text-right shrink-0">
                              <p className="text-[11px] font-black text-foreground/80 font-mono">{formatDuration(action.duration)}</p>
                              <p className="text-[10px] text-muted-foreground/20 font-bold uppercase tracking-widest mt-1">
                                 {new Date(action.date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                              </p>
                           </div>
                        </div>
                     )
                  })}
               </div>
            </div>
         </div>

         <div className="lg:col-span-4 space-y-8">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
               <h3 className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground/30 mb-6">Uso por Ferramenta</h3>
               <div className="space-y-4">
                  {Array.from(new Set(toolActions.map(a => a.type))).map(type => {
                     const count = toolActions.filter(a => a.type === type).length
                     const meta = TOOL_META[type] || { label: type, color: 'text-zinc-400' }
                     const pct = (count / toolActions.length) * 100
                     return (
                        <div key={type} className="space-y-2">
                           <div className="flex items-center justify-between">
                              <span className={cn("text-[11px] font-black uppercase tracking-widest", meta.color)}>{meta.label}</span>
                              <span className="text-[10px] font-black text-foreground/60">{count}</span>
                           </div>
                           <div className="h-1.5 w-full rounded-full bg-secondary/20 overflow-hidden">
                              <div className={cn("h-full rounded-full transition-all duration-1000", meta.color.replace('text', 'bg'))} style={{ width: `${pct}%` }} />
                           </div>
                        </div>
                     )
                  })}
               </div>
            </div>

            {monitoring && (
               <div className="rounded-3xl border border-border/30 bg-card/40 p-6 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-8 opacity-[0.03] rotate-12 group-hover:scale-110 transition-transform">
                     <Phone size={120} />
                  </div>
                  <h3 className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground/30 mb-6">Métricas de Voz</h3>
                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1">
                        <p className="text-[10px] font-black text-muted-foreground/40 uppercase tracking-widest">Sessões</p>
                        <p className="text-2xl font-black text-foreground">{monitoring.totalCallSessions}</p>
                     </div>
                     <div className="space-y-1 text-right">
                        <p className="text-[10px] font-black text-muted-foreground/40 uppercase tracking-widest">Tempo Total</p>
                        <p className="text-2xl font-black text-foreground">{formatDurationMs(monitoring.totalCallTime)}</p>
                     </div>
                     <div className="space-y-1">
                        <p className="text-[10px] font-black text-muted-foreground/40 uppercase tracking-widest">Participantes</p>
                        <p className="text-2xl font-black text-foreground">{monitoring.uniqueParticipants}</p>
                     </div>
                     <div className="space-y-1 text-right">
                        <p className="text-[10px] font-black text-muted-foreground/40 uppercase tracking-widest">Servidores</p>
                        <p className="text-2xl font-black text-foreground">{monitoring.totalServers}</p>
                     </div>
                  </div>
               </div>
            )}
         </div>
      </div>
    </div>
  )
}

function LimpezasContent({ data }: { data: AnalyticsData }) {
  const avgSpeed = data.totalTimeSpent > 0 ? (data.totalMessagesDeleted / data.totalTimeSpent).toFixed(1) : "0"
  const recentCleanups = [...data.cleanups].reverse().slice(0, 15)

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<MessageSquare size={18} />} label="Total Deletadas" value={data.totalMessagesDeleted} color="text-primary" bg="bg-primary/10" />
        <StatCard icon={<Zap size={18} />} label="Velocidade Média" value={`${avgSpeed}/s`} color="text-yellow-400" bg="bg-yellow-500/10" />
        <StatCard icon={<Target size={18} />} label="Eficiência" value={`${((data.totalMessagesDeleted / (data.cleanups.reduce((s,c)=>s+c.messagesScanned,0) || 1)) * 100).toFixed(1)}%`} color="text-emerald-400" bg="bg-emerald-500/10" />
        <StatCard icon={<Users size={18} />} label="Users Atendidos" value={data.totalUsersCleanedUnique} color="text-blue-400" bg="bg-blue-500/10" />
      </div>

      <div className="rounded-3xl border border-border/30 bg-card/40 overflow-hidden">
         <div className="p-6 border-b border-border/20 bg-secondary/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
               <History size={18} className="text-muted-foreground/40" />
               <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Log de Limpezas Recentes</h3>
            </div>
         </div>
         <div className="divide-y divide-border/10">
            {recentCleanups.map(cleanup => (
               <div key={cleanup.id} className="flex items-center gap-4 p-5 hover:bg-secondary/5 transition-all">
                  <Avatar className="h-10 w-10 border border-border/20 shadow-sm">
                     <AvatarImage src={cleanup.avatarUrl || ""} />
                     <AvatarFallback className="bg-secondary text-[10px] font-black">{cleanup.username[0]?.toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                     <p className="text-[13px] font-black text-foreground uppercase tracking-wider">{cleanup.username}</p>
                     <p className="text-[11px] text-muted-foreground/40 font-medium truncate">
                        {cleanup.messagesDeleted} deletadas de {cleanup.messagesScanned} escaneadas em {formatDuration(cleanup.duration)}
                     </p>
                  </div>
                  <div className="text-right shrink-0">
                     <p className="text-[10px] font-black text-primary uppercase tracking-widest">{new Date(cleanup.date).toLocaleDateString("pt-BR")}</p>
                     <p className="text-[9px] text-muted-foreground/20 font-bold uppercase mt-1">{new Date(cleanup.date).toLocaleTimeString("pt-BR")}</p>
                  </div>
               </div>
            ))}
         </div>
      </div>
    </div>
  )
}

function CallsContent({ monitoring, data }: { monitoring: MonitoringAggregate | null, data: AnalyticsData }) {
  const callActions = data.toolActions.filter(a => a.type === 'call-utils' || a.type === 'prefix-commands' && ['farm', 'elevador', 'coleira', 'proteger'].includes(String(a.details.action)))

  return (
    <div className="space-y-8">
      {monitoring ? (
         <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={<Phone size={18} />} label="Sessões Totais" value={monitoring.totalCallSessions} color="text-cyan-400" bg="bg-cyan-500/10" />
            <StatCard icon={<Clock size={18} />} label="Tempo de Voz" value={formatDurationMs(monitoring.totalCallTime)} color="text-orange-400" bg="bg-orange-500/10" />
            <StatCard icon={<Mic size={18} />} label="Pessoas Únicas" value={monitoring.uniqueParticipants} color="text-emerald-400" bg="bg-emerald-500/10" />
            <StatCard icon={<Globe size={18} />} label="Guilds" value={monitoring.totalServers} color="text-purple-400" bg="bg-purple-500/10" />
         </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
         <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground/30 mb-6">Top Participantes</h3>
            <div className="space-y-4">
               {monitoring?.topParticipants.slice(0, 8).map((p, i) => (
                  <div key={p.userId} className="flex items-center gap-3">
                     <span className="text-[10px] font-black text-muted-foreground/20 w-4">{i + 1}</span>
                     <Avatar className="h-8 w-8 border border-border/20">
                        <AvatarImage src={p.avatarUrl || ""} />
                        <AvatarFallback className="text-[10px] font-black">{p.username[0]?.toUpperCase()}</AvatarFallback>
                     </Avatar>
                     <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-bold text-foreground truncate">{p.username}</p>
                        <p className="text-[10px] text-muted-foreground/40">{p.messageCount} msgs</p>
                     </div>
                     <span className="text-[11px] font-black text-primary font-mono">{formatDurationMs(p.callTime)}</span>
                  </div>
               ))}
            </div>
         </div>

         <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground/30 mb-6">Canais Mais Ativos</h3>
            <div className="space-y-4">
               {monitoring?.topChannels.slice(0, 8).map((c, i) => (
                  <div key={c.channelId} className="flex items-center gap-3">
                     <span className="text-[10px] font-black text-muted-foreground/20 w-4">{i + 1}</span>
                     <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-bold text-foreground truncate uppercase tracking-widest">#{c.channelName}</p>
                        <p className="text-[10px] text-muted-foreground/40 truncate">{c.guildName}</p>
                     </div>
                     <div className="text-right">
                        <p className="text-[11px] font-black text-primary font-mono">{formatDurationMs(c.callTime)}</p>
                        <p className="text-[9px] font-bold text-muted-foreground/20">{c.messageCount} interações</p>
                     </div>
                  </div>
               ))}
            </div>
         </div>
      </div>
    </div>
  )
}

function ServidoresContent({ data }: { data: AnalyticsData }) {
  const actions = data.toolActions.filter(a => ['clonar-servidor', 'remover-servidores', 'scraper-icons'].includes(a.type))

  return (
    <div className="space-y-8">
       <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard icon={<Copy size={18} />} label="Clonagens" value={actions.filter(a => a.type === 'clonar-servidor').length} color="text-purple-400" bg="bg-purple-500/10" />
          <StatCard icon={<ServerOff size={18} />} label="Servers Deixados" value={actions.filter(a => a.type === 'remover-servidores').reduce((s,a)=>s+(Number(a.details.serversLeft)||0),0)} color="text-red-400" bg="bg-red-500/10" />
          <StatCard icon={<ImageIcon size={18} />} label="Ícones Coletados" value={actions.filter(a => a.type === 'scraper-icons').reduce((s,a)=>s+(Number(a.details.imagesSent)||0),0)} color="text-emerald-400" bg="bg-emerald-500/10" />
       </div>

       <div className="rounded-3xl border border-border/30 bg-card/40 overflow-hidden">
          <div className="p-6 border-b border-border/20 bg-secondary/5">
             <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Log de Gestão de Guilds</h3>
          </div>
          <div className="divide-y divide-border/10">
             {actions.slice(-15).reverse().map(action => {
                const meta = TOOL_META[action.type] || { label: action.type, icon: <Activity size={14} />, color: 'text-zinc-400', bg: 'bg-zinc-500/10' }
                return (
                   <div key={action.id} className="flex items-center gap-4 p-5 hover:bg-secondary/5 transition-all">
                      <div className={cn("h-10 w-10 flex items-center justify-center rounded-xl", meta.bg, meta.color)}>
                         {meta.icon}
                      </div>
                      <div className="flex-1">
                         <p className="text-[13px] font-black text-foreground uppercase tracking-widest">{meta.label}</p>
                         <p className="text-[11px] text-muted-foreground/40 font-medium">{toolDetailsSummary(action)}</p>
                      </div>
                      <span className="text-[10px] font-black text-muted-foreground/20 font-mono uppercase">{new Date(action.date).toLocaleDateString("pt-BR")}</span>
                   </div>
                )
             })}
          </div>
       </div>
    </div>
  )
}

function ContaContent({ data }: { data: AnalyticsData }) {
  const actions = data.toolActions.filter(a => ['fechar-dms', 'remover-amigos', 'backup'].includes(a.type))

  return (
    <div className="space-y-8">
       <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard icon={<X size={18} />} label="DMs Fechadas" value={actions.filter(a => a.type === 'fechar-dms').reduce((s,a)=>s+(Number(a.details.dmsClosed)||0),0)} color="text-orange-400" bg="bg-orange-500/10" />
          <StatCard icon={<UserMinus size={18} />} label="Amigos Removidos" value={actions.filter(a => a.type === 'remover-amigos').reduce((s,a)=>s+(Number(a.details.friendsRemoved)||0),0)} color="text-red-400" bg="bg-red-500/10" />
          <StatCard icon={<Database size={18} />} label="Backups Efetuados" value={actions.filter(a => a.type === 'backup').length} color="text-blue-400" bg="bg-blue-500/10" />
       </div>

       <div className="rounded-3xl border border-border/30 bg-card/40 overflow-hidden">
          <div className="p-6 border-b border-border/20 bg-secondary/5">
             <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Atividade da Conta</h3>
          </div>
          <div className="divide-y divide-border/10">
             {actions.slice(-15).reverse().map(action => {
                const meta = TOOL_META[action.type] || { label: action.type, icon: <Shield size={14} />, color: 'text-zinc-400', bg: 'bg-zinc-500/10' }
                return (
                   <div key={action.id} className="flex items-center gap-4 p-5 hover:bg-secondary/5 transition-all">
                      <div className={cn("h-10 w-10 flex items-center justify-center rounded-xl", meta.bg, meta.color)}>
                         {meta.icon}
                      </div>
                      <div className="flex-1">
                         <p className="text-[13px] font-black text-foreground uppercase tracking-widest">{meta.label}</p>
                         <p className="text-[11px] text-muted-foreground/40 font-medium">{toolDetailsSummary(action)}</p>
                      </div>
                      <span className="text-[10px] font-black text-muted-foreground/20 font-mono uppercase">{new Date(action.date).toLocaleDateString("pt-BR")}</span>
                   </div>
                )
             })}
          </div>
       </div>
    </div>
  )
}


import { useState, useEffect, useCallback, useMemo } from "react"
import { useParams, useNavigate } from "react-router-dom"
import {
  MessageSquare,
  Trash2,
  AtSign,
  ImageIcon,
  Phone,
  Clock,
  Users,
  Server,
  Activity,
  Loader2,
  TrendingUp,
  Mic,
  MicOff,
  Video,
  Monitor,
  Headphones,
  PhoneOff,
  ArrowRightLeft,
  Eye,
  EyeOff,
  Hash,
  ChevronRight,
  Shield,
  Zap,
} from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import type { UserMonitoringStats, CallSession, VoiceEvent, MonitoredMessage } from "@/types/monitoring"
import { useWSEvent } from "@/hooks/use-websocket"

function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000)
  const m = Math.floor(s / 60)
  const h = Math.floor(m / 60)
  if (h > 0) return `${h}h ${m % 60}m`
  if (m > 0) return `${m}m ${s % 60}s`
  return `${s}s`
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR")
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  const h = Math.floor(m / 60)
  const d = Math.floor(h / 24)
  if (d > 0) return `${d}d atrás`
  if (h > 0) return `${h}h atrás`
  if (m > 0) return `${m}min atrás`
  return "agora"
}

const EVENT_CONFIG: Record<string, { icon: React.ReactNode; label: string; color: string; bg: string }> = {
  join: { icon: <Phone size={12} />, label: "Entrou na call", color: "text-emerald-400", bg: "bg-emerald-500/10" },
  leave: { icon: <PhoneOff size={12} />, label: "Saiu da call", color: "text-red-400", bg: "bg-red-500/10" },
  move: { icon: <ArrowRightLeft size={12} />, label: "Mudou de canal", color: "text-blue-400", bg: "bg-blue-500/10" },
  camera_on: { icon: <Video size={12} />, label: "Câmera ligada", color: "text-cyan-400", bg: "bg-cyan-500/10" },
  camera_off: { icon: <Video size={12} />, label: "Câmera desligada", color: "text-zinc-400", bg: "bg-zinc-500/10" },
  screen_on: { icon: <Monitor size={12} />, label: "Compartilhando tela", color: "text-violet-400", bg: "bg-violet-500/10" },
  screen_off: { icon: <Monitor size={12} />, label: "Parou de compartilhar", color: "text-zinc-400", bg: "bg-zinc-500/10" },
  mute: { icon: <MicOff size={12} />, label: "Mutou", color: "text-amber-400", bg: "bg-amber-500/10" },
  unmute: { icon: <Mic size={12} />, label: "Desmutou", color: "text-emerald-400", bg: "bg-emerald-500/10" },
  deaf: { icon: <Headphones size={12} />, label: "Ensurdeceu", color: "text-red-400", bg: "bg-red-500/10" },
  undeaf: { icon: <Headphones size={12} />, label: "Desensurdeceu", color: "text-emerald-400", bg: "bg-emerald-500/10" },
  server_mute: { icon: <MicOff size={12} />, label: "Mutado pelo server", color: "text-orange-400", bg: "bg-orange-500/10" },
  server_unmute: { icon: <Mic size={12} />, label: "Desmutado pelo server", color: "text-emerald-400", bg: "bg-emerald-500/10" },
  server_deaf: { icon: <EyeOff size={12} />, label: "Ensurdecido pelo server", color: "text-orange-400", bg: "bg-orange-500/10" },
  server_undeaf: { icon: <Eye size={12} />, label: "Desensurdecido pelo server", color: "text-emerald-400", bg: "bg-emerald-500/10" },
}

export default function MonitoramentoUserHome() {
  const { userId } = useParams<{ userId: string }>()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<UserMonitoringStats | null>(null)
  const [recentSessions, setRecentSessions] = useState<CallSession[]>([])
  const [recentEvents, setRecentEvents] = useState<VoiceEvent[]>([])
  const [recentMessages, setRecentMessages] = useState<MonitoredMessage[]>([])
  const [, setTick] = useState(0)

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, sessionsRes, logsRes, msgsRes] = await Promise.all([
        api.getUserMonitoringStats(userId),
        api.getUserSessions(userId, 10),
        api.getUserMonitoringLogs(userId),
        api.getUserMessages(userId, undefined, 20),
      ])
      setStats(statsRes.data as UserMonitoringStats)
      setRecentSessions((sessionsRes.data || []) as CallSession[])
      setRecentEvents((logsRes.data || []) as VoiceEvent[])
      setRecentMessages((msgsRes.data || []) as MonitoredMessage[])
    } catch {
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => { fetchData() }, [fetchData])

  useWSEvent<VoiceEvent>("monitoring:voice_event", (event) => {
    if (event.userId === userId) {
      setRecentEvents(prev => [event, ...prev].slice(0, 50))
    }

    setRecentSessions(prev => prev.map(s => {
      if (!s.active) return s

      const isParticipant = s.participants.some(p => p.userId === event.userId)
      const isInSameChannel = s.channelId === event.channelId

      if (event.userId !== userId && !isParticipant && !isInSameChannel) return s

      const now = event.timestamp
      let updatedParticipants = [...s.participants]

      if (event.type === "join" && event.userId !== userId && isInSameChannel) {
        const existing = updatedParticipants.find(p => p.userId === event.userId)
        if (existing) {
          updatedParticipants = updatedParticipants.map(p =>
            p.userId === event.userId
              ? { ...p, joinedAt: now, leftAt: undefined, avatarUrl: event.avatarUrl || p.avatarUrl, globalName: event.globalName || p.globalName, events: [...p.events, event] }
              : p
          )
        } else {
          updatedParticipants.push({
            userId: event.userId,
            username: event.globalName || event.username,
            avatar: null,
            avatarUrl: event.avatarUrl || undefined,
            globalName: event.globalName || null,
            joinedAt: now,
            totalTime: 0,
            events: [event],
          })
        }
      } else if (event.type === "leave" && event.userId !== userId && isParticipant) {
        updatedParticipants = updatedParticipants.map(p =>
          p.userId === event.userId && !p.leftAt
            ? { ...p, leftAt: now, totalTime: p.totalTime + (Date.now() - new Date(p.joinedAt).getTime()), events: [...p.events, event] }
            : p
        )
      }

      return {
        ...s,
        events: [...s.events, event],
        participants: updatedParticipants,
        totalDuration: Date.now() - new Date(s.startedAt).getTime(),
      }
    }))
  })

  useWSEvent<CallSession>("monitoring:session_start", (session) => {
    if (session.userId === userId) {
      setRecentSessions(prev => [session, ...prev.filter(s => s.id !== session.id)].slice(0, 10))
    }
  })

  useWSEvent<CallSession>("monitoring:session_end", (session) => {
    if (session.userId === userId) {
      setRecentSessions(prev => prev.map(s => s.id === session.id ? session : s))
    }
  })

  useWSEvent<MonitoredMessage>("monitoring:message", (msg) => {
    if (msg.userId === userId && msg.eventType === "create") {
      setRecentMessages(prev => [msg, ...prev].slice(0, 20))
    }
  })

  const activeSessions = useMemo(() =>
    recentSessions.filter(s => s.active), [recentSessions]
  )

  useEffect(() => {
    if (activeSessions.length === 0) return
    const id = setInterval(() => setTick(t => t + 1), 1000)
    return () => clearInterval(id)
  }, [activeSessions.length])

  const hourlyActivity = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, i) => ({ hour: `${i}h`, msgs: 0 }))
    for (const msg of recentMessages) {
      const h = new Date(msg.timestamp).getHours()
      hours[h].msgs++
    }
    return hours
  }, [recentMessages])

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary/40" />
      </div>
    )
  }

  const statCards = [
    { icon: <MessageSquare size={16} />, label: "Mensagens", value: stats?.totalMessages || 0, color: "text-blue-400", bg: "bg-blue-500/10" },
    { icon: <Trash2 size={16} />, label: "Deletadas", value: stats?.totalDeleted || 0, color: "text-red-400", bg: "bg-red-500/10" },
    { icon: <Phone size={16} />, label: "Calls", value: stats?.totalCalls || 0, color: "text-emerald-400", bg: "bg-emerald-500/10" },
    { icon: <Clock size={16} />, label: "Tempo em Call", value: formatDuration(stats?.totalCallTime || 0), color: "text-violet-400", bg: "bg-violet-500/10" },
    { icon: <ImageIcon size={16} />, label: "Mídias", value: stats?.totalMedia || 0, color: "text-cyan-400", bg: "bg-cyan-500/10" },
    { icon: <AtSign size={16} />, label: "Menções", value: stats?.totalMentions || 0, color: "text-amber-400", bg: "bg-amber-500/10" },
    { icon: <Users size={16} />, label: "Pessoas", value: stats?.uniqueParticipants || 0, color: "text-pink-400", bg: "bg-pink-500/10" },
    { icon: <Server size={16} />, label: "Servidores", value: stats?.totalServers || 0, color: "text-orange-400", bg: "bg-orange-500/10" },
  ]

  return (
    <div className="home-fade-in space-y-8 pb-12 max-w-[1400px] mx-auto">
      {/* ── Active Calls Header ── */}
      {activeSessions.length > 0 && (
        <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-6 animate-in slide-in-from-top-4 duration-500">
          <div className="flex items-center gap-3 mb-6">
            <div className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
            </div>
            <span className="text-[11px] font-black uppercase tracking-[0.2em] text-emerald-400">Atividade em Tempo Real</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeSessions.map(session => (
              <div key={session.id} className="group relative rounded-2xl border border-emerald-500/20 bg-card/40 p-5 hover:bg-card/60 transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    {session.guildIcon ? (
                      <img src={session.guildIcon} alt="" className="w-10 h-10 rounded-xl border border-white/10 shadow-lg" />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
                        <Phone size={20} className="text-emerald-400" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[13px] font-black text-foreground truncate uppercase tracking-widest leading-none mb-1">#{session.channelName}</p>
                      <p className="text-[11px] text-muted-foreground/40 font-medium truncate">{session.guildName}</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-white/5">
                  <div className="flex items-center gap-2">
                    <Users size={12} className="text-muted-foreground/40" />
                    <span className="text-[11px] font-black text-foreground/60 tracking-widest">{session.participants?.length || 0}</span>
                    <div className="flex -space-x-1.5 ml-2">
                      {session.participants?.slice(0, 3).map((p) => (
                        <img key={p.userId} src={p.avatarUrl} className="w-5 h-5 rounded-full border-2 border-card ring-1 ring-white/5" />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm font-black font-mono text-emerald-400">
                    {formatDuration(Date.now() - new Date(session.startedAt || Date.now()).getTime())}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Stats Grid ── */}
      <div className="home-stagger-1 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <div key={i} className="group relative rounded-2xl border border-border/30 bg-card/40 p-5 hover:border-primary/20 transition-all overflow-hidden">
            <div className="absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.08] group-hover:scale-125 transition-all duration-500">
               {card.icon}
            </div>
            <div className="flex items-center gap-4 relative z-10">
              <div className={cn("flex h-12 w-12 items-center justify-center rounded-2xl transition-transform group-hover:scale-110", card.bg)}>
                <span className={cn("scale-125", card.color)}>{card.icon}</span>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/40 mb-1">{card.label}</p>
                <p className="text-xl font-black text-foreground tracking-tighter">{card.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Charts & Main Activity ── */}
      <div className="home-stagger-2 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          <div className="rounded-3xl border border-border/30 bg-card/40 p-8">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                  <TrendingUp size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Fluxo de Mensagens</h3>
                  <p className="text-[11px] text-muted-foreground/40 font-medium">Frequência de interações nas últimas 24 horas.</p>
                </div>
              </div>
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourlyActivity}>
                  <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#666", fontWeight: "bold" }} interval={2} />
                  <Tooltip
                    contentStyle={{ background: "rgba(10, 10, 15, 0.9)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", backdropFilter: "blur(20px)", fontSize: "11px", fontWeight: "bold" }}
                    cursor={{ fill: "rgba(255,255,255,0.03)" }}
                  />
                  <Bar dataKey="msgs" radius={[6, 6, 0, 0]}>
                    {hourlyActivity.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.msgs > 0 ? "rgba(59, 130, 246, 0.8)" : "rgba(255,255,255,0.05)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-3xl border border-border/30 bg-card/40 overflow-hidden">
            <div className="flex items-center gap-3 p-6 border-b border-border/20 bg-secondary/5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                <Phone size={18} />
              </div>
              <div>
                <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Histórico de Calls</h3>
                <p className="text-[11px] text-muted-foreground/40 font-medium">Registro das últimas conexões de voz.</p>
              </div>
            </div>
            <div className="divide-y divide-border/10">
              {recentSessions.length === 0 ? (
                <div className="p-20 text-center text-muted-foreground/20 font-black uppercase tracking-widest text-xs">Nenhum registro</div>
              ) : (
                recentSessions.map(session => (
                  <div key={session.id} className="flex items-center gap-6 p-6 hover:bg-secondary/10 transition-colors group">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        {session.guildIcon ? (
                          <img src={session.guildIcon} className="w-8 h-8 rounded-lg border border-border/20 shadow-sm" />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-[10px] font-black border border-border/20">S</div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-foreground truncate group-hover:text-primary transition-colors">#{session.channelName}</p>
                          <p className="text-[10px] text-muted-foreground/40 font-medium truncate">{session.guildName}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-8 shrink-0">
                      <div className="text-right">
                         <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-1">Participantes</p>
                         <div className="flex items-center justify-end gap-2">
                            <span className="text-xs font-bold text-foreground/60">{session.participants.length}</span>
                            <div className="flex -space-x-1">
                               {session.participants.slice(0, 3).map(p => (
                                 <img key={p.userId} src={p.avatarUrl} className="w-4 h-4 rounded-full border border-card ring-1 ring-white/5" />
                               ))}
                            </div>
                         </div>
                      </div>
                      <div className="text-right min-w-[80px]">
                        <p className={cn("text-sm font-black font-mono", session.active ? "text-emerald-400" : "text-foreground/80")}>
                          {session.active ? formatDuration(Date.now() - new Date(session.startedAt || Date.now()).getTime()) : formatDuration(session.totalDuration || 0)}
                        </p>
                        <p className="text-[10px] text-muted-foreground/30 font-bold uppercase mt-1">{formatDate(session.startedAt || new Date().toISOString())}</p>
                      </div>
                      <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl opacity-0 group-hover:opacity-100 transition-all hover:bg-primary/10 hover:text-primary" onClick={() => navigate(`/monitoramento/sessao?userId=${userId}&sessionId=${session.id}`)}>
                         <ChevronRight size={18} />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-8">
          <div className="rounded-3xl border border-border/30 bg-card/40 flex flex-col h-[400px]">
             <div className="flex items-center gap-3 p-6 border-b border-border/20 bg-secondary/5 shrink-0">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
                  <Activity size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Timeline de Voz</h3>
                  <p className="text-[11px] text-muted-foreground/40 font-medium">Eventos técnicos capturados.</p>
                </div>
             </div>
             <div className="flex-1 overflow-y-auto sidebar-nav-scroll p-4 space-y-3">
               {recentEvents.length === 0 ? (
                 <div className="h-full flex items-center justify-center text-muted-foreground/20 font-black uppercase tracking-widest text-[10px]">Silêncio na rede</div>
               ) : (
                 recentEvents.slice(0, 30).map((event, i) => {
                   const cfg = EVENT_CONFIG[event.type] || { icon: <Activity size={12} />, label: event.type, color: "text-muted-foreground", bg: "bg-secondary/10" }
                   return (
                     <div key={i} className="flex items-center gap-4 p-3 rounded-2xl bg-secondary/10 border border-border/10 hover:border-primary/20 transition-all group">
                       <div className={cn("flex h-8 w-8 items-center justify-center rounded-xl shrink-0 group-hover:scale-110 transition-transform", cfg.bg, cfg.color)}>
                         {cfg.icon}
                       </div>
                       <div className="flex-1 min-w-0">
                         <p className={cn("text-[11px] font-black uppercase tracking-tighter", cfg.color)}>{cfg.label}</p>
                         <p className="text-[10px] text-muted-foreground/30 font-medium truncate mt-0.5">#{event.channelName}</p>
                       </div>
                       <span className="text-[10px] font-black text-muted-foreground/20 font-mono">{formatTime(event.timestamp)}</span>
                     </div>
                   )
                 })
               )}
             </div>
          </div>

          <div className="rounded-3xl border border-border/30 bg-card/40 flex flex-col h-[500px]">
             <div className="flex items-center gap-3 p-6 border-b border-border/20 bg-secondary/5 shrink-0">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                  <MessageSquare size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Logs de Mensagens</h3>
                  <p className="text-[11px] text-muted-foreground/40 font-medium">Interações de texto recentes.</p>
                </div>
             </div>
             <div className="flex-1 overflow-y-auto sidebar-nav-scroll p-4 space-y-3">
               {recentMessages.length === 0 ? (
                 <div className="h-full flex items-center justify-center text-muted-foreground/20 font-black uppercase tracking-widest text-[10px]">Sem dados</div>
               ) : (
                 recentMessages.map((msg) => (
                   <div key={msg.id} className="p-4 rounded-2xl bg-secondary/10 border border-border/10 hover:bg-secondary/20 transition-all">
                     <div className="flex items-start justify-between mb-2">
                        <p className="text-[12px] font-medium leading-relaxed text-foreground/80 break-words flex-1 pr-4">
                           {msg.content || <span className="text-muted-foreground/20 italic">Ação sem texto</span>}
                        </p>
                        <span className="text-[9px] font-black text-muted-foreground/30 uppercase tracking-tighter whitespace-nowrap">{timeAgo(msg.timestamp)}</span>
                     </div>
                     <div className="flex items-center gap-2 pt-2 border-t border-white/5">
                        <span className="text-[9px] font-black text-primary uppercase tracking-widest flex items-center gap-1">
                           <Hash size={10} /> {msg.channelName}
                        </span>
                        <div className="h-1 w-1 rounded-full bg-muted-foreground/20" />
                        <span className="text-[9px] font-black text-muted-foreground/40 uppercase truncate flex-1">{msg.guildName}</span>
                     </div>
                   </div>
                 ))
               )}
             </div>
          </div>
        </div>
      </div>
    </div>
  )
}

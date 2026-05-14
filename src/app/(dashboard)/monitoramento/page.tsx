
import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate } from "react-router-dom"
import {
  Eye,
  Radio,
  Phone,
  PhoneOff,
  Camera,
  CameraOff,
  Monitor,
  MonitorOff,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  ArrowRight,
  Clock,
  Users,
  Activity,
  Settings,
  Loader2,
  ChevronRight,
  History,
  Signal,
  LayoutDashboard,
  Zap,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { useWSEvent } from "@/hooks/use-websocket"
import { api } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import type { MonitoredUser, VoiceEvent, CallSession } from "@/types/monitoring"

const EVENT_META: Record<string, { label: string; icon: React.ReactNode; color: string; bg: string }> = {
  join: { label: "Entrou na call", icon: <Phone size={14} />, color: "text-emerald-400", bg: "bg-emerald-500/10" },
  leave: { label: "Saiu da call", icon: <PhoneOff size={14} />, color: "text-red-400", bg: "bg-red-500/10" },
  move: { label: "Mudou de canal", icon: <ArrowRight size={14} />, color: "text-blue-400", bg: "bg-blue-500/10" },
  camera_on: { label: "Ligou a câmera", icon: <Camera size={14} />, color: "text-violet-400", bg: "bg-violet-500/10" },
  camera_off: { label: "Desligou a câmera", icon: <CameraOff size={14} />, color: "text-zinc-400", bg: "bg-zinc-500/10" },
  screen_on: { label: "Compartilhou tela", icon: <Monitor size={14} />, color: "text-cyan-400", bg: "bg-cyan-500/10" },
  screen_off: { label: "Parou de compartilhar", icon: <MonitorOff size={14} />, color: "text-zinc-400", bg: "bg-zinc-500/10" },
  mute: { label: "Mutou", icon: <MicOff size={14} />, color: "text-yellow-400", bg: "bg-yellow-500/10" },
  unmute: { label: "Desmutou", icon: <Mic size={14} />, color: "text-emerald-400", bg: "bg-emerald-500/10" },
  deaf: { label: "Ensurdeceu", icon: <VolumeX size={14} />, color: "text-orange-400", bg: "bg-orange-500/10" },
  undeaf: { label: "Desensurdeceu", icon: <Volume2 size={14} />, color: "text-emerald-400", bg: "bg-emerald-500/10" },
  server_mute: { label: "Mutado pelo server", icon: <MicOff size={14} />, color: "text-red-400", bg: "bg-red-500/10" },
  server_unmute: { label: "Desmutado pelo server", icon: <Mic size={14} />, color: "text-green-400", bg: "bg-green-500/10" },
  server_deaf: { label: "Ensurdecido pelo server", icon: <VolumeX size={14} />, color: "text-red-400", bg: "bg-red-500/10" },
  server_undeaf: { label: "Desensurdecido pelo server", icon: <Volume2 size={14} />, color: "text-green-400", bg: "bg-green-500/10" },
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
}

function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000)
  const m = Math.floor(s / 60)
  const h = Math.floor(m / 60)
  if (h > 0) return `${h}h ${m % 60}m`
  if (m > 0) return `${m}m ${s % 60}s`
  return `${s}s`
}

export default function PaginaMonitoramento() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState<MonitoredUser[]>([])
  const [activeSessions, setActiveSessions] = useState<CallSession[]>([])
  const [liveEvents, setLiveEvents] = useState<VoiceEvent[]>([])
  const [selectedUser, setSelectedUser] = useState<string | null>(null)
  const [userSessions, setUserSessions] = useState<CallSession[]>([])
  const [loadingSessions, setLoadingSessions] = useState(false)
  const [connectedTokens, setConnectedTokens] = useState(0)
  const [totalTokens, setTotalTokens] = useState(0)
  const feedRef = useRef<HTMLDivElement>(null)

  const fetchData = useCallback(async () => {
    try {
      const res = await api.getMonitoringStatus()
      const data = res.data as any
      setUsers(data.users || [])
      setActiveSessions(data.activeSessions || [])
      setConnectedTokens(data.connectedTokens || 0)
      setTotalTokens(data.totalTokens || 0)
    } catch {
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  useWSEvent<VoiceEvent>("monitoring:voice_event", (event) => {
    setLiveEvents(prev => [event, ...prev].slice(0, 200))

    setUsers(prev => prev.map(u => {
      if (u.userId !== event.userId) return u
      if (event.type === "join" || event.type === "move") {
        return {
          ...u,
          isOnline: true,
          currentVoiceChannel: {
            channelId: event.channelId,
            channelName: event.channelName,
            guildId: event.guildId,
            guildName: event.guildName,
            guildIcon: event.guildIcon,
          },
        }
      }
      if (event.type === "leave") {
        return { ...u, isOnline: false, currentVoiceChannel: null }
      }
      return u
    }))
  })

  useWSEvent<CallSession>("monitoring:session_start", (session) => {
    setActiveSessions(prev => [...prev, session])
  })

  useWSEvent<CallSession>("monitoring:session_end", (session) => {
    setActiveSessions(prev => prev.filter(s => s.id !== session.id))
    if (selectedUser === session.userId) {
      loadUserSessions(session.userId)
    }
  })

  const loadUserSessions = async (userId: string) => {
    setLoadingSessions(true)
    try {
      const res = await api.getUserSessions(userId, 20)
      setUserSessions((res.data || []) as CallSession[])
    } catch {
      setUserSessions([])
    } finally {
      setLoadingSessions(false)
    }
  }

  const handleSelectUser = (userId: string) => {
    if (selectedUser === userId) {
      setSelectedUser(null)
      setUserSessions([])
    } else {
      setSelectedUser(userId)
      loadUserSessions(userId)
    }
  }

  const [, forceUpdate] = useState(0)
  useEffect(() => {
    const int = setInterval(() => forceUpdate(v => v + 1), 1000)
    return () => clearInterval(int)
  }, [])

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const onlineUsers = users.filter(u => u.isOnline)

  return (
    <div className="flex h-full -m-6 overflow-hidden bg-sidebar/5 rounded-3xl border border-border/20 shadow-2xl">
      {/* ── Sidebar de Usuários ── */}
      <div className="w-80 flex-shrink-0 border-r border-border/40 bg-card/20 backdrop-blur-xl flex flex-col">
        <div className="p-6 border-b border-border/20 bg-card/40">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <LayoutDashboard size={18} className="text-primary" />
              </div>
              <h1 className="text-lg font-black tracking-tight text-foreground">Monitor</h1>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg hover:bg-primary/10 hover:text-primary transition-all"
              onClick={() => navigate("/monitoramento/config")}
            >
              <Settings size={16} />
            </Button>
          </div>
          
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-border/30 bg-secondary/10 p-2 text-center">
              <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/40 mb-0.5">Tokens</p>
              <p className="text-sm font-black text-foreground">{connectedTokens}<span className="text-muted-foreground/30 ml-1">/ {totalTokens}</span></p>
            </div>
            <div className="rounded-xl border border-border/30 bg-secondary/10 p-2 text-center">
              <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/40 mb-0.5">Online</p>
              <p className="text-sm font-black text-emerald-400">{onlineUsers.length}<span className="text-muted-foreground/30 ml-1">/ {users.length}</span></p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto sidebar-nav-scroll p-4 space-y-6">
          {users.length === 0 ? (
            <div className="text-center py-12">
              <Eye size={40} className="mx-auto text-muted-foreground/10 mb-3" />
              <p className="text-xs text-muted-foreground/40 font-medium">Nenhum alvo</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4 rounded-xl h-8 border-border/30 bg-secondary/10 text-[10px] font-black uppercase tracking-widest"
                onClick={() => navigate("/monitoramento/config")}
              >
                Configurar
              </Button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/30 px-2 mb-4">
                Usuários Monitorados
              </p>
              {users.map((user) => {
                const active = activeSessions.find(s => s.userId === user.userId && s.active)
                const isSelected = selectedUser === user.userId
                return (
                  <div key={user.id} className="flex items-center gap-1 group">
                    <button
                      onClick={() => handleSelectUser(user.userId)}
                      className={cn(
                        "flex-1 flex items-center gap-3 rounded-2xl px-3 py-3 text-left transition-all",
                        isSelected
                          ? "bg-primary/10 border-primary/50 shadow-lg shadow-primary/10 scale-[1.02]"
                          : "hover:bg-secondary/40 border border-transparent"
                      )}
                    >
                      <div className="relative">
                        <Avatar className={cn("h-10 w-10 border-2 transition-transform", isSelected ? "border-primary/40" : "border-border/30")}>
                          <AvatarImage src={user.avatarUrl} />
                          <AvatarFallback className={cn("text-xs font-bold", isSelected ? "bg-primary/20 text-primary" : "bg-secondary")}>{(user.username?.[0] || "?").toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className={cn(
                          "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2",
                          isSelected ? "border-primary/50" : "border-sidebar",
                          user.isOnline ? "bg-emerald-500" : "bg-zinc-600"
                        )} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={cn("text-[13px] font-bold truncate", isSelected ? "text-primary" : "text-foreground")}>{user.globalName || user.username}</p>
                        {active ? (
                          <p className={cn("text-[10px] flex items-center gap-1 truncate font-medium", isSelected ? "text-primary/70" : "text-emerald-400")}>
                            <Radio size={8} className="animate-pulse shrink-0" />
                            {active.channelName}
                          </p>
                        ) : user.lastSeen ? (
                          <p className={cn("text-[10px] truncate font-medium", isSelected ? "text-primary/40" : "text-muted-foreground/40")}>
                            {formatTime(user.lastSeen)}
                          </p>
                        ) : (
                          <p className={cn("text-[10px] font-medium", isSelected ? "text-primary/40" : "text-muted-foreground/20")}>Inativo</p>
                        )}
                      </div>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 rounded-xl opacity-0 group-hover:opacity-100 hover:bg-secondary/60 transition-all"
                      onClick={(e) => { e.stopPropagation(); navigate(`/monitoramento/u/${user.userId}`) }}
                    >
                      <Eye size={12} />
                    </Button>
                  </div>
                )
              })}
            </div>
          )}

          {activeSessions.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-border/20">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/30 px-2 flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Agora ({activeSessions.length})
              </p>
              {activeSessions.map((session) => (
                <div
                  key={session.id}
                  className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 animate-in slide-in-from-left-2 duration-300"
                >
                  <div className="flex items-center gap-2 mb-2">
                    {session.guildIcon ? (
                      <img src={session.guildIcon} alt="" className="h-5 w-5 rounded-lg border border-white/10" />
                    ) : (
                      <div className="h-5 w-5 rounded-lg bg-zinc-800 border border-border/30 flex items-center justify-center text-[8px] font-black">S</div>
                    )}
                    <span className="text-[11px] font-bold text-foreground truncate">{session.guildName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground/60 font-medium truncate flex-1">
                      #{session.channelName} • {session.username}
                    </span>
                    <span className="text-[10px] text-emerald-400 font-black ml-2 px-1.5 py-0.5 rounded-md bg-emerald-500/10">
                      {formatDuration(Date.now() - new Date(session.startedAt || Date.now()).getTime())}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Content Area ── */}
      <div className="flex-1 flex flex-col overflow-hidden bg-card/10 backdrop-blur-md">
        {selectedUser ? (
          <SelectedUserView
            userId={selectedUser}
            users={users}
            activeSessions={activeSessions}
            userSessions={userSessions}
            loadingSessions={loadingSessions}
            liveEvents={liveEvents}
          />
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-border/20 px-8 py-4 bg-card/40 backdrop-blur-xl">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                  <Activity size={18} />
                </div>
                <div>
                  <h2 className="text-sm font-black text-foreground uppercase tracking-widest">Feed em Tempo Real</h2>
                  <p className="text-[10px] text-muted-foreground/40 font-medium">{liveEvents.length} eventos capturados nesta sessão</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                 <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                 <span className="text-[10px] font-black text-emerald-400/80 uppercase tracking-widest">Live Monitoring</span>
              </div>
            </div>

            <div ref={feedRef} className="flex-1 overflow-y-auto p-6 space-y-2 sidebar-nav-scroll">
              {liveEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="relative mb-6">
                    <div className="absolute -inset-8 rounded-full bg-primary/5 blur-3xl animate-pulse" />
                    <Signal size={64} className="text-muted-foreground/10 relative" />
                  </div>
                  <p className="text-sm font-bold text-muted-foreground/40">Aguardando atividade na rede...</p>
                  <p className="text-[11px] text-muted-foreground/20 mt-1 font-medium max-w-xs leading-relaxed">
                    Eventos de voz dos usuários monitorados aparecerão aqui instantaneamente.
                  </p>
                </div>
              ) : (
                liveEvents.map((event, idx) => (
                  <div key={event.id} className="animate-in slide-in-from-top-2 duration-500" style={{ animationDelay: `${idx * 20}ms` }}>
                    <EventRow event={event} />
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function EventRow({ event }: { event: VoiceEvent }) {
  const meta = EVENT_META[event.type] || { label: event.type, icon: <Activity size={14} />, color: "text-zinc-400", bg: "bg-zinc-500/10" }

  return (
    <div className="group flex items-center gap-4 rounded-2xl border border-border/20 bg-card/30 px-5 py-4 hover:bg-card/50 hover:border-border/40 transition-all">
      <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl shrink-0 transition-transform group-hover:scale-110", meta.bg, meta.color)}>
        {meta.icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-bold text-foreground">
          {event.username} <span className="text-muted-foreground/40 font-medium lowercase tracking-tight">{meta.label.toLowerCase()}</span>
        </p>
        <p className="text-[10px] text-muted-foreground/30 font-medium truncate mt-0.5">
          #{event.channelName} • {event.guildName}
        </p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-[10px] font-black text-muted-foreground/20 uppercase tracking-widest font-mono">
          {formatTime(event.timestamp)}
        </p>
      </div>
    </div>
  )
}

function SelectedUserView({
  userId,
  users,
  activeSessions,
  userSessions,
  loadingSessions,
  liveEvents,
}: {
  userId: string
  users: MonitoredUser[]
  activeSessions: CallSession[]
  userSessions: CallSession[]
  loadingSessions: boolean
  liveEvents: VoiceEvent[]
}) {
  const navigate = useNavigate()
  const user = users.find(u => u.userId === userId)
  const activeSession = activeSessions.find(s => s.userId === userId && s.active)
  const userEvents = liveEvents.filter(e => e.userId === userId)

  if (!user) return null

  return (
    <div className="flex-1 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-300">
      <div className="border-b border-border/20 px-8 py-6 bg-card/40 backdrop-blur-xl">
        <div className="flex items-center gap-6">
          <div className="relative group">
            <div className="absolute -inset-2 rounded-full bg-primary/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
            <Avatar className="h-16 w-16 border-2 border-border/30 relative">
              <AvatarImage src={user.avatarUrl} />
              <AvatarFallback className="bg-secondary text-lg font-black">{(user.username?.[0] || "?").toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className={cn(
              "absolute -bottom-1 -right-1 h-5 w-5 rounded-full border-4 border-sidebar",
              user.isOnline ? "bg-emerald-500 shadow-lg shadow-emerald-500/50" : "bg-zinc-600"
            )} />
          </div>
          <div>
            <h2 className="text-xl font-black text-foreground tracking-tight">{user.globalName || user.username}</h2>
            <div className="flex items-center gap-3 mt-1">
              <p className="text-[11px] text-muted-foreground/40 font-mono font-bold tracking-widest">{user.userId}</p>
              {user.isOnline && (
                <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-emerald-400">
                  <Signal size={8} /> Online
                </span>
              )}
            </div>
          </div>
          {activeSession && (
            <div className="ml-auto flex items-center gap-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 px-5 py-3 shadow-xl shadow-emerald-900/10">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/20">
                <Radio size={20} className="animate-pulse" />
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-400/60 mb-0.5">Ativo em Call</p>
                <p className="text-[13px] font-bold text-emerald-400">#{activeSession.channelName} • {formatDuration(Date.now() - new Date(activeSession.startedAt || Date.now()).getTime())}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* ── Eventos do Usuário ── */}
        <div className="flex-1 flex flex-col border-r border-border/20 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border/20 bg-secondary/10">
            <div className="flex items-center gap-2">
              <Activity size={14} className="text-primary" />
              <span className="text-[10px] font-black uppercase tracking-widest text-foreground">Eventos Recentes</span>
            </div>
            <span className="text-[10px] font-bold text-muted-foreground/30">{userEvents.length} registros</span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-2 sidebar-nav-scroll">
            {userEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full opacity-20">
                <Activity size={40} className="mb-2" />
                <p className="text-[11px] font-bold uppercase tracking-widest">Aguardando eventos</p>
              </div>
            ) : (
              userEvents.map((event) => <EventRow key={event.id} event={event} />)
            )}
          </div>
        </div>

        {/* ── Histórico de Sessões ── */}
        <div className="w-[420px] flex flex-col overflow-hidden bg-secondary/5">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border/20 bg-secondary/10">
            <div className="flex items-center gap-2">
              <History size={14} className="text-primary" />
              <span className="text-[10px] font-black uppercase tracking-widest text-foreground">Histórico de Atividade</span>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 sidebar-nav-scroll">
            {loadingSessions ? (
              <div className="flex flex-col items-center justify-center h-full py-12">
                <Loader2 size={32} className="animate-spin text-primary/40 mb-4" />
                <p className="text-[11px] font-bold text-muted-foreground/30 uppercase tracking-widest">Carregando sessões...</p>
              </div>
            ) : userSessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full py-12 opacity-20">
                <History size={40} className="mb-2" />
                <p className="text-[11px] font-bold uppercase tracking-widest">Nenhuma sessão</p>
              </div>
            ) : (
              userSessions.map((session) => (
                <button
                  key={session.id}
                  onClick={() => navigate(`/monitoramento/sessao?userId=${session.userId}&sessionId=${session.id}`)}
                  className="w-full rounded-2xl border border-border/30 bg-card/40 px-5 py-5 text-left hover:border-primary/40 hover:bg-card/60 transition-all group"
                >
                  <div className="flex items-center gap-3 mb-3">
                    {session.guildIcon ? (
                      <img src={session.guildIcon} alt="" className="h-6 w-6 rounded-lg border border-border/20 shadow-sm" />
                    ) : (
                      <div className="h-6 w-6 rounded-lg bg-secondary border border-border/30 flex items-center justify-center text-[10px] font-black uppercase">S</div>
                    )}
                    <span className="text-[13px] font-bold text-foreground truncate flex-1">{session.guildName}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      {session.active && (
                        <div className="flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                           <Radio size={10} className="text-emerald-500 animate-pulse" />
                           <span className="text-[9px] font-black uppercase text-emerald-500">Live</span>
                        </div>
                      )}
                      <div className="h-7 w-7 rounded-lg bg-secondary/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                         <ChevronRight size={14} className="text-muted-foreground/40" />
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between mb-4">
                     <div className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary/40" />
                        <span className="text-[11px] font-medium text-muted-foreground">#{session.channelName}</span>
                     </div>
                     <span className="text-[11px] font-black text-foreground/80 font-mono">
                        {formatDuration(session.totalDuration || (session.active ? Date.now() - new Date(session.startedAt || Date.now()).getTime() : 0))}
                     </span>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-border/10">
                    <div className="flex items-center gap-1.5">
                       <Clock size={10} className="text-muted-foreground/30" />
                       <span className="text-[10px] font-bold text-muted-foreground/40">{formatTime(session.startedAt)} {session.endedAt ? `→ ${formatTime(session.endedAt)}` : "→ Presente"}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1">
                        <Users size={10} className="text-muted-foreground/30" />
                        <span className="text-[10px] font-black text-muted-foreground/40">{session.participants?.length || 0}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Activity size={10} className="text-muted-foreground/30" />
                        <span className="text-[10px] font-black text-muted-foreground/40">{session.events?.length || 0}</span>
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}


import { useState, useEffect, useMemo } from "react"
import { useSearchParams, useNavigate } from "react-router-dom"
import {
  ArrowLeft,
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
  Loader2,
  Radio,
  ChevronDown,
  ChevronUp,
  Copy,
  Calendar,
  Shield,
  Zap,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { useWSEvent } from "@/hooks/use-websocket"
import { api } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import type { CallSession, VoiceEvent, CallParticipant } from "@/types/monitoring"

const EVENT_ICONS: Record<string, { icon: React.ReactNode; color: string; bg: string; label: string }> = {
  join: { icon: <Phone size={14} />, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20", label: "entrou na call" },
  leave: { icon: <PhoneOff size={14} />, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20", label: "saiu da call" },
  move: { icon: <ArrowRight size={14} />, color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20", label: "mudou de canal" },
  camera_on: { icon: <Camera size={14} />, color: "text-violet-400", bg: "bg-violet-500/10 border-violet-500/20", label: "ligou a câmera" },
  camera_off: { icon: <CameraOff size={14} />, color: "text-zinc-400", bg: "bg-zinc-500/10 border-zinc-500/20", label: "desligou a câmera" },
  screen_on: { icon: <Monitor size={14} />, color: "text-cyan-400", bg: "bg-cyan-500/10 border-cyan-500/20", label: "compartilhou tela" },
  screen_off: { icon: <MonitorOff size={14} />, color: "text-zinc-400", bg: "bg-zinc-500/10 border-zinc-500/20", label: "parou de compartilhar tela" },
  mute: { icon: <MicOff size={14} />, color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/20", label: "mutou" },
  unmute: { icon: <Mic size={14} />, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20", label: "desmutou" },
  deaf: { icon: <VolumeX size={14} />, color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/20", label: "ensurdeceu" },
  undeaf: { icon: <Volume2 size={14} />, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20", label: "desensurdeceu" },
  server_mute: { icon: <MicOff size={14} />, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20", label: "foi mutado pelo servidor" },
  server_unmute: { icon: <Mic size={14} />, color: "text-green-400", bg: "bg-green-500/10 border-green-500/20", label: "foi desmutado pelo servidor" },
  server_deaf: { icon: <VolumeX size={14} />, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20", label: "foi ensurdecido pelo servidor" },
  server_undeaf: { icon: <Volume2 size={14} />, color: "text-green-400", bg: "bg-green-500/10 border-green-500/20", label: "foi desensurdecido pelo servidor" },
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
}

function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
}

function formatDuration(ms: number): string {
  if (ms <= 0) return "0s"
  const s = Math.floor(ms / 1000)
  const m = Math.floor(s / 60)
  const h = Math.floor(m / 60)
  if (h > 0) return `${h}h ${m % 60}m ${s % 60}s`
  if (m > 0) return `${m}m ${s % 60}s`
  return `${s}s`
}

function calcDurationBetween(startType: string, endType: string, events: VoiceEvent[] = [], userId: string): number {
  if (!events || !Array.isArray(events)) return 0
  let total = 0
  let lastStart: number | null = null
  for (const e of events) {
    if (e.userId !== userId) continue
    if (e.type === startType && lastStart === null) {
      lastStart = new Date(e.timestamp).getTime()
    } else if (e.type === endType && lastStart !== null) {
      total += new Date(e.timestamp).getTime() - lastStart
      lastStart = null
    }
  }
  if (lastStart !== null) {
    total += Date.now() - lastStart
  }
  return total
}

export default function PaginaSessao() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const userId = searchParams.get("userId")
  const sessionId = searchParams.get("sessionId")

  const [session, setSession] = useState<CallSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [showParticipants, setShowParticipants] = useState(true)

  const [, forceUpdate] = useState(0)
  useEffect(() => {
    if (!session?.active) return
    const int = setInterval(() => forceUpdate(v => v + 1), 1000)
    return () => clearInterval(int)
  }, [session?.active])

  useEffect(() => {
    if (!userId || !sessionId) return
    setLoading(true)
    api.getSessionDetail(userId, sessionId).then(res => {
      setSession(res.data as CallSession)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [userId, sessionId])

  useWSEvent<VoiceEvent>("monitoring:voice_event", (event) => {
    if (!session?.active) return
    if (event.guildId !== session.guildId) return

    setSession(prev => {
      if (!prev) return prev
      const updated = { ...prev, events: [...prev.events, event] }

      if (event.userId !== prev.userId) {
        const pIdx = updated.participants.findIndex(p => p.userId === event.userId)
        if (event.type === "join" && pIdx === -1) {
          updated.participants = [...updated.participants, {
            userId: event.userId,
            username: event.globalName || event.username,
            avatar: null,
            avatarUrl: event.avatarUrl || undefined,
            globalName: event.globalName || null,
            joinedAt: event.timestamp,
            totalTime: 0,
            events: [event],
          }]
        } else if (pIdx >= 0) {
          const p = { ...updated.participants[pIdx] }
          p.events = [...p.events, event]
          if (event.type === "leave") {
            p.leftAt = event.timestamp
            p.totalTime += new Date(event.timestamp).getTime() - new Date(p.joinedAt).getTime()
          }
          updated.participants = [...updated.participants]
          updated.participants[pIdx] = p
        }
      }

      updated.totalDuration = Date.now() - new Date(updated.startedAt).getTime()
      return updated
    })
  })

  useWSEvent<CallSession>("monitoring:session_end", (ended) => {
    if (ended.id === session?.id) {
      setSession(ended)
    }
  })

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!session) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary/20">
          <Activity size={32} className="text-muted-foreground/30" />
        </div>
        <p className="text-sm font-bold text-muted-foreground/40">Sessão não encontrada</p>
        <Button variant="outline" size="sm" className="rounded-xl" onClick={() => navigate("/monitoramento")}>
          <ArrowLeft size={14} className="mr-2" /> Voltar ao Painel
        </Button>
      </div>
    )
  }

  const duration = session.active
    ? Date.now() - new Date(session.startedAt).getTime()
    : session.totalDuration

  const cameraTime = calcDurationBetween("camera_on", "camera_off", session.events, session.userId)
  const screenTime = calcDurationBetween("screen_on", "screen_off", session.events, session.userId)
  const muteTime = calcDurationBetween("mute", "unmute", session.events, session.userId)

  return (
    <div className="flex h-full flex-col overflow-hidden -m-6 bg-sidebar/5 rounded-3xl border border-border/20 shadow-2xl">
      {/* ── Header Premium ── */}
      <div className="border-b border-border/20 px-8 py-6 bg-card/40 backdrop-blur-xl">
        <div className="flex items-center gap-6">
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-10 w-10 rounded-xl hover:bg-secondary/60 transition-all shrink-0" 
            onClick={() => navigate("/monitoramento")}
          >
            <ArrowLeft size={20} />
          </Button>

          <div className="flex items-center gap-4 flex-1 min-w-0">
            {session.guildIcon ? (
              <img src={session.guildIcon} alt="" className="h-14 w-14 rounded-2xl ring-2 ring-border/30 shadow-lg" />
            ) : (
              <div className="h-14 w-14 rounded-2xl bg-secondary ring-2 ring-border/30 flex items-center justify-center text-xl font-black">
                {(session.guildName?.[0] || "S")}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-xl font-black tracking-tight text-foreground truncate">{session.guildName}</h1>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[11px] font-bold text-primary px-2 py-0.5 rounded-lg bg-primary/10 tracking-widest uppercase">#{session.channelName}</span>
                <span className="text-[11px] text-muted-foreground/60 font-medium">Monitorando: <span className="text-foreground">{session.username}</span></span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            {session.active ? (
              <div className="flex items-center gap-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 px-5 py-2.5 shadow-lg shadow-emerald-900/10">
                <Radio size={16} className="text-emerald-400 animate-pulse" />
                <span className="text-lg font-black text-emerald-400 font-mono tracking-tighter">
                  {formatDuration(duration || (session.active ? Date.now() - new Date(session.startedAt || Date.now()).getTime() : 0))}
                </span>
              </div>
            ) : (
              <div className="text-right">
                <p className="text-lg font-black text-foreground font-mono tracking-tighter">{formatDuration(duration)}</p>
                <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground/40 uppercase tracking-widest mt-0.5">
                  <Calendar size={10} />
                  {formatFullDate(session.startedAt)}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Stats Summary Grid ── */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mt-8">
          {[
            { label: "Duração", value: formatDuration(duration), icon: Clock, color: "text-blue-400" },
            { label: "Câmera", value: formatDuration(cameraTime), icon: Camera, color: "text-violet-400" },
            { label: "Tela", value: formatDuration(screenTime), icon: Monitor, color: "text-cyan-400" },
            { label: "Mutado", value: formatDuration(muteTime), icon: MicOff, color: "text-orange-400" },
            { label: "Participantes", value: session.participants.length, icon: Users, color: "text-emerald-400" },
            { label: "Eventos", value: session.events.length, icon: Activity, color: "text-rose-400" },
          ].map((stat, i) => (
            <div key={i} className="rounded-2xl border border-border/30 bg-secondary/5 px-4 py-3 group hover:border-primary/20 transition-all">
              <div className="flex items-center gap-3 mb-1">
                <stat.icon size={12} className={cn("shrink-0", stat.color)} />
                <span className="text-[9px] font-black uppercase tracking-[0.15em] text-muted-foreground/40">{stat.label}</span>
              </div>
              <p className="text-sm font-black text-foreground">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* ── Timeline Center ── */}
        <div className="flex-1 overflow-y-auto sidebar-nav-scroll bg-card/10">
          <div className="px-8 py-6">
            <div className="flex items-center gap-3 mb-8">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Activity size={18} />
              </div>
              <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Fluxo da Sessão</h3>
            </div>

            <div className="relative pl-12">
              {/* Main Timeline Thread */}
              <div className="absolute left-[34px] top-0 bottom-0 w-1 bg-gradient-to-b from-primary/30 via-border/40 to-transparent rounded-full" />

              <div className="space-y-6">
                {session.events.map((event, i) => {
                  const meta = EVENT_ICONS[event.type] || {
                    icon: <Activity size={14} />,
                    color: "text-zinc-400",
                    bg: "bg-zinc-500/10 border-zinc-500/20",
                    label: event.type,
                  }

                  let durationNote = ""
                  // ... logic remains same for duration calculation ...
                  if (event.type === "camera_on" || event.type === "screen_on" || event.type === "mute" || event.type === "deaf") {
                    const offType = event.type.replace("_on", "_off").replace("mute", "unmute").replace("deaf", "undeaf")
                    const nextOff = session.events.slice(i + 1).find(e => e.userId === event.userId && e.type === offType)
                    if (nextOff) {
                      const dur = new Date(nextOff.timestamp).getTime() - new Date(event.timestamp).getTime()
                      durationNote = `(total: ${formatDuration(dur)})`
                    } else if (session.active) {
                      const dur = Date.now() - new Date(event.timestamp).getTime()
                      durationNote = `(${formatDuration(dur)} e contando)`
                    }
                  }

                  if (event.type === "leave") {
                    const joinEvent = [...session.events.slice(0, i)].reverse().find(e => e.userId === event.userId && e.type === "join")
                    if (joinEvent) {
                      const dur = new Date(event.timestamp).getTime() - new Date(joinEvent.timestamp).getTime()
                      durationNote = `(ficou ${formatDuration(dur)} na call)`
                    }
                  }

                  return (
                    <div key={event.id} className="relative group animate-in fade-in slide-in-from-left-4 duration-500" style={{ animationDelay: `${i * 10}ms` }}>
                      <div className={cn(
                        "absolute -left-[23px] top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-4 border-sidebar shadow-lg transition-transform group-hover:scale-110",
                        meta.bg
                      )}>
                        <span className={meta.color}>{meta.icon}</span>
                      </div>

                      <div className="rounded-2xl border border-border/20 bg-card/40 p-4 hover:bg-card/60 transition-all">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-bold text-foreground">
                              {event.username} <span className="text-muted-foreground/40 font-medium lowercase tracking-tight">{meta.label}</span>
                              {durationNote && (
                                <span className="ml-2 text-[10px] font-black uppercase tracking-widest text-primary/60">{durationNote}</span>
                              )}
                            </p>
                            <p className="text-[10px] text-muted-foreground/30 font-medium mt-1">
                              #{event.channelName}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                             <p className="text-[11px] font-black text-muted-foreground/20 font-mono tracking-widest">
                                {formatTime(event.timestamp)}
                             </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}

                {!session.active && session.events.length > 0 && (
                  <div className="relative pl-0">
                    <div className="absolute -left-[23px] top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-4 border-sidebar bg-secondary/80 text-muted-foreground shadow-lg">
                      <Clock size={16} />
                    </div>
                    <div className="rounded-2xl border border-border/20 bg-secondary/10 p-4">
                      <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/40">Sessão encerrada definitivamente</p>
                      <p className="text-[13px] font-bold text-foreground mt-1">Duração total monitorada: {formatDuration(duration)}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Right Sidebar Participants ── */}
        <div className="w-[420px] border-l border-border/20 flex flex-col overflow-hidden bg-card/20 backdrop-blur-xl">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border/20 bg-card/40">
            <div className="flex items-center gap-2">
              <Users size={14} className="text-primary" />
              <span className="text-[11px] font-black uppercase tracking-widest text-foreground">
                Participantes ({session.participants?.length || 0})
              </span>
            </div>
            {session.active && (
              <div className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-emerald-400">
                <Radio size={8} className="animate-pulse" /> Live
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 sidebar-nav-scroll">
            {session.participants.map((participant) => (
              <ParticipantCard
                key={participant.userId}
                participant={participant}
                sessionActive={session.active}
                allEvents={session.events}
              />
            ))}

            {session.participants.length === 0 && (
              <div className="flex flex-col items-center justify-center h-48 opacity-20">
                <Users size={40} className="mb-2" />
                <p className="text-[10px] font-black uppercase tracking-widest">Nenhum participante capturado</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function ParticipantCard({
  participant,
  sessionActive,
  allEvents,
}: {
  participant: CallParticipant
  sessionActive: boolean
  allEvents: VoiceEvent[]
}) {
  const [copied, setCopied] = useState(false)
  const isInCall = !participant.leftAt
  const totalTime = isInCall && sessionActive
    ? participant.totalTime + (Date.now() - new Date(participant.joinedAt).getTime())
    : participant.totalTime

  const cameraTime = calcDurationBetween("camera_on", "camera_off", allEvents, participant.userId)
  const screenTime = calcDurationBetween("screen_on", "screen_off", allEvents, participant.userId)
  const muteCount = participant.events.filter(e => e.type === "mute").length

  const avatarUrl = participant.avatarUrl
    || (participant.avatar
      ? `https://cdn.discordapp.com/avatars/${participant.userId}/${participant.avatar}.png?size=64`
      : undefined)

  const hasCameraOn = (() => {
    for (let i = participant.events.length - 1; i >= 0; i--) {
      if (participant.events[i].type === "camera_on") return true
      if (participant.events[i].type === "camera_off") return false
    }
    return false
  })()

  const hasScreenOn = (() => {
    for (let i = participant.events.length - 1; i >= 0; i--) {
      if (participant.events[i].type === "screen_on") return true
      if (participant.events[i].type === "screen_off") return false
    }
    return false
  })()

  const copyId = () => {
    navigator.clipboard.writeText(participant.userId)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className={cn(
      "rounded-2xl border px-4 py-4 transition-all group",
      isInCall ? "border-emerald-500/30 bg-emerald-500/5 shadow-lg shadow-emerald-900/5" : "border-border/30 bg-secondary/10"
    )}>
      <div className="flex items-center gap-3 mb-4">
        <div className="relative">
          <Avatar className="h-10 w-10 border-2 border-border/20 group-hover:scale-105 transition-transform">
            <AvatarImage src={avatarUrl} />
            <AvatarFallback className="bg-secondary font-black text-xs">{(participant.username?.[0] || "?").toUpperCase()}</AvatarFallback>
          </Avatar>
          {isInCall && <div className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-4 border-sidebar bg-emerald-500 shadow-sm" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-bold truncate text-foreground">{participant.globalName || participant.username}</span>
            {isInCall && hasCameraOn && (
              <span className="flex items-center gap-1 text-[8px] font-black uppercase tracking-widest text-violet-400 bg-violet-500/10 px-1.5 py-0.5 rounded-md">
                <Camera size={8} />
              </span>
            )}
          </div>
          <button
            onClick={copyId}
            className="flex items-center gap-1.5 text-[10px] text-muted-foreground/30 hover:text-foreground transition-colors mt-0.5"
          >
            <span className="font-mono font-bold tracking-widest">{participant.userId}</span>
            <Copy size={8} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            {copied && <span className="text-emerald-400 font-bold uppercase tracking-widest text-[8px]">ID copiado</span>}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-secondary/20 p-2 border border-border/20">
           <div className="flex items-center gap-1.5 mb-0.5">
              <Clock size={10} className="text-muted-foreground/30" />
              <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/40">Duração</span>
           </div>
           <p className="text-[11px] font-bold text-foreground">{formatDuration(totalTime)}</p>
        </div>
        <div className="rounded-xl bg-secondary/20 p-2 border border-border/20">
           <div className="flex items-center gap-1.5 mb-0.5">
              <Activity size={10} className="text-muted-foreground/30" />
              <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/40">Eventos</span>
           </div>
           <p className="text-[11px] font-bold text-foreground">{participant.events.length}</p>
        </div>
      </div>

      {(cameraTime > 0 || screenTime > 0 || muteCount > 0) && (
        <div className="flex flex-wrap gap-2 mt-3">
          {cameraTime > 0 && (
            <div className="flex items-center gap-1.5 bg-violet-500/10 px-2 py-1 rounded-lg border border-violet-500/20">
               <Camera size={10} className="text-violet-400" />
               <span className="text-[10px] font-bold text-violet-400">{formatDuration(cameraTime)}</span>
            </div>
          )}
          {screenTime > 0 && (
            <div className="flex items-center gap-1.5 bg-cyan-500/10 px-2 py-1 rounded-lg border border-cyan-500/20">
               <Monitor size={10} className="text-cyan-400" />
               <span className="text-[10px] font-bold text-cyan-400">{formatDuration(screenTime)}</span>
            </div>
          )}
          {muteCount > 0 && (
            <div className="flex items-center gap-1.5 bg-yellow-500/10 px-2 py-1 rounded-lg border border-yellow-500/20">
               <MicOff size={10} className="text-yellow-400" />
               <span className="text-[10px] font-bold text-yellow-400">{muteCount}× mutou</span>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between mt-4 pt-3 border-t border-border/10 text-[9px] font-bold text-muted-foreground/30 uppercase tracking-widest">
        <span>Início: {formatTime(participant.joinedAt)}</span>
        <span>{participant.leftAt ? `Fim: ${formatTime(participant.leftAt)}` : "Ativo agora"}</span>
      </div>
    </div>
  )
}

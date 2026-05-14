
import { useState, useEffect, useRef } from "react"
import {
  Lock,
  Loader2,
  AlertTriangle,
  StopCircle,
  UserPlus,
  UserX,
  CheckCircle2,
  X,
  Shield,
  Users,
  ShieldAlert,
  ShieldCheck,
  Search,
  Radio,
  Settings2,
  Activity,
  Zap,
  Info,
  Hash,
  RotateCcw,
  UserCheck,
  UserMinus,
  Plus,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ChannelPicker } from "@/components/channel-picker"
import { useTokens } from "@/hooks/use-tokens"
import { useWSEvent } from "@/hooks/use-websocket"
import { api } from "@/lib/api-client"
import { ws } from "@/lib/ws-client"
import { cn } from "@/lib/utils"
import type { WSToolProgress, WSToolCompleted, WSToolError, WSUnauthorizedAttempt } from "@/types/websocket"

type Phase = "idle" | "running" | "completed" | "error"

interface AuthorizedUser {
  id: string
  username: string
  globalName?: string | null
  avatar?: string | null
  discriminator?: string
}

interface PendingUser {
  id: string
  username: string
  globalName?: string | null
  avatar: string | null
  discriminator?: string
  timestamp: number
}

interface ChannelMember {
  id: string
  username: string
  globalName?: string | null
  avatar: string | null
  mute: boolean
  deaf: boolean
  selfMute: boolean
  selfDeaf: boolean
}

function displayName(u: { username: string; globalName?: string | null }) {
  return u.globalName || u.username
}

export default function PaginaPrivarCall() {
  const { activeToken } = useTokens()
  const [channelId, setChannelId] = useState("")
  const [userIdInput, setUserIdInput] = useState("")
  const [authorizedUsers, setAuthorizedUsers] = useState<AuthorizedUser[]>([])
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([])
  const [channelMembers, setChannelMembers] = useState<ChannelMember[]>([])
  
  const [taskId, setTaskId] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>("idle")
  const [channelName, setChannelName] = useState("")
  const [guildName, setGuildName] = useState("")
  const [guildIcon, setGuildIcon] = useState<string | null>(null)
  const [disconnections, setDisconnections] = useState(0)
  const [starting, setStarting] = useState(false)
  const [addingUser, setAddingUser] = useState(false)
  const [loadingChannelMembers, setLoadingChannelMembers] = useState(false)
  const [error, setError] = useState("")
  const [userInputError, setUserInputError] = useState("")
  const membersIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Reattach running task on mount
  useEffect(() => {
    api.getRunningTasks().then((res) => {
      const tasks = (res.data || []) as any[]
      const running = tasks.find((t: any) => t.tool === 'call-utils' && t.config?.action === 'private-call')
      if (running) {
        setTaskId(running.id)
        setChannelName(running.config?.channelName || "")
        setGuildName(running.config?.guildName || "")
        setGuildIcon(running.config?.guildIcon || null)
        setChannelId(running.config?.channelId || "")
        setAuthorizedUsers(running.config?.authorizedUsers || [])
        setDisconnections(running.progress || 0)
        setPhase("running")
      }
    }).catch(() => {})
  }, [])

  // Poll channel members while running
  useEffect(() => {
    if (phase !== "running" || !channelId) return
    const fetch = () => {
      api.get(`/tools/call-utils/channel/${channelId}/members`)
        .then((res) => setChannelMembers((res.data as ChannelMember[]) || []))
        .catch(() => {})
    }
    fetch()
    membersIntervalRef.current = setInterval(fetch, 5000)
    return () => { if (membersIntervalRef.current) clearInterval(membersIntervalRef.current) }
  }, [phase, channelId])

  useWSEvent<WSToolProgress>("tool:progress", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setDisconnections(data.progress || 0)
    setPhase("running")
  })

  useWSEvent<WSToolCompleted>("tool:completed", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setPhase("completed")
    if (membersIntervalRef.current) clearInterval(membersIntervalRef.current)
  })

  useWSEvent<WSToolError>("tool:error", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setError(data.error || "Erro desconhecido")
    setPhase("error")
    if (membersIntervalRef.current) clearInterval(membersIntervalRef.current)
  })

  useWSEvent<WSUnauthorizedAttempt>("call:unauthorized-attempt", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setPendingUsers((prev) => {
      const filtered = prev.filter((u) => u.id !== data.user.id)
      return [{ ...data.user, timestamp: data.timestamp }, ...filtered].slice(0, 10)
    })
  })

  const fetchUserInfo = async (userId: string): Promise<AuthorizedUser | null> => {
    try {
      const res = await api.get<{ id: string; username: string; globalName: string | null; discriminator: string; avatar: string | null }>(
        `/tools/call-utils/user/${userId}`
      )
      const u = res.data as any
      return { id: u.id, username: u.username, globalName: u.globalName, avatar: u.avatar, discriminator: u.discriminator }
    } catch {
      return null
    }
  }

  const addUserId = async () => {
    const id = userIdInput.trim()
    if (!id) return
    if (authorizedUsers.some((u) => u.id === id)) {
      setUserInputError("Usuário já adicionado")
      return
    }
    setAddingUser(true)
    setUserInputError("")
    const user = await fetchUserInfo(id)
    if (!user) {
      setUserInputError("Usuário não encontrado")
      setAddingUser(false)
      return
    }
    setAuthorizedUsers((prev) => [...prev, user])
    if (taskId) {
      api.post(`/tools/call-utils/${taskId}/authorize`, { userId: id }).catch(() => {})
    }
    setUserIdInput("")
    setAddingUser(false)
  }

  const removeUserId = (id: string) => {
    setAuthorizedUsers((prev) => prev.filter((u) => u.id !== id))
    if (taskId) {
      api.post(`/tools/call-utils/${taskId}/unauthorize`, { userId: id }).catch(() => {})
    }
  }

  const loadChannelMembers = async () => {
    if (!channelId.trim()) return
    setLoadingChannelMembers(true)
    try {
      const res = await api.get(`/tools/call-utils/channel/${channelId.trim()}/members`)
      const members = (res.data as ChannelMember[]) || []
      const newUsers: AuthorizedUser[] = []
      for (const member of members) {
        if (!authorizedUsers.some((u) => u.id === member.id)) {
          newUsers.push({
            id: member.id,
            username: member.username,
            globalName: member.globalName,
            avatar: member.avatar,
          })
        }
      }
      setAuthorizedUsers((prev) => [...prev, ...newUsers])
    } catch {
      setUserInputError("Erro ao buscar membros do canal")
    } finally {
      setLoadingChannelMembers(false)
    }
  }

  const authorizePendingUser = async (user: PendingUser) => {
    if (authorizedUsers.some((u) => u.id === user.id)) {
      setPendingUsers((prev) => prev.filter((u) => u.id !== user.id))
      return
    }
    setAuthorizedUsers((prev) => [...prev, { id: user.id, username: user.username, globalName: user.globalName, avatar: user.avatar, discriminator: user.discriminator }])
    setPendingUsers((prev) => prev.filter((u) => u.id !== user.id))
    if (taskId) {
      api.post(`/tools/call-utils/${taskId}/authorize`, { userId: user.id }).catch(() => {})
    }
  }

  const denyPendingUser = (userId: string) => {
    setPendingUsers((prev) => prev.filter((u) => u.id !== userId))
  }

  const handleStart = async () => {
    if (!activeToken || !channelId.trim() || authorizedUsers.length === 0) return
    setStarting(true)
    setError("")
    try {
      const res = await api.runTool("call-utils", {
        tokenId: activeToken.id,
        action: "private-call",
        channelId: channelId.trim(),
        userIds: authorizedUsers.map((u) => u.id),
      })
      const data = res.data as { taskId: string; channelName: string; guildName: string; guildIcon: string | null; disconnections: number }
      setTaskId(data.taskId)
      setChannelName(data.channelName)
      setGuildName(data.guildName)
      setGuildIcon(data.guildIcon)
      setDisconnections(data.disconnections || 0)
      setPhase("running")
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao iniciar")
      setPhase("error")
    } finally {
      setStarting(false)
    }
  }

  const handleCancel = () => {
    if (taskId) ws.cancelTask(taskId)
  }

  const handleReset = () => {
    setPhase("idle")
    setTaskId(null)
    setError("")
    setDisconnections(0)
    setChannelName("")
    setGuildName("")
    setGuildIcon(null)
    setPendingUsers([])
    setChannelMembers([])
  }

  if (phase === "idle") {
    return (
      <div className="space-y-6">
        <div className="home-fade-in home-stagger-1 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
              <Lock size={24} className="text-indigo-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Privar Call</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Controle total sobre quem pode permanecer na sua call.</p>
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
              <p className="text-[12px] text-yellow-400/60 font-medium">Conecte uma conta antes de privar o canal.</p>
            </div>
          </div>
        )}

        <div className="home-fade-in home-stagger-2 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-8">
              <div className="mb-8 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                  <Settings2 size={18} className="text-primary" />
                </div>
                <div>
                  <h2 className="text-[15px] font-bold text-foreground">Configuração do Canal</h2>
                  <p className="text-[11px] text-muted-foreground/40 font-medium">Selecione o canal de voz alvo.</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-2.5">
                  <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                    Canal de Voz
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                      <Hash size={18} />
                    </div>
                    <Input
                      placeholder="ID do canal de voz..."
                      value={channelId}
                      onChange={(e) => setChannelId(e.target.value)}
                      className="h-12 pl-12 pr-12 border-border/30 bg-secondary/30 rounded-xl focus:ring-primary/20 font-mono text-[13px]"
                      disabled={!activeToken}
                    />
                    <div className="absolute inset-y-0 right-2 flex items-center">
                      <ChannelPicker onSelect={setChannelId} disabled={!activeToken} type="voice" embedded />
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                    Usuários Autorizados
                  </label>
                  <div className="flex gap-2 group">
                    <div className="relative flex-1">
                      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                        <UserPlus size={18} />
                      </div>
                      <Input
                        placeholder="ID do usuário para autorizar..."
                        value={userIdInput}
                        onChange={(e) => { setUserIdInput(e.target.value); setUserInputError("") }}
                        onKeyDown={(e) => e.key === "Enter" && addUserId()}
                        className="h-14 pl-12 border-border/30 bg-secondary/10 rounded-2xl focus:ring-primary/20 font-mono text-[13px]"
                        disabled={!activeToken || addingUser}
                      />
                    </div>
                    <Button onClick={addUserId} variant="outline" className="h-14 w-14 rounded-2xl border-border/30 bg-secondary/10" disabled={!userIdInput.trim() || !activeToken || addingUser}>
                      {addingUser ? <Loader2 size={20} className="animate-spin" /> : <Plus size={20} />}
                    </Button>
                    <Button onClick={loadChannelMembers} variant="outline" className="h-14 w-14 rounded-2xl border-border/30 bg-secondary/10" disabled={!channelId.trim() || !activeToken || loadingChannelMembers}>
                      {loadingChannelMembers ? <Loader2 size={20} className="animate-spin" /> : <Users size={20} />}
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 p-4">
                  <Info size={18} className="shrink-0 text-indigo-400" />
                  <p className="text-[12px] text-indigo-400/80 font-medium leading-relaxed">
                    O bot removerá instantaneamente qualquer usuário que não esteja na lista de autorizados assim que ele entrar no canal.
                  </p>
                </div>

                {error && (
                  <div className="flex items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/5 p-4">
                    <X size={18} className="shrink-0 text-red-400" />
                    <span className="text-[13px] font-medium text-red-400/80">{error}</span>
                  </div>
                )}

                <Button
                  onClick={handleStart}
                  disabled={starting || !activeToken || !channelId.trim() || authorizedUsers.length === 0}
                  className="h-16 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[16px] rounded-2xl shadow-xl shadow-indigo-900/20 transition-all"
                >
                  {starting ? <Loader2 size={24} className="mr-3 animate-spin" /> : <Lock size={24} className="mr-3" />}
                  {starting ? "Iniciando..." : "Privar Canal Agora"}
                </Button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6 flex flex-col h-full max-h-[600px]">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                    <ShieldCheck size={18} className="text-primary" />
                  </div>
                  <h3 className="text-[14px] font-bold text-foreground">Autorizados</h3>
                </div>
                <span className="px-2 py-0.5 rounded-lg bg-secondary/30 text-[10px] font-black text-muted-foreground uppercase">
                  {authorizedUsers.length} TOTAL
                </span>
              </div>

              <div className="flex-1 overflow-y-auto pr-2 space-y-2 custom-scrollbar">
                {authorizedUsers.map((user) => (
                  <div key={user.id} className="group flex items-center gap-3 p-3 rounded-2xl border border-border/20 bg-secondary/5 hover:bg-secondary/10 transition-all">
                    <Avatar className="h-10 w-10 border border-border/50">
                      <AvatarImage src={user.avatar || undefined} />
                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                        {displayName(user).charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-bold text-foreground truncate">{displayName(user)}</p>
                      <p className="text-[10px] font-mono text-muted-foreground/40">{user.id}</p>
                    </div>
                    <button
                      onClick={() => removeUserId(user.id)}
                      className="opacity-0 group-hover:opacity-100 h-8 w-8 flex items-center justify-center rounded-lg hover:bg-red-500/10 hover:text-red-400 text-muted-foreground transition-all"
                    >
                      <UserMinus size={16} />
                    </button>
                  </div>
                ))}
                {authorizedUsers.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-40 text-center space-y-3">
                    <div className="h-12 w-12 rounded-2xl bg-secondary/20 flex items-center justify-center text-muted-foreground/20">
                      <Users size={24} />
                    </div>
                    <p className="text-[12px] text-muted-foreground/30 font-medium italic">Nenhum usuário<br/>autorizado ainda.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (phase === "running") {
    const unauthorizedInCall = channelMembers.filter(
      (m) => !authorizedUsers.some((u) => u.id === m.id)
    )

    return (
      <div className="space-y-6">
        <div className="home-fade-in flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-400">
              <Activity size={24} className="animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Canal Privado</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Monitoramento ativo em {channelName || "Canal"}</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40">Desconexões</p>
              <p className="text-2xl font-black text-indigo-400 tabular-nums">{disconnections}</p>
            </div>
            <Button onClick={handleCancel} variant="outline" className="h-12 border-red-500/20 text-red-400 hover:bg-red-500/5 px-6 rounded-xl font-bold">
              <StopCircle size={18} className="mr-2" /> Parar
            </Button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Coluna de Autorizados */}
          <div className="lg:col-span-8 rounded-3xl border border-border/30 bg-card/40 p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <ShieldCheck size={18} className="text-emerald-400" />
                <h3 className="text-[15px] font-bold text-foreground">Gerenciar Autorizados</h3>
              </div>
              <div className="flex gap-2">
                 <div className="relative">
                  <Input
                    placeholder="ID do usuário..."
                    value={userIdInput}
                    onChange={(e) => { setUserIdInput(e.target.value); setUserInputError("") }}
                    onKeyDown={(e) => e.key === "Enter" && addUserId()}
                    className="h-9 w-48 pl-8 border-border/30 bg-secondary/10 rounded-xl text-[11px]"
                  />
                  <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/40" />
                </div>
                <Button onClick={addUserId} size="sm" className="h-9 rounded-xl px-4" disabled={!userIdInput.trim() || addingUser}>
                   {addingUser ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
              {authorizedUsers.map((user) => {
                const inCall = channelMembers.some((m) => m.id === user.id)
                return (
                  <div key={user.id} className="group flex items-center gap-3 p-3 rounded-2xl border border-border/20 bg-secondary/5 transition-all">
                    <div className="relative">
                      <Avatar className="h-10 w-10 border border-border/50">
                        <AvatarImage src={user.avatar || undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                          {displayName(user).charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className={cn("absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card", inCall ? "bg-emerald-500 animate-pulse" : "bg-secondary")} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-bold text-foreground truncate">{displayName(user)}</p>
                      <p className="text-[10px] font-mono text-muted-foreground/40 uppercase tracking-tighter">{inCall ? "Conectado" : "Offline"}</p>
                    </div>
                    <button
                      onClick={() => removeUserId(user.id)}
                      className="opacity-0 group-hover:opacity-100 h-8 w-8 flex items-center justify-center rounded-lg hover:bg-red-500/10 hover:text-red-400 text-muted-foreground transition-all"
                    >
                      <UserMinus size={16} />
                    </button>
                  </div>
                )
              })}
            </div>
            
            {unauthorizedInCall.length > 0 && (
              <div className="mt-8 pt-8 border-t border-border/30">
                <div className="flex items-center gap-3 mb-4">
                  <ShieldAlert size={18} className="text-red-400" />
                  <h3 className="text-[14px] font-bold text-red-400">Removendo Invasores ({unauthorizedInCall.length})</h3>
                </div>
                <div className="space-y-2">
                  {unauthorizedInCall.map((m) => (
                    <div key={m.id} className="flex items-center gap-3 p-3 rounded-2xl border border-red-500/10 bg-red-500/5 animate-pulse">
                      <Avatar className="h-9 w-9 border border-red-500/20">
                        <AvatarImage src={m.avatar || undefined} />
                        <AvatarFallback className="bg-red-500/10 text-red-400 text-xs font-bold">
                          {(m.globalName || m.username).charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-bold text-red-400 truncate">{m.globalName || m.username}</p>
                        <p className="text-[10px] font-mono text-red-400/40 uppercase tracking-widest font-black">Expulsando...</p>
                      </div>
                      <Button
                        onClick={() => {
                          const newUser = { id: m.id, username: m.username, globalName: m.globalName, avatar: m.avatar }
                          setAuthorizedUsers((prev) => [...prev, newUser])
                          if (taskId) api.post(`/tools/call-utils/${taskId}/authorize`, { userId: m.id }).catch(() => {})
                        }}
                        variant="outline"
                        size="sm"
                        className="h-8 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                      >
                        <CheckCircle2 size={14} className="mr-2" /> Autorizar
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Coluna de Tentativas */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6 flex flex-col h-full max-h-[600px]">
              <div className="flex items-center gap-3 mb-6">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/10">
                  <Activity size={18} className="text-orange-400" />
                </div>
                <h3 className="text-[14px] font-bold text-foreground">Últimas Tentativas</h3>
              </div>

              <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                {pendingUsers.map((user) => (
                  <div key={user.id + user.timestamp} className="p-4 rounded-2xl border border-border/20 bg-secondary/5 animate-in fade-in slide-in-from-right-4">
                    <div className="flex items-center gap-3 mb-4">
                      <Avatar className="h-10 w-10 border border-border/50">
                        <AvatarImage src={user.avatar || undefined} />
                        <AvatarFallback className="bg-red-500/10 text-red-400 text-xs font-bold">
                          {displayName(user).charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-bold text-foreground truncate">{displayName(user)}</p>
                        <p className="text-[10px] font-mono text-muted-foreground/40">{user.id}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => authorizePendingUser(user)}
                        className="flex-1 h-9 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold"
                      >
                        Autorizar
                      </Button>
                      <Button
                        onClick={() => denyPendingUser(user.id)}
                        variant="outline"
                        className="flex-1 h-9 border-border/50 hover:bg-red-500/10 hover:text-red-400 rounded-xl text-[11px] font-bold"
                      >
                        Descartar
                      </Button>
                    </div>
                  </div>
                ))}
                {pendingUsers.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-full py-20 text-center space-y-4 opacity-20">
                    <ShieldCheck size={48} className="text-indigo-400" />
                    <p className="text-[12px] font-bold text-foreground uppercase tracking-widest">Canal Seguro</p>
                  </div>
                )}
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
        <div className="rounded-[2.5rem] border border-emerald-500/20 bg-emerald-500/5 p-12 text-center">
          <div className="relative mx-auto w-fit mb-6">
            <div className="absolute -inset-4 rounded-full bg-emerald-500/20 blur-2xl animate-pulse" />
            <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-emerald-500 text-white shadow-2xl shadow-emerald-500/40 rotate-12">
              <CheckCircle2 size={48} />
            </div>
          </div>
          <h2 className="text-3xl font-black tracking-tight text-foreground">Sessão Encerrada</h2>
          <p className="mt-2 text-[15px] text-muted-foreground/60 font-medium">A privacidade foi desativada com sucesso. Total de {disconnections} intrusos removidos.</p>
          <Button onClick={handleReset} className="mt-12 h-12 px-8 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20">
            <RotateCcw size={18} className="mr-2" /> Nova Sessão
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="home-fade-in space-y-6">
      <div className="rounded-[2.5rem] border border-red-500/20 bg-red-500/5 p-12 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-red-500/10 text-red-400 mx-auto mb-6">
          <AlertTriangle size={44} />
        </div>
        <h2 className="text-2xl font-black tracking-tight text-foreground mb-2">Erro Crítico</h2>
        <div className="max-w-md mx-auto p-4 rounded-xl bg-red-500/10 border border-red-500/20">
          <p className="text-[13px] text-red-400 font-bold leading-relaxed">{error}</p>
        </div>
        <Button onClick={handleReset} className="mt-8 h-12 px-10 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20">
          Tentar Novamente
        </Button>
      </div>
    </div>
  )
}

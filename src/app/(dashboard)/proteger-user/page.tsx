

import { useState, useEffect } from "react"
import {
  Shield,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  StopCircle,
  Plus,
  X,
  Settings2,
  Activity,
  Zap,
  Info,
  Hash,
  UserCheck,
  Ban,
  RotateCcw,
  ShieldCheck,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { GuildPicker } from "@/components/guild-picker"
import { ChannelPicker } from "@/components/channel-picker"
import { useTokens } from "@/hooks/use-tokens"
import { useWSEvent } from "@/hooks/use-websocket"
import { api } from "@/lib/api-client"
import { ws } from "@/lib/ws-client"
import { cn } from "@/lib/utils"
import type { WSToolProgress, WSToolCompleted, WSToolError } from "@/types/websocket"

type Phase = "idle" | "running" | "completed" | "error"

export default function PaginaProtegerUser() {
  const { activeToken } = useTokens()
  const [userIdInput, setUserIdInput] = useState("")
  const [userIds, setUserIds] = useState<string[]>([])
  const [guildId, setGuildId] = useState("")
  const [starting, setStarting] = useState(false)

  const [taskId, setTaskId] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>("idle")
  const [status, setStatus] = useState("")
  const [usernames, setUsernames] = useState<string[]>([])
  const [guildName, setGuildName] = useState("")
  const [guildIcon, setGuildIcon] = useState<string | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    api.getRunningTasks().then(res => {
      const tasks = (res.data || []) as any[]
      const running = tasks.find((t: any) => t.tool === 'call-utils' && t.config?.action === 'protect')
      if (running) {
        setTaskId(running.id)
        setUsernames(running.config?.usernames || [])
        setGuildName(running.config?.guildName || '')
        setGuildIcon(running.config?.guildIcon || null)
        setUserIds(running.config?.userIds || [])
        setGuildId(running.config?.guildId || '')
        if (running.lastMessage) setStatus(running.lastMessage)
        else setStatus(`Proteção ativa para ${running.config?.usernames?.length || 0} usuários`)
        setPhase('running')
      }
    }).catch(() => {})
  }, [])

  useWSEvent<WSToolProgress>("tool:progress", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setStatus(data.message)
    setPhase("running")
  })

  useWSEvent<WSToolCompleted>("tool:completed", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setPhase("completed")
  })

  useWSEvent<WSToolError>("tool:error", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setError(data.error || "Erro desconhecido")
    setPhase("error")
  })

  const addUserId = () => {
    const id = userIdInput.trim()
    if (id && !userIds.includes(id)) {
      setUserIds((prev) => [...prev, id])
      setUserIdInput("")
    }
  }

  const removeUserId = (id: string) => {
    setUserIds((prev) => prev.filter((uid) => uid !== id))
  }

  const handleStart = async () => {
    if (!activeToken || userIds.length === 0 || !guildId.trim()) return
    setStarting(true)
    setError("")
    try {
      const res = await api.runTool("call-utils", {
        tokenId: activeToken.id,
        action: "protect",
        userIds,
        guildId: guildId.trim(),
      })
      const data = res.data as { taskId: string; usernames: string[]; guildName: string; guildIcon: string | null }
      setTaskId(data.taskId)
      setUsernames(data.usernames)
      setGuildName(data.guildName || '')
      setGuildIcon(data.guildIcon || null)
      setStatus(`Proteção ativa: ${data.usernames.length} usuários`)
      setPhase("running")
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro")
      setPhase("error")
    } finally {
      setStarting(false)
    }
  }

  const handleCancel = () => { if (taskId) ws.cancelTask(taskId) }
  const handleReset = () => {
    setTaskId(null)
    setPhase("idle")
    setStatus("")
    setUsernames([])
    setGuildName("")
    setGuildIcon(null)
    setError("")
  }

  if (phase === "idle") {
    return (
      <div className="space-y-6">
        <div className="home-fade-in home-stagger-1 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
              <ShieldCheck size={24} className="text-emerald-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Proteger Usuário</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Impedir que usuários sejam mutados ou ensurdecidos.</p>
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
              <p className="text-[12px] text-yellow-400/60 font-medium">Conecte uma conta antes de ativar a proteção.</p>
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
                  <h2 className="text-[15px] font-bold text-foreground">Configuração da Proteção</h2>
                  <p className="text-[11px] text-muted-foreground/40 font-medium">Defina o servidor e quem deseja proteger.</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-2.5">
                  <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                    ID do Servidor
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                      <Hash size={18} />
                    </div>
                    <Input
                      placeholder="ID do servidor..."
                      value={guildId}
                      onChange={(e) => setGuildId(e.target.value)}
                      className="h-12 pl-12 pr-12 border-border/30 bg-secondary/30 rounded-xl focus:ring-primary/20 font-mono text-[13px]"
                      disabled={!activeToken}
                    />
                    <div className="absolute inset-y-0 right-2 flex items-center">
                      <GuildPicker onSelect={setGuildId} disabled={!activeToken} embedded />
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                    Usuários Protegidos
                  </label>
                  <div className="flex gap-2 group">
                    <div className="relative flex-1">
                      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                        <UserCheck size={18} />
                      </div>
                      <Input
                        placeholder="ID do usuário..."
                        value={userIdInput}
                        onChange={(e) => setUserIdInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && addUserId()}
                        className="h-12 pl-12 pr-12 border-border/30 bg-secondary/30 rounded-xl focus:ring-primary/20 font-mono text-[13px]"
                        disabled={!activeToken}
                      />
                      <div className="absolute inset-y-0 right-2 flex items-center">
                        <ChannelPicker onSelect={setUserIdInput} disabled={!activeToken} type="dm" embedded />
                      </div>
                    </div>
                    <Button onClick={addUserId} variant="outline" className="h-12 w-12 rounded-xl border-border/30 bg-secondary/30" disabled={!userIdInput.trim() || !activeToken}>
                      <Plus size={20} />
                    </Button>
                  </div>
                  
                  {userIds.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3 animate-in fade-in slide-in-from-top-2">
                      {userIds.map((id) => (
                        <div key={id} className="group flex items-center gap-2 px-3 py-1.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-emerald-400">
                          <span className="text-[11px] font-mono font-bold tracking-tight">{id}</span>
                          <button onClick={() => removeUserId(id)} className="hover:text-red-400 transition-colors">
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                  <Info size={18} className="shrink-0 text-emerald-400" />
                  <p className="text-[12px] text-emerald-400/80 font-medium leading-relaxed">
                    O sistema monitora alterações de voz em tempo real. Se um usuário protegido for silenciado por terceiros, a conta desfarão a ação instantaneamente.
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
                  disabled={starting || !activeToken || userIds.length === 0 || !guildId.trim()}
                  className="h-16 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[16px] rounded-2xl shadow-xl shadow-emerald-900/20 hover:shadow-emerald-900/40 transition-all"
                >
                  {starting ? (
                    <Loader2 size={24} className="mr-3 animate-spin" />
                  ) : (
                    <ShieldCheck size={24} className="mr-3" />
                  )}
                  {starting ? "Ativando..." : "Iniciar Proteção Ativa"}
                </Button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                <Shield size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Anti-Mute/Deaf</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                Ideal para garantir que você ou seus amigos não sejam silenciados em calls públicas por moderadores abusivos.
              </p>
            </div>

            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 mb-4">
                <Zap size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Tecnologia WebSocket</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                A proteção é executada diretamente através do gateway do Discord para latência mínima de resposta.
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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
              <Activity size={24} className="animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Escudo Ativado</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Monitorando integridade da voz dos alvos...</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-12 rounded-3xl border border-border/30 bg-card/40 p-12 text-center">
            <div className="relative mx-auto w-fit mb-8">
              <div className="absolute -inset-10 rounded-full bg-emerald-500/20 blur-3xl animate-pulse" />
              <div className="relative h-32 w-32 rounded-[2.5rem] bg-secondary/40 overflow-hidden border border-border/50 flex items-center justify-center mx-auto shadow-2xl">
                {guildIcon ? (
                  <img src={guildIcon} alt={guildName} className="h-full w-full object-cover" />
                ) : (
                  <Shield size={56} className="text-emerald-400" />
                )}
              </div>
              <div className="absolute -bottom-2 -right-2 h-10 w-10 rounded-2xl bg-emerald-500 flex items-center justify-center text-white border-4 border-card shadow-lg animate-bounce">
                <ShieldCheck size={20} />
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-3xl font-black tracking-tight text-foreground">{guildName || "Proteção Ativa"}</h2>
              <div className="flex items-center justify-center gap-2">
                <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-500/20 bg-emerald-500/5 text-emerald-400">
                  {usernames.length} USUÁRIOS PROTEGIDOS
                </span>
                <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-border/20 bg-secondary/30 text-muted-foreground">
                  GUILD: {guildId}
                </span>
              </div>
            </div>

            <div className="mt-12 max-w-xl mx-auto">
              <div className="rounded-2xl border border-border/30 bg-secondary/10 p-6 mb-8">
                <p className="text-[14px] font-bold text-foreground/80 italic mb-4">"{status}"</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {usernames.map(u => (
                    <span key={u} className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-400 text-[10px] font-black uppercase tracking-tighter">
                      @{u}
                    </span>
                  ))}
                </div>
              </div>

              <Button
                onClick={handleCancel}
                variant="destructive"
                className="h-16 w-full max-w-sm rounded-2xl shadow-xl shadow-red-900/20 font-black uppercase tracking-widest"
              >
                <Ban size={20} className="mr-3" /> Desativar Escudo
              </Button>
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
          <h2 className="text-3xl font-black tracking-tight text-foreground">Escudo Baixado</h2>
          <p className="mt-2 text-[15px] text-muted-foreground/60 font-medium">A proteção foi finalizada. Os usuários não estão mais seguros.</p>
          <Button onClick={handleReset} className="mt-12 h-12 px-8 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20">
            <RotateCcw size={18} className="mr-2" /> Reativar Escudo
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
        <h2 className="text-2xl font-black tracking-tight text-foreground mb-2">Erro na Proteção</h2>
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

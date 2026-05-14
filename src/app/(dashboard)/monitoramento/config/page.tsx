
import { useState, useEffect, useCallback } from "react"
import {
  Key,
  Plus,
  Trash2,
  Wifi,
  WifiOff,
  Loader2,
  UserPlus,
  Eye,
  Signal,
  AlertCircle,
  CheckCircle2,
  Users,
  Radio,
  Server,
  Settings2,
  Zap,
  Shield,
  Search,
  Hash,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { ChannelPicker } from "@/components/channel-picker"
import { useWSEvent } from "@/hooks/use-websocket"
import { api } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import type { MonitoringToken, MonitoredUser } from "@/types/monitoring"

export default function PaginaMonitoramentoConfig() {
  const [tokens, setTokens] = useState<MonitoringToken[]>([])
  const [users, setUsers] = useState<MonitoredUser[]>([])
  const [loading, setLoading] = useState(true)
  const [newToken, setNewToken] = useState("")
  const [newUserId, setNewUserId] = useState("")
  const [addingToken, setAddingToken] = useState(false)
  const [addingUser, setAddingUser] = useState(false)
  const [connectingAll, setConnectingAll] = useState(false)
  const [error, setError] = useState("")
  const [tokenErrors, setTokenErrors] = useState<Record<string, string>>({})
  const [connectingTokens, setConnectingTokens] = useState<Set<string>>(new Set())

  const fetchStatus = useCallback(async () => {
    try {
      const res = await api.getMonitoringStatus()
      const data = res.data as any
      setTokens(data.tokens || [])
      setUsers(data.users || [])
    } catch {
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchStatus() }, [fetchStatus])

  useWSEvent<any>("monitoring:token_status", (data) => {
    setTokens(prev => prev.map(t => t.id === data.id ? { ...t, status: data.status, guildCount: data.guildCount ?? t.guildCount } : t))
    setConnectingTokens(prev => { const n = new Set(prev); n.delete(data.id); return n })
  })

  useWSEvent<MonitoredUser>("monitoring:user_added", (user) => {
    setUsers(prev => prev.some(u => u.id === user.id) ? prev : [...prev, user])
  })

  useWSEvent<any>("monitoring:user_removed", (data) => {
    setUsers(prev => prev.filter(u => u.id !== data.id))
  })

  const handleAddToken = async () => {
    if (!newToken.trim()) return
    setAddingToken(true)
    setError("")
    try {
      const res = await api.addMonitoringToken(newToken.trim())
      const data = res.data as MonitoringToken
      setTokens(prev => [...prev, data])
      setNewToken("")
    } catch (err: any) {
      setError(err.message || "Falha ao adicionar token")
    } finally {
      setAddingToken(false)
    }
  }

  const handleRemoveToken = async (id: string) => {
    try {
      await api.removeMonitoringToken(id)
      setTokens(prev => prev.filter(t => t.id !== id))
    } catch {}
  }

  const handleConnectToken = async (id: string) => {
    setConnectingTokens(prev => new Set(prev).add(id))
    setTokenErrors(prev => { const n = { ...prev }; delete n[id]; return n })
    try {
      await api.connectMonitoringToken(id)
    } catch (err: any) {
      setTokenErrors(prev => ({ ...prev, [id]: err.message }))
      setConnectingTokens(prev => { const n = new Set(prev); n.delete(id); return n })
    }
  }

  const handleDisconnectToken = async (id: string) => {
    try {
      await api.disconnectMonitoringToken(id)
    } catch {}
  }

  const handleConnectAll = async () => {
    setConnectingAll(true)
    try {
      await api.connectAllMonitoringTokens()
    } catch {}
    setConnectingAll(false)
  }

  const handleAddUser = async () => {
    if (!newUserId.trim()) return
    setAddingUser(true)
    setError("")
    try {
      await api.addMonitoredUser(newUserId.trim())
      setNewUserId("")
    } catch (err: any) {
      setError(err.message || "Falha ao adicionar usuário")
    } finally {
      setAddingUser(false)
    }
  }

  const handleRemoveUser = async (id: string) => {
    try {
      await api.removeMonitoredUser(id)
      setUsers(prev => prev.filter(u => u.id !== id))
    } catch {}
  }

  const connectedCount = tokens.filter(t => t.status === "connected").length
  const totalGuilds = tokens.reduce((acc, t) => acc + (t.guildCount || 0), 0)

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="home-fade-in home-stagger-1 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
            <Settings2 size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Configuração</h1>
            <p className="text-[13px] text-muted-foreground/60 font-medium">Gerencie tokens e usuários monitorados em tempo real.</p>
          </div>
        </div>
      </div>

      <div className="home-fade-in home-stagger-2 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Tokens", value: tokens.length, icon: Key, color: "text-blue-400", bg: "bg-blue-500/10" },
          { label: "Conectadas", value: connectedCount, icon: Signal, color: "text-emerald-400", bg: "bg-emerald-500/10" },
          { label: "Servidores", value: totalGuilds, icon: Server, color: "text-violet-400", bg: "bg-violet-500/10" },
          { label: "Monitorados", value: users.length, icon: Eye, color: "text-orange-400", bg: "bg-orange-500/10" },
        ].map((stat, i) => (
          <div key={i} className="rounded-2xl border border-border/30 bg-card/40 p-5 group hover:border-primary/30 transition-all">
            <div className="flex items-center gap-4">
              <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", stat.bg)}>
                <stat.icon size={20} className={stat.color} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40">{stat.label}</p>
                <p className="text-xl font-black text-foreground">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="home-fade-in home-stagger-3 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-8">
          <div className="rounded-3xl border border-border/30 bg-card/40 p-8">
            <div className="mb-8 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                  <Key size={18} className="text-primary" />
                </div>
                <div>
                  <h2 className="text-[15px] font-bold text-foreground">Tokens de Monitoramento</h2>
                  <p className="text-[11px] text-muted-foreground/40 font-medium">Contas responsáveis por capturar eventos nos servidores.</p>
                </div>
              </div>
              {tokens.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleConnectAll}
                  disabled={connectingAll || connectedCount === tokens.length}
                  className="rounded-xl border-border/30 bg-secondary/10 h-9"
                >
                  {connectingAll ? <Loader2 size={14} className="animate-spin mr-2" /> : <Wifi size={14} className="mr-2" />}
                  Conectar Todas
                </Button>
              )}
            </div>

            <div className="space-y-6">
              <div className="relative group">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                  <Plus size={18} />
                </div>
                <Input
                  placeholder="Cole a token aqui..."
                  value={newToken}
                  onChange={(e) => setNewToken(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddToken()}
                  className="h-12 pl-12 pr-4 border-border/30 bg-secondary/30 rounded-xl focus:ring-primary/20 font-mono text-[13px]"
                  type="password"
                  disabled={addingToken}
                />
                <div className="absolute inset-y-0 right-2 flex items-center">
                  <Button onClick={handleAddToken} disabled={addingToken || !newToken.trim()} className="h-8 px-4 bg-primary text-primary-foreground rounded-lg font-bold text-xs">
                    {addingToken ? <Loader2 size={12} className="animate-spin mr-2" /> : <Plus size={12} className="mr-2" />}
                    Adicionar
                  </Button>
                </div>
              </div>

              <div className="space-y-3 max-h-[400px] overflow-y-auto sidebar-nav-scroll pr-2">
                {tokens.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center rounded-2xl border border-dashed border-border/30 bg-secondary/5">
                    <Key size={40} className="text-muted-foreground/10 mb-3" />
                    <p className="text-sm text-muted-foreground/40 font-medium">Nenhuma token configurada</p>
                  </div>
                ) : (
                  tokens.map((token) => (
                    <div
                      key={token.id}
                      className="flex items-center gap-4 rounded-2xl border border-border/30 bg-secondary/10 px-4 py-4 group"
                    >
                      <Avatar className="h-10 w-10 border border-border/20 group-hover:scale-105 transition-transform">
                        <AvatarImage src={token.avatarUrl} />
                        <AvatarFallback className="bg-secondary font-bold">{token.username?.[0]?.toUpperCase() || "?"}</AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold truncate text-foreground">{token.username}</span>
                          <div className={cn(
                            "flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider",
                            token.status === "connected" ? "bg-emerald-500/10 text-emerald-400" :
                            token.status === "connecting" ? "bg-yellow-500/10 text-yellow-400" :
                            token.status === "error" ? "bg-red-500/10 text-red-400" : "bg-zinc-500/10 text-zinc-400"
                          )}>
                            {token.status === "connected" && <Radio size={8} className="animate-pulse" />}
                            {token.status === "connecting" && <Loader2 size={8} className="animate-spin" />}
                            {token.status}
                          </div>
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-[11px] text-muted-foreground/40 font-medium">{token.guildCount || 0} servidores</span>
                          {tokenErrors[token.id] && <span className="text-[10px] text-red-400 font-bold">{tokenErrors[token.id]}</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {token.status === "connected" ? (
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-yellow-500/10 hover:text-yellow-400" onClick={() => handleDisconnectToken(token.id)}>
                            <WifiOff size={14} />
                          </Button>
                        ) : (
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-emerald-500/10 hover:text-emerald-400" onClick={() => handleConnectToken(token.id)} disabled={connectingTokens.has(token.id)}>
                            {connectingTokens.has(token.id) ? <Loader2 size={14} className="animate-spin" /> : <Wifi size={14} />}
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-red-500/10 hover:text-red-400" onClick={() => handleRemoveToken(token.id)}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-8">
          <div className="rounded-3xl border border-border/30 bg-card/40 p-8">
            <div className="mb-8 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <Users size={18} className="text-primary" />
              </div>
              <div>
                <h2 className="text-[15px] font-bold text-foreground">Alvos Monitorados</h2>
                <p className="text-[11px] text-muted-foreground/40 font-medium">IDs que o sistema deve acompanhar permanentemente.</p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="relative group">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                  <Search size={18} />
                </div>
                <Input
                  placeholder="ID do usuário alvo..."
                  value={newUserId}
                  onChange={(e) => setNewUserId(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddUser()}
                  className="h-12 pl-12 pr-12 border-border/30 bg-secondary/30 rounded-xl focus:ring-primary/20 font-mono text-[13px]"
                  disabled={addingUser}
                />
                <div className="absolute inset-y-0 right-2 flex items-center">
                  <ChannelPicker onSelect={setNewUserId} disabled={addingUser} type="dm" embedded />
                </div>
              </div>

              <Button onClick={handleAddUser} disabled={addingUser || !newUserId.trim()} className="h-12 w-full bg-primary text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/10">
                {addingUser ? <Loader2 size={18} className="mr-2 animate-spin" /> : <Plus size={18} className="mr-2" />}
                Monitorar Usuário
              </Button>

              <div className="space-y-3 max-h-[300px] overflow-y-auto sidebar-nav-scroll pr-2">
                {users.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center rounded-2xl border border-dashed border-border/30 bg-secondary/5">
                    <Users size={40} className="text-muted-foreground/10 mb-3" />
                    <p className="text-sm text-muted-foreground/40 font-medium">Nenhum alvo definido</p>
                  </div>
                ) : (
                  users.map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center gap-3 rounded-2xl border border-border/30 bg-secondary/10 px-4 py-3 group"
                    >
                      <div className="relative">
                        <Avatar className="h-9 w-9 border border-border/20">
                          <AvatarImage src={user.avatarUrl} />
                          <AvatarFallback className="bg-secondary font-bold">{user.username?.[0]?.toUpperCase() || "?"}</AvatarFallback>
                        </Avatar>
                        {user.isOnline && <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-sidebar bg-emerald-500 shadow-sm" />}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-foreground truncate">{user.globalName || user.username}</p>
                        <p className="text-[10px] text-muted-foreground/40 font-mono truncate">{user.userId}</p>
                      </div>

                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-400 transition-all" onClick={() => handleRemoveUser(user.id)}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-blue-500/20 bg-blue-500/5 p-6">
            <div className="flex gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 shrink-0">
                <Zap size={20} />
              </div>
              <div className="space-y-2">
                <h3 className="text-[14px] font-bold text-blue-300">Dica de Performance</h3>
                <p className="text-[12px] text-blue-300/60 leading-relaxed font-medium">
                  Use tokens que estejam presentes em muitos servidores para maximizar a cobertura dos eventos em tempo real.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}



import { useState } from "react"
import {
  Users,
  Loader2,
  AlertTriangle,
  RotateCcw,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Video,
  MonitorPlay,
  Settings2,
  Info,
  Hash,
  Search,
  ExternalLink,
  ShieldCheck,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ChannelPicker } from "@/components/channel-picker"
import { useTokens } from "@/hooks/use-tokens"
import { api } from "@/lib/api-client"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

interface MemberInfo {
  id: string
  username: string
  tag: string
  mute: boolean
  deaf: boolean
  streaming: boolean
  selfVideo: boolean
  avatarUrl?: string
}

type Phase = "idle" | "results" | "error"

export default function PaginaListarCall() {
  const { activeToken } = useTokens()
  const [channelId, setChannelId] = useState("")
  const [loading, setLoading] = useState(false)
  const [phase, setPhase] = useState<Phase>("idle")
  const [error, setError] = useState("")
  const [channelName, setChannelName] = useState("")
  const [members, setMembers] = useState<MemberInfo[]>([])
  const [searchTerm, setSearchTerm] = useState("")

  const handleSearch = async () => {
    if (!activeToken || !channelId.trim()) return
    setLoading(true)
    setError("")
    try {
      const res = await api.runTool("call-utils", {
        tokenId: activeToken.id,
        action: "list-members",
        channelId: channelId.trim(),
      })
      const data = res.data as { channel: string; totalMembers: number; members: MemberInfo[] }
      setChannelName(data.channel)
      setMembers(data.members)
      setPhase("results")
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro")
      setPhase("error")
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => { setPhase("idle"); setError(""); setMembers([]); setSearchTerm("") }

  const filteredMembers = members.filter(m => 
    m.username.toLowerCase().includes(searchTerm.toLowerCase()) || 
    m.id.includes(searchTerm)
  )

  if (phase === "idle") {
    return (
      <div className="space-y-6">
        <div className="home-fade-in home-stagger-1 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/20">
              <Users size={24} className="text-cyan-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Listar Membros</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Visualize todos os participantes de uma call e seus estados.</p>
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
              <p className="text-[12px] text-yellow-400/60 font-medium">Conecte uma conta antes de listar os membros.</p>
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
                  <h2 className="text-[15px] font-bold text-foreground">Configuração da Busca</h2>
                  <p className="text-[11px] text-muted-foreground/40 font-medium">Insira o ID do canal de voz para escanear.</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-2.5">
                  <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                    ID do Canal de Voz
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                      <Hash size={18} />
                    </div>
                    <Input
                      placeholder="ID do canal..."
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

                {error && (
                  <div className="flex items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/5 p-4 animate-in zoom-in-95">
                    <X size={18} className="shrink-0 text-red-400" />
                    <span className="text-[13px] font-medium text-red-400/80">{error}</span>
                  </div>
                )}

                <Button
                  onClick={handleSearch}
                  disabled={loading || !activeToken || !channelId.trim()}
                  className="h-16 w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-[16px] rounded-2xl shadow-xl shadow-cyan-900/20 hover:shadow-cyan-900/40 transition-all"
                >
                  {loading ? (
                    <Loader2 size={24} className="mr-3 animate-spin" />
                  ) : (
                    <Users size={24} className="mr-3" />
                  )}
                  {loading ? "Escaneando..." : "Listar Membros Agora"}
                </Button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                <Info size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Informações Coletadas</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                O bot listará o nome, tag, ID e estados de mudo, ensurdecido, transmissão e vídeo de cada participante.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (phase === "results") {
    return (
      <div className="space-y-6 home-fade-in">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="h-2 w-2 rounded-full bg-cyan-500 animate-pulse" />
              <h2 className="text-2xl font-black tracking-tight text-foreground">{channelName}</h2>
            </div>
            <p className="text-[13px] text-muted-foreground/60 font-medium">
              Encontrados <span className="text-cyan-400 font-bold">{members.length}</span> membros participando da call.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative w-full md:w-64 group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/30 group-focus-within:text-primary transition-colors" size={16} />
              <Input
                placeholder="Pesquisar membro..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-10 pl-10 border-border/30 bg-secondary/10 rounded-xl text-[12px]"
              />
            </div>
            <Button onClick={handleReset} variant="outline" className="h-10 border-border/30 rounded-xl font-bold text-[12px]">
              <RotateCcw size={14} className="mr-2" /> Nova Busca
            </Button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMembers.map((m, i) => (
            <div
              key={m.id}
              className="home-fade-in group relative overflow-hidden rounded-2xl border border-border/30 bg-card/40 p-4 transition-all hover:bg-card/60 hover:border-cyan-500/20"
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <div className="flex items-start gap-3">
                <Avatar className="h-10 w-10 border border-border/30 rounded-xl group-hover:scale-105 transition-transform duration-300">
                  <AvatarImage src={m.avatarUrl} />
                  <AvatarFallback className="bg-cyan-500/10 text-cyan-400 font-bold text-xs">
                    {m.username.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <p className="text-[13px] font-bold text-foreground truncate">{m.username}</p>
                    {m.tag !== "0" && <span className="text-[10px] font-medium text-muted-foreground/30">#{m.tag}</span>}
                  </div>
                  <p className="text-[10px] font-mono text-muted-foreground/40">{m.id}</p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 justify-end max-w-[80px]">
                  {m.mute ? (
                    <div className="h-6 w-6 rounded-lg bg-red-500/10 flex items-center justify-center text-red-400" title="Mutado">
                      <MicOff size={12} />
                    </div>
                  ) : (
                    <div className="h-6 w-6 rounded-lg bg-green-500/10 flex items-center justify-center text-green-400" title="Falando">
                      <Mic size={12} />
                    </div>
                  )}
                  {m.deaf ? (
                    <div className="h-6 w-6 rounded-lg bg-red-500/10 flex items-center justify-center text-red-400" title="Ensurdecido">
                      <VolumeX size={12} />
                    </div>
                  ) : (
                    <div className="h-6 w-6 rounded-lg bg-green-500/10 flex items-center justify-center text-green-400" title="Ouvindo">
                      <Volume2 size={12} />
                    </div>
                  )}
                  {m.streaming && (
                    <div className="h-6 w-6 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400" title="Transmitindo">
                      <MonitorPlay size={12} />
                    </div>
                  )}
                  {m.selfVideo && (
                    <div className="h-6 w-6 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400" title="Câmera Ativa">
                      <Video size={12} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {filteredMembers.length === 0 && (
            <div className="col-span-full py-20 text-center rounded-[2.5rem] border border-border/30 bg-card/20">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary/20 text-muted-foreground/30 mx-auto mb-4">
                <Search size={32} />
              </div>
              <p className="text-sm font-bold text-muted-foreground/40">Nenhum membro encontrado na pesquisa.</p>
            </div>
          )}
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
        <h2 className="text-2xl font-black tracking-tight text-foreground mb-2">Erro na Busca</h2>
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

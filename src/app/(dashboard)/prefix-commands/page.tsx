
import { useState, useEffect, useCallback } from "react"
import { 
  Terminal, 
  Loader2, 
  Power, 
  PowerOff, 
  AlertTriangle, 
  Settings, 
  Zap, 
  Shield, 
  PhoneCall, 
  Layers, 
  CheckCircle2, 
  Info,
  ChevronRight,
  Save,
  Activity
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useTokens } from "@/hooks/use-tokens"
import { api } from "@/lib/api-client"
import { cn } from "@/lib/utils"

interface PrefixStatus {
  enabled: boolean
  prefix: string
  activeTasks: string[]
}

type Category = "geral" | "moderacao" | "call" | "outros"

const CATEGORIES: { id: Category; label: string; icon: React.ReactNode; color: string }[] = [
  { id: "geral",     label: "Geral",     icon: <Layers size={14} />,     color: "text-blue-400" },
  { id: "moderacao", label: "Moderação", icon: <Shield size={14} />,     color: "text-red-400" },
  { id: "call",      label: "Call",      icon: <PhoneCall size={14} />,  color: "text-emerald-400" },
  { id: "outros",    label: "Outros",    icon: <Zap size={14} />,        color: "text-yellow-400" },
]

const COMMANDS: Record<Category, { cmd: string; uso: string; desc: string }[]> = {
  geral: [
    { cmd: "cl", uso: "", desc: "Deleta todas as suas mensagens no canal atual" },
    { cmd: "stop", uso: "", desc: "Para a deleção de mensagens em andamento" },
    { cmd: "stopall", uso: "", desc: "Para todos os comandos ativos de uma vez" },
  ],
  moderacao: [
    { cmd: "mic", uso: "@id", desc: "Muta o microfone do usuário na call" },
    { cmd: "rmic", uso: "@id", desc: "Desmuta o microfone do usuário na call" },
    { cmd: "mute", uso: "@id", desc: "Muta e ensurdece o usuário na call" },
    { cmd: "rmute", uso: "@id", desc: "Desmuta e desensurdece o usuário" },
    { cmd: "silence", uso: "", desc: "Silencia todos os membros da sua call" },
    { cmd: "rsilence", uso: "", desc: "Remove o silenciamento de todos na call" },
    { cmd: "block", uso: "@id", desc: "Desconecta o usuário da call e deleta suas mensagens" },
    { cmd: "rblock", uso: "@id", desc: "Desbloqueia o usuário" },
  ],
  call: [
    { cmd: "farm", uso: "canal?", desc: "Entra na call e fica farmando horas (sem canal = usa a call atual)" },
    { cmd: "rfarm", uso: "", desc: "Para a farmagem e sai da call" },
    { cmd: "coleira", uso: "@id", desc: "Prende o usuário na sua call — sempre puxa de volta" },
    { cmd: "rcoleira", uso: "@id", desc: "Solta o usuário — para de puxar de volta" },
    { cmd: "elevador", uso: "@id", desc: "Move o usuário entre calls aleatoriamente sem parar" },
    { cmd: "relevador", uso: "@id", desc: "Para o elevador — o usuário fica onde está" },
    { cmd: "proteger", uso: "@id", desc: "Protege o usuário — desmuta automaticamente ao ser mutado" },
    { cmd: "rproteger", uso: "@id", desc: "Remove a proteção — o usuário pode ser mutado normalmente" },
    { cmd: "stalkear", uso: "@id", desc: "Rastreia o usuário — envia a localização na call a cada 10s" },
    { cmd: "rstalkear", uso: "@id", desc: "Para o rastreamento do usuário" },
    { cmd: "link", uso: "", desc: "Envia o link da call em que você está no chat" },
  ],
  outros: [
    { cmd: "apelido", uso: "@id nome", desc: "Força um apelido no usuário — mantém mesmo se tentar mudar" },
    { cmd: "rapelido", uso: "@id", desc: "Remove o apelido forçado e restaura o original" },
  ]
}

export default function PaginaPrefixCommands() {
  const { activeToken } = useTokens()
  const [status, setStatus] = useState<PrefixStatus | null>(null)
  const [loading, setLoading] = useState(false)
  const [toggling, setToggling] = useState(false)
  const [savingPrefix, setSavingPrefix] = useState(false)
  const [newPrefix, setNewPrefix] = useState("")
  const [error, setError] = useState("")
  const [activeTab, setActiveTab] = useState<Category>("geral")

  const fetchStatus = useCallback(async () => {
    if (!activeToken) return
    setLoading(true)
    try {
      const res = await api.runTool("prefix-commands", {
        tokenId: activeToken.id,
        action: "status",
      })
      const data = res.data as PrefixStatus
      setStatus(data)
      setNewPrefix(data.prefix)
    } catch {
    } finally {
      setLoading(false)
    }
  }, [activeToken])

  useEffect(() => {
    fetchStatus()
  }, [fetchStatus])

  const handleToggle = async () => {
    if (!activeToken) return
    setToggling(true)
    setError("")
    try {
      const action = status?.enabled ? "disable" : "enable"
      const res = await api.runTool("prefix-commands", {
        tokenId: activeToken.id,
        action,
        ...(action === "enable" && newPrefix ? { prefix: newPrefix } : {}),
      })
      const data = res.data as PrefixStatus
      setStatus((prev) => ({ ...prev!, enabled: data.enabled, prefix: data.prefix ?? prev?.prefix ?? ";" }))
      await fetchStatus()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro desconhecido")
    } finally {
      setToggling(false)
    }
  }

  const handleSavePrefix = async () => {
    if (!activeToken || !newPrefix.trim()) return
    setSavingPrefix(true)
    setError("")
    try {
      const res = await api.runTool("prefix-commands", {
        tokenId: activeToken.id,
        action: "set-prefix",
        prefix: newPrefix.trim(),
      })
      const data = res.data as { prefix: string }
      setStatus((prev) => prev ? { ...prev, prefix: data.prefix } : null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro desconhecido")
    } finally {
      setSavingPrefix(false)
    }
  }

  const p = status?.prefix ?? ";"
  const isActive = status?.enabled ?? false

  if (loading && !status) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={32} className="animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="home-fade-in home-stagger-1 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Prefix Commands</h1>
          <p className="text-sm text-muted-foreground">Controle ferramentas do GuihzzyClear via comandos de chat</p>
        </div>
        <div className="flex items-center gap-2">
          {newPrefix !== status?.prefix && (
             <Button
                size="sm"
                onClick={handleSavePrefix}
                disabled={savingPrefix || !newPrefix.trim() || !activeToken}
                className="gap-1.5 transition-all duration-200 hover:scale-[1.02] active:scale-[0.97]"
              >
                {savingPrefix ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Salvar Prefixo
             </Button>
          )}
        </div>
      </div>

      {!activeToken && (
        <div className="home-fade-in flex items-center gap-3 rounded-xl border border-yellow-500/20 bg-yellow-500/5 px-5 py-4">
          <AlertTriangle size={18} className="shrink-0 text-yellow-500" />
          <span className="text-sm text-yellow-400">Conecte uma conta para usar os comandos por prefixo.</span>
        </div>
      )}

      {/* ── Main Grid ── */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr,320px] gap-6">
        
        {/* ── Left Column ── */}
        <div className="space-y-5 min-w-0">
          
          {/* Status Card */}
          <div className={cn(
            "home-fade-in home-stagger-2 rounded-xl border bg-card/40 p-5 transition-all duration-300",
            isActive ? "border-primary/40 shadow-[0_0_20px_-10px_hsl(var(--primary)/0.2)]" : "border-border/40"
          )}>
            <div className="flex items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className={cn(
                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-all duration-300",
                  isActive ? "bg-primary/10 text-primary" : "bg-secondary/40 text-muted-foreground"
                )}>
                  {isActive ? <Zap size={22} className="animate-pulse" /> : <PowerOff size={22} />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Sistema de Comandos</h2>
                    <span className={cn(
                      "flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                      isActive ? "bg-emerald-500/10 text-emerald-400" : "bg-zinc-500/10 text-zinc-400"
                    )}>
                      <span className={cn("h-1 w-1 rounded-full", isActive ? "bg-emerald-400 animate-pulse" : "bg-zinc-400")} />
                      {isActive ? "Ativo" : "Inativo"}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Prefixo atual:</span>
                    <Input
                      value={newPrefix}
                      onChange={(e) => setNewPrefix(e.target.value)}
                      placeholder=";"
                      className="h-7 w-12 border-border/40 bg-secondary/30 text-center font-mono text-xs font-bold text-primary focus:ring-1 focus:ring-primary/30"
                      disabled={!activeToken}
                    />
                  </div>
                </div>
              </div>

              <Button
                onClick={handleToggle}
                disabled={toggling || !activeToken}
                size="lg"
                className={cn(
                  "h-12 px-8 font-bold transition-all duration-300 active:scale-95",
                  isActive 
                    ? "bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white" 
                    : "bg-primary text-primary-foreground hover:shadow-lg hover:shadow-primary/20"
                )}
              >
                {toggling ? (
                  <Loader2 size={18} className="mr-2 animate-spin" />
                ) : isActive ? (
                  <PowerOff size={18} className="mr-2" />
                ) : (
                  <Power size={18} className="mr-2" />
                )}
                {isActive ? "Desativar" : "Ativar Sistema"}
              </Button>
            </div>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2">
                <AlertTriangle size={14} className="text-red-400" />
                <span className="text-[11px] text-red-400">{error}</span>
              </div>
            )}
          </div>

          {/* Navigation Tabs */}
          <div className="home-fade-in home-stagger-3 flex gap-1 rounded-xl border border-border/40 bg-secondary/20 p-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveTab(cat.id)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition-all duration-200",
                  activeTab === cat.id
                    ? "bg-card text-foreground shadow-sm ring-1 ring-border/20"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
                )}
              >
                <span className={cn(activeTab === cat.id ? cat.color : "text-muted-foreground/50")}>
                  {cat.icon}
                </span>
                {cat.label}
              </button>
            ))}
          </div>

          {/* Commands Grid */}
          <div key={activeTab} className="home-fade-in grid grid-cols-1 md:grid-cols-2 gap-3">
            {COMMANDS[activeTab].map((c, i) => (
              <div 
                key={c.cmd}
                style={{ animationDelay: `${i * 0.05}s` }}
                className="group relative flex flex-col gap-2 rounded-xl border border-border/30 bg-card/40 p-4 transition-all duration-300 hover:border-primary/30 hover:bg-card/60"
              >
                <div className="flex items-center justify-between">
                  <code className="rounded bg-secondary/60 px-2 py-0.5 font-mono text-[13px] font-bold text-primary group-hover:bg-primary/10 transition-colors">
                    {p}{c.cmd}{c.uso && <span className="text-muted-foreground/40 font-normal ml-1">{c.uso}</span>}
                  </code>
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <CheckCircle2 size={14} className="text-emerald-500" />
                  </div>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground group-hover:text-foreground/70 transition-colors">
                  {c.desc}
                </p>
                <div className="absolute right-3 bottom-3 opacity-0 group-hover:opacity-5 transition-opacity">
                   <Terminal size={40} />
                </div>
              </div>
            ))}
          </div>

        </div>

        {/* ── Right Column ── */}
        <div className="space-y-5">
          
          {/* Active Tasks Card */}
          <div className="home-fade-in home-stagger-4 rounded-xl border border-border/40 bg-card/40 overflow-hidden">
            <div className="flex items-center gap-2 border-b border-border/40 px-4 py-3 bg-secondary/10">
              <Activity size={14} className="text-primary" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Tarefas Ativas</h3>
            </div>
            <div className="p-4">
              {!status?.activeTasks || status.activeTasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center opacity-40">
                  <Loader2 size={24} className="mb-2 text-muted-foreground" />
                  <p className="text-[11px]">Nenhuma tarefa em execução</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {status.activeTasks.map((task, i) => (
                    <div key={i} className="flex items-center justify-between gap-3 rounded-lg border border-border/20 bg-secondary/30 p-2.5 group">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-[11px] font-mono text-foreground truncate">{task}</span>
                      </div>
                      <ChevronRight size={12} className="text-muted-foreground/30 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Info/Help Card */}
          <div className="home-fade-in home-stagger-5 rounded-xl border border-border/40 bg-primary/5 p-5">
            <div className="flex items-center gap-2 mb-3">
              <Info size={14} className="text-primary" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Como usar</h3>
            </div>
            <div className="space-y-3">
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Envie mensagens no chat do Discord começando com o prefixo <span className="font-bold text-primary font-mono">{p}</span> seguido do comando desejado.
              </p>
              <div className="rounded-lg bg-background/40 p-2.5 font-mono text-[10px] border border-border/20">
                <div className="text-muted-foreground/40 mb-1">// Exemplo de limpeza</div>
                <div className="text-foreground"><span className="text-primary">{p}</span>cl</div>
              </div>
              <p className="text-[10px] text-muted-foreground/40 italic">
                * Os comandos funcionam apenas na conta conectada e ativa no momento.
              </p>
            </div>
          </div>

        </div>

      </div>
    </div>
  )
}

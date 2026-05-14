

import { useState, useEffect } from "react"
import {
  Anchor,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  StopCircle,
  Settings2,
  Activity,
  Zap,
  Info,
  Hash,
  User,
  ArrowUpDown,
  Ban,
  RotateCcw,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ChannelPicker } from "@/components/channel-picker"
import { useTokens } from "@/hooks/use-tokens"
import { useWSEvent } from "@/hooks/use-websocket"
import { api } from "@/lib/api-client"
import { ws } from "@/lib/ws-client"
import { cn } from "@/lib/utils"
import type { WSToolProgress, WSToolCompleted, WSToolError } from "@/types/websocket"

type Phase = "idle" | "running" | "completed" | "error"

export default function PaginaElevador() {
  const { activeToken } = useTokens()
  const [userId, setUserId] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [starting, setStarting] = useState(false)

  const [taskId, setTaskId] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>("idle")
  const [status, setStatus] = useState("")
  const [username, setUsername] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    api.getRunningTasks().then(res => {
      const tasks = (res.data || []) as any[]
      const running = tasks.find((t: any) => t.tool === 'call-utils' && t.config?.action === 'elevator')
      if (running) {
        setTaskId(running.id)
        setUsername(running.config?.username || '...')
        setUserId(running.config?.userIds?.[0] || '')
        setCategoryId(running.config?.categoryId || '')
        if (running.lastMessage) setStatus(running.lastMessage)
        else setStatus(`Elevador ativo para ${running.config?.username || '...'}`)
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

  const handleStart = async () => {
    if (!activeToken || !userId.trim() || !categoryId.trim()) return
    setStarting(true)
    setError("")
    try {
      const res = await api.runTool("call-utils", {
        tokenId: activeToken.id,
        action: "elevator",
        userIds: [userId.trim()],
        categoryId: categoryId.trim(),
      })
      const data = res.data as { taskId: string; username: string }
      setTaskId(data.taskId)
      setUsername(data.username)
      setStatus(`Elevador ativo para ${data.username}`)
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
    setUsername("")
    setError("")
  }

  if (phase === "idle") {
    return (
      <div className="space-y-6">
        <div className="home-fade-in home-stagger-1 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-yellow-500/10 border border-yellow-500/20">
              <ArrowUpDown size={24} className="text-yellow-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Elevador</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Movimentação rápida entre canais de uma categoria.</p>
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
              <p className="text-[12px] text-yellow-400/60 font-medium">Conecte uma conta antes de iniciar o elevador.</p>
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
                  <h2 className="text-[15px] font-bold text-foreground">Configuração do Elevador</h2>
                  <p className="text-[11px] text-muted-foreground/40 font-medium">Defina o alvo e a categoria de destino.</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-2.5">
                  <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                    ID do Usuário Alvo
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                      <User size={18} />
                    </div>
                    <Input
                      placeholder="ID do usuário..."
                      value={userId}
                      onChange={(e) => setUserId(e.target.value)}
                      className="h-14 pl-12 border-border/30 bg-secondary/10 rounded-2xl focus:ring-primary/20 font-mono text-[13px]"
                      disabled={!activeToken}
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                    ID da Categoria
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                      <Hash size={18} />
                    </div>
                    <Input
                      placeholder="ID da categoria..."
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="h-12 pl-12 pr-12 border-border/30 bg-secondary/30 rounded-xl focus:ring-primary/20 font-mono text-[13px]"
                      disabled={!activeToken}
                    />
                    <div className="absolute inset-y-0 right-2 flex items-center">
                      <ChannelPicker onSelect={setCategoryId} disabled={!activeToken} type="category" embedded />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-yellow-500/20 bg-yellow-500/5 p-4">
                  <AlertTriangle size={18} className="shrink-0 text-yellow-500" />
                  <p className="text-[12px] text-yellow-400/80 font-medium leading-relaxed">
                    O usuário alvo deve estar em um canal de voz para que o elevador funcione.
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
                  disabled={starting || !activeToken || !userId.trim() || !categoryId.trim()}
                  className="h-16 w-full bg-yellow-600 hover:bg-yellow-700 text-white font-bold text-[16px] rounded-2xl shadow-xl shadow-yellow-900/20 hover:shadow-yellow-900/40 transition-all"
                >
                  {starting ? (
                    <Loader2 size={24} className="mr-3 animate-spin" />
                  ) : (
                    <Anchor size={24} className="mr-3" />
                  )}
                  {starting ? "Iniciando..." : "Iniciar Elevador"}
                </Button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                <Info size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Como Funciona?</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                O elevador move o usuário rapidamente entre todos os canais de voz presentes na categoria informada, criando um efeito visual contínuo.
              </p>
            </div>

            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 mb-4">
                <Zap size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Dica de Performance</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                Use categorias com poucos canais (3 a 5) para um efeito mais rápido e impactante.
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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-yellow-500/20 bg-yellow-500/10 text-yellow-400">
              <Activity size={24} className="animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Elevador Ativo</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Movimentando o usuário alvo entre os canais...</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-12 rounded-3xl border border-border/30 bg-card/40 p-12 text-center">
            <div className="relative mx-auto w-fit mb-8">
              <div className="absolute -inset-8 rounded-full bg-yellow-500/20 blur-3xl animate-pulse" />
              <div className="relative flex h-32 w-32 items-center justify-center rounded-[2.5rem] bg-yellow-500 text-white shadow-2xl shadow-yellow-500/40">
                <ArrowUpDown size={56} className="animate-bounce" />
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-3xl font-black tracking-tight text-foreground">{username || "..."}</h2>
              <div className="flex items-center justify-center gap-2">
                <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-yellow-500/20 bg-yellow-500/5 text-yellow-400">
                  ALVO ATIVO
                </span>
                <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-border/20 bg-secondary/30 text-muted-foreground">
                  CAT: {categoryId}
                </span>
              </div>
            </div>

            <div className="mt-12 max-w-md mx-auto p-6 rounded-2xl border border-border/30 bg-secondary/10">
              <p className="text-[14px] font-bold text-foreground/80 italic">"{status}"</p>
            </div>

            <div className="mt-12">
              <Button
                onClick={handleCancel}
                variant="destructive"
                className="h-16 w-full max-w-sm rounded-2xl shadow-xl shadow-red-900/20 font-black uppercase tracking-widest"
              >
                <Ban size={20} className="mr-3" /> Parar Elevador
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
          <h2 className="text-3xl font-black tracking-tight text-foreground">Encerrado!</h2>
          <p className="mt-2 text-[15px] text-muted-foreground/60 font-medium">O elevador foi finalizado com sucesso.</p>
          <Button onClick={handleReset} className="mt-12 h-12 px-8 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20">
            <RotateCcw size={18} className="mr-2" /> Iniciar Novo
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
        <h2 className="text-2xl font-black tracking-tight text-foreground mb-2">Erro no Elevador</h2>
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

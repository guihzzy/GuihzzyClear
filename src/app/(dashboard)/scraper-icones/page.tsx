import { useState, useEffect, useRef } from "react"
import {
  Download,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  X,
  RotateCcw,
  Settings2,
  Zap,
  Activity,
  Clock,
  TrendingUp,
  Ban,
  Monitor,
  Server,
  Hash,
  Image as ImageIcon,
  Send,
  MessageSquare,
  Search,
  Grid3x3,
  FileImage,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { GuildPicker } from "@/components/guild-picker"
import { ChannelPicker } from "@/components/channel-picker"
import { useTokens } from "@/hooks/use-tokens"
import { api } from "@/lib/api-client"
import { useWSEvent } from "@/hooks/use-websocket"
import { ws } from "@/lib/ws-client"
import { cn } from "@/lib/utils"
import type { WSToolProgress, WSToolCompleted, WSToolError } from "@/types/websocket"

type Phase = "idle" | "running" | "completed" | "error"

export default function PaginaScraperIcones() {
  const { activeToken } = useTokens()
  const [targetId, setTargetId] = useState("")
  const [webhookUrl, setWebhookUrl] = useState("")
  const [fileType, setFileType] = useState<"png" | "all">("png")
  const [searchMethod, setSearchMethod] = useState<"channel" | "category">("channel")
  const [batchSize, setBatchSize] = useState(5)
  const [starting, setStarting] = useState(false)

  const [taskId, setTaskId] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>("idle")
  const [progress, setProgress] = useState(0)
  const [total, setTotal] = useState(0)
  const [error, setError] = useState("")
  const [statusMessage, setStatusMessage] = useState("")
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const startTimeRef = useRef<number>(0)

  useEffect(() => {
    if (phase !== "running") return
    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [phase])

  useWSEvent<WSToolProgress>("tool:progress", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setProgress(data.progress)
    setTotal(data.total)
    if (data.message) setStatusMessage(data.message)
    setPhase("running")
  })

  useWSEvent<WSToolCompleted>("tool:completed", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setPhase("completed")
  })

  useWSEvent<WSToolError>("tool:error", (data) => {
    if (!taskId || data.taskId !== taskId) return
    setPhase("error")
    setError(data.error || "Erro desconhecido")
  })

  useEffect(() => {
    api.getTasks().then(res => {
      const tasks = ((res as any).data || []) as any[]
      const running = tasks.find((t: any) => t.tool === 'scraper-icones')
      if (running) {
        setTaskId(running.id)
        setProgress(running.progress ?? 0)
        setTotal(running.total ?? 0)
        startTimeRef.current = new Date(running.startedAt).getTime()
        setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000))
        setWebhookUrl(running.config?.webhookUrl || '')
        setFileType(running.config?.fileType || 'png')
        setSearchMethod(running.config?.searchMethod || 'channel')
        setTargetId(running.config?.targetId || '')
        setBatchSize(running.config?.batchSize || 5)
        if (running.lastMessage) setStatusMessage(running.lastMessage)
        setPhase('running')
      }
    }).catch(() => {})
  }, [])

  const handleStart = async () => {
    if (!activeToken || !webhookUrl.trim() || !targetId.trim()) return

    setStarting(true)
    setError("")
    try {
      const res = await api.runTool("scraper-icones", {
        tokenId: activeToken.id,
        webhookUrl: webhookUrl.trim(),
        fileType,
        searchMethod,
        targetId: targetId.trim(),
        batchSize,
      })
      const data = res.data as { taskId: string }
      setTaskId(data.taskId)
      setPhase("running")
      setProgress(0)
      setTotal(0)
      startTimeRef.current = Date.now()
      setElapsedSeconds(0)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao iniciar")
      setPhase("error")
    } finally {
      setStarting(false)
    }
  }

  const handleCancel = () => { if (taskId) ws.cancelTask(taskId) }

  const handleReset = () => {
    setTaskId(null)
    setPhase("idle")
    setProgress(0)
    setTotal(0)
    setError("")
    setStatusMessage("")
    setElapsedSeconds(0)
  }

  const fmt = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return m > 0 ? `${m}m ${sec.toString().padStart(2, "0")}s` : `${sec}s`
  }

  const pct = total > 0 ? Math.round((progress / total) * 100) : 0

  if (phase === "idle") {
    return (
      <div className="space-y-6">
        <div className="home-fade-in home-stagger-1 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
              <ImageIcon size={24} className="text-indigo-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Scraper de Ícones</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Extraia imagens e anexos de canais ou categorias para um Webhook.</p>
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
              <p className="text-[12px] text-yellow-400/60 font-medium">Conecte uma conta antes de iniciar a extração.</p>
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
                  <h2 className="text-[15px] font-bold text-foreground">Configurações de Extração</h2>
                  <p className="text-[11px] text-muted-foreground/40 font-medium">Configure o destino e o tipo de conteúdo.</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-2.5">
                  <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                    URL do Webhook (Destino)
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                      <Send size={18} />
                    </div>
                    <Input
                      placeholder="https://discord.com/api/webhooks/..."
                      value={webhookUrl}
                      onChange={(e) => setWebhookUrl(e.target.value)}
                      className="h-14 pl-12 border-border/30 bg-secondary/10 rounded-2xl focus:ring-primary/20 text-[13px]"
                      disabled={!activeToken}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2.5">
                    <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                      Tipo de Conteúdo
                    </label>
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-secondary/30 border border-border/30 h-12">
                      <button
                        onClick={() => setFileType("png")}
                        className={cn(
                          "flex items-center justify-center gap-2 rounded-xl text-[12px] font-black uppercase tracking-wider transition-all",
                          fileType === "png" ? "bg-card text-primary shadow-sm" : "text-muted-foreground/40 hover:text-muted-foreground"
                        )}
                      >
                        <FileImage size={14} /> PNG
                      </button>
                      <button
                        onClick={() => setFileType("all")}
                        className={cn(
                          "flex items-center justify-center gap-2 rounded-xl text-[12px] font-black uppercase tracking-wider transition-all",
                          fileType === "all" ? "bg-card text-primary shadow-sm" : "text-muted-foreground/40 hover:text-muted-foreground"
                        )}
                      >
                        <ImageIcon size={14} /> PNG/GIF
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                      Método de Busca
                    </label>
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-secondary/30 border border-border/30 h-12">
                      <button
                        onClick={() => setSearchMethod("channel")}
                        className={cn(
                          "flex items-center justify-center gap-2 rounded-xl text-[12px] font-black uppercase tracking-wider transition-all",
                          searchMethod === "channel" ? "bg-card text-primary shadow-sm" : "text-muted-foreground/40 hover:text-muted-foreground"
                        )}
                      >
                        <Hash size={14} /> Canal
                      </button>
                      <button
                        onClick={() => setSearchMethod("category")}
                        className={cn(
                          "flex items-center justify-center gap-2 rounded-xl text-[12px] font-black uppercase tracking-wider transition-all",
                          searchMethod === "category" ? "bg-card text-primary shadow-sm" : "text-muted-foreground/40 hover:text-muted-foreground"
                        )}
                      >
                        <Grid3x3 size={14} /> Categoria
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2.5">
                    <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                      ID do Alvo ({searchMethod === "channel" ? "Canal" : "Categoria"})
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground/30 group-focus-within:text-primary transition-colors">
                        <Search size={18} />
                      </div>
                      <Input
                        placeholder={`Digite o ID do ${searchMethod === "channel" ? "canal" : "categoria"}...`}
                        value={targetId}
                        onChange={(e) => setTargetId(e.target.value)}
                        className="h-12 pl-12 pr-12 border-border/30 bg-secondary/30 rounded-xl focus:ring-primary/20 font-mono text-[13px]"
                        disabled={!activeToken}
                      />
                      <div className="absolute inset-y-0 right-2 flex items-center">
                        <ChannelPicker 
                          onSelect={setTargetId} 
                          disabled={!activeToken} 
                          type={searchMethod === "category" ? "category" : "text"} 
                          embedded 
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <label className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground/30 ml-1">
                      Imagens por Bloco ({batchSize})
                    </label>
                    <div className="flex items-center gap-3 p-1 rounded-xl bg-secondary/30 border border-border/30 h-12">
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={batchSize}
                        onChange={(e) => setBatchSize(parseInt(e.target.value))}
                        className="flex-1 ml-3 accent-indigo-500 h-1.5 rounded-lg appearance-none cursor-pointer bg-border/30"
                      />
                      <div className="w-10 h-8 flex items-center justify-center rounded-lg bg-card text-[12px] font-bold text-primary mr-1">
                        {batchSize}x
                      </div>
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
                  onClick={handleStart}
                  disabled={starting || !activeToken || !webhookUrl.trim() || !targetId.trim()}
                  className="h-16 w-full bg-indigo-600 text-white font-bold text-[16px] rounded-2xl shadow-xl shadow-indigo-900/20 hover:shadow-indigo-900/40 hover:bg-indigo-700 hover:scale-[1.01] transition-all"
                >
                  {starting ? (
                    <Loader2 size={24} className="mr-3 animate-spin" />
                  ) : (
                    <Download size={24} className="mr-3" />
                  )}
                  {starting ? "Iniciando Scraper..." : "Iniciar Extração de Imagens"}
                </Button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 mb-4">
                <MessageSquare size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Como funciona?</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                O scraper percorre o histórico de mensagens e envia todos os anexos de imagem encontrados para o seu Webhook.
              </p>
            </div>

            <div className="rounded-3xl border border-border/30 bg-card/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 mb-4">
                <Zap size={20} />
              </div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Filtro de Arquivo</h3>
              <p className="text-[12px] text-muted-foreground/40 leading-relaxed font-medium">
                Escolha entre extrair apenas imagens estáticas (PNG) ou incluir animações (GIF).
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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-500/20 bg-indigo-500/10">
              <Activity size={24} className="text-indigo-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Extração Ativa</h1>
              <p className="text-[13px] text-muted-foreground/60 font-medium">Processando mensagens e enviando mídias.</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-12 rounded-3xl border border-border/30 bg-card/40 p-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-2xl font-black tracking-tight text-foreground">Scraping de Histórico</h2>
                <div className="mt-4 flex flex-wrap justify-center md:justify-start gap-2">
                  <div className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-indigo-500/20 bg-indigo-500/10 text-indigo-400">
                    MODO: {searchMethod === "channel" ? "CANAL ÚNICO" : "CATEGORIA INTEIRA"}
                  </div>
                  <div className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-border/20 bg-secondary/30 text-muted-foreground">
                    FILTRO: {fileType === "png" ? "APENAS PNG" : "PNG + GIF"}
                  </div>
                </div>
              </div>

              <div className="text-center md:text-right flex flex-col items-center md:items-end">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/30 mb-1">Tempo Ativo</p>
                <div className="flex items-center gap-2 text-3xl font-black tabular-nums text-foreground">
                  <Clock size={20} className="text-muted-foreground/20" />
                  {fmt(elapsedSeconds)}
                </div>
              </div>
            </div>

            <div className="mt-10 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-bold text-foreground">Imagens Processadas</span>
                <span className="text-[13px] font-black tabular-nums text-foreground">{progress} enviadas</span>
              </div>
              <div className="h-4 rounded-full bg-secondary/40 overflow-hidden border border-border/20 p-0.5">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.4)]"
                  style={{ width: `${Math.min((progress / (total || 100)) * 100, 100)}%` }}
                />
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 bg-indigo-400" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-500" />
                </span>
                <p className="text-[12px] font-bold text-foreground/80 truncate">{statusMessage || "Buscando mídias..."}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <ImageIcon size={12} />
                Capturados
              </div>
              <div className="text-2xl font-black tabular-nums text-indigo-400">{progress}</div>
            </div>

            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <TrendingUp size={12} />
                Velocidade
              </div>
              <div className="text-2xl font-black tabular-nums text-foreground">
                {elapsedSeconds > 0 ? (progress / elapsedSeconds).toFixed(1) : "0"}<span className="text-[12px] font-bold text-muted-foreground/30 ml-1">/sec</span>
              </div>
            </div>

            <div className="rounded-2xl border border-border/30 bg-card/40 p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-3">
                <Send size={12} />
                Status
              </div>
              <div className="text-lg font-black tracking-widest uppercase text-indigo-400">EXECUTANDO</div>
            </div>
          </div>

          <div className="lg:col-span-12">
            <Button
              onClick={handleCancel}
              variant="outline"
              className="h-14 w-full border-red-500/20 bg-red-500/5 text-red-400 font-bold hover:bg-red-500/10 transition-all rounded-2xl"
            >
              <Ban size={20} className="mr-3" /> Cancelar Scraper
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (phase === "completed") {
    return (
      <div className="home-fade-in space-y-6">
        <div className="rounded-3xl border border-emerald-500/20 bg-emerald-500/5 p-12 text-center">
          <div className="relative mx-auto w-fit mb-6">
            <div className="absolute -inset-4 rounded-full bg-emerald-500/20 blur-2xl animate-pulse" />
            <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-emerald-500 text-white shadow-2xl shadow-emerald-500/40 rotate-12">
              <CheckCircle2 size={48} />
            </div>
          </div>
          
          <h2 className="text-3xl font-black tracking-tight text-foreground">Extração Concluída!</h2>
          <p className="mt-2 text-[15px] text-muted-foreground/60 font-medium max-w-md mx-auto">
            {progress} mídias foram enviadas com sucesso para o seu Webhook.
          </p>

          <div className="mt-12 grid grid-cols-2 md:grid-cols-3 gap-4 max-w-2xl mx-auto">
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Enviados</p>
              <p className="text-xl font-black text-emerald-400">{progress}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Tempo Gasto</p>
              <p className="text-xl font-black text-foreground">{fmt(elapsedSeconds)}</p>
            </div>
            <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">Velocidade</p>
              <p className="text-xl font-black text-foreground">{elapsedSeconds > 0 ? (progress / elapsedSeconds).toFixed(1) : "0"} /s</p>
            </div>
          </div>

          <div className="mt-12 flex items-center justify-center gap-4">
            <Button onClick={handleReset} className="h-12 px-8 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20">
              <RotateCcw size={18} className="mr-2" /> Novo Scrape
            </Button>
          </div>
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
        <h2 className="text-2xl font-black tracking-tight text-foreground mb-2">Erro no Scraper</h2>
        <div className="max-w-md mx-auto p-4 rounded-xl bg-red-500/10 border border-red-500/20">
          <p className="text-[13px] text-red-400 font-bold leading-relaxed">{error}</p>
        </div>
        <Button onClick={handleReset} className="mt-8 h-12 px-10 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20">
          Reconfigurar e Tentar
        </Button>
      </div>
    </div>
  )
}

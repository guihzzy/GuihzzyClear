
import { useState, useEffect, useRef, useCallback, useMemo } from "react"
import { createPortal } from "react-dom"
import {
  Archive,
  Trash2,
  Loader2,
  MessageSquare,
  Paperclip,
  Clock,
  HardDrive,
  Cloud,
  FolderOpen,
  ChevronLeft,
  ChevronRight,
  ArrowDown,
  Download,
  FileText,
  Phone,
  PhoneMissed,
  Copy,
  ExternalLink,
  Eye,
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Search,
  Image as ImageIcon,
  Video,
  Music2,
  Link2,
  Calendar,
  Layers,
  ArrowRight,
  History,
  Activity,
  Zap,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { api } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import type { Badge } from "@/types/discord"

const API_BASE = "http://127.0.0.1:3777/api"

interface BackupMeta {
  id: string
  userId: string
  username: string
  avatarUrl: string | null
  badges: Badge[]
  totalMessages: number
  totalAttachments: number
  savedMediaLocally: boolean
  createdAt: string
  folderName: string
  folderPath: string
  jsonFile: string
  durationSeconds: number
}

interface BackupMessage {
  id: string
  type: string
  author: {
    id: string
    username: string
    globalName: string | null
    avatarUrl: string
    bot: boolean
  }
  content: string
  createdTimestamp: number
  attachments: BackupAttachment[]
  embeds: BackupEmbed[]
  stickers: BackupSticker[]
  call?: {
    participants: string[]
    duration: number | null
  }
}

interface BackupAttachment {
  id: string
  name: string
  url: string
  localPath?: string
  contentType: string | null
  size: number
}

interface BackupSticker {
  id: string
  name: string
  url: string
  format: "png" | "apng" | "lottie" | "gif"
}

interface BackupEmbed {
  type: string | null
  title: string | null
  description: string | null
  url: string | null
  color: number | null
  timestamp: string | null
  author: { name: string; url: string | null; iconUrl: string | null } | null
  footer: { text: string; iconUrl: string | null } | null
  thumbnail: { url: string; width: number | null; height: number | null } | null
  image: { url: string; width: number | null; height: number | null } | null
  video: { url: string; width: number | null; height: number | null } | null
  provider: { name: string | null; url: string | null } | null
  fields: { name: string; value: string; inline: boolean }[]
}

interface BackupData {
  version: number
  meta: {
    userId: string
    username: string
    avatarUrl: string | null
    createdAt: string
    totalMessages: number
    totalAttachments: number
    savedMediaLocally: boolean
  }
  messages: BackupMessage[]
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}m ${s}s`
}

function formatSize(bytes: number): string {
  if (bytes === 0) return "0 B"
  const k = 1024
  const sizes = ["B", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return (bytes / Math.pow(k, i)).toFixed(i > 0 ? 1 : 0) + " " + sizes[i]
}

function formatTimestamp(ts: number): string {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

const FALLBACK_IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Crect width='160' height='160' rx='8' fill='%231e1f22'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dominant-baseline='middle' fill='%23606060' font-size='13'%3EImagem indispon\u00edvel%3C/text%3E%3C/svg%3E"

function imgFallback(fallback: string) {
  return (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget
    img.onerror = null
    img.src = fallback
  }
}

function resolveAssetUrl(backupId: string, att: BackupAttachment): string {
  if (att.localPath) {
    const filename = att.localPath.replace(/^assets[\\/]/, '')
    return `${API_BASE}/backups/${backupId}/assets/${encodeURIComponent(filename)}`
  }
  return att.url
}

function processContent(text: string, inline = false): string {
  if (!text) return ""
  const placeholders: string[] = []
  const ph = (html: string) => {
    const idx = placeholders.length
    placeholders.push(html)
    return `\x00PH${idx}\x00`
  }

  let p = text
  p = p.replace(/```([\s\S]+?)```/g, (_, code) => {
    const escaped = code.trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    return ph(`<div class="my-1.5 rounded-xl bg-black/40 border border-white/5 overflow-x-auto shadow-inner"><div class="px-4 py-3 text-[12px] font-mono whitespace-pre-wrap leading-relaxed text-zinc-300">${escaped}</div></div>`)
  })

  p = p.replace(/`([^`]+)`/g, (_, code) => {
    const escaped = code.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    return ph(`<code class="rounded-md bg-white/10 px-1.5 py-0.5 text-[12px] font-mono text-zinc-200 border border-white/5">${escaped}</code>`)
  })

  p = p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

  p = p.replace(/&lt;(a?):([^:]+):(\d+)&gt;/g, (_, animated, name, id) => {
    const ext = animated === "a" ? "gif" : "png"
    return ph(`<img src="https://cdn.discordapp.com/emojis/${id}.${ext}?size=48&quality=lossless" alt=":${name}:" title=":${name}:" class="inline-block h-[1.375em] w-auto align-[-0.3em] object-contain transition-transform hover:scale-125" loading="lazy">`)
  })

  p = p.replace(/&lt;@!?(\d+)&gt;/g, () => ph(`<span class="rounded bg-primary/20 px-1 text-primary-foreground/90 font-bold cursor-default hover:bg-primary/30 transition-colors">@user</span>`))
  p = p.replace(/&lt;#(\d+)&gt;/g, () => ph(`<span class="rounded bg-primary/20 px-1 text-primary-foreground/90 font-bold cursor-default">#channel</span>`))
  p = p.replace(/&lt;@&amp;(\d+)&gt;/g, () => ph(`<span class="rounded bg-primary/20 px-1 text-primary-foreground/90 font-bold cursor-default">@role</span>`))
  
  p = p.replace(/\*\*(.+?)\*\*/g, "<strong class='font-black text-foreground'>$1</strong>")
  p = p.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "<em class='italic opacity-90'>$1</em>")
  p = p.replace(/__(.+?)__/g, "<u class='underline decoration-primary/40 underline-offset-2'>$1</u>")
  p = p.replace(/~~(.+?)~~/g, '<s class="opacity-40">$1</s>')

  p = p.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, (_, text, url) =>
    ph(`<a href="${url}" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline font-bold transition-all underline-offset-4">${text}</a>`))

  p = p.replace(/(https?:\/\/[^\s\x00<]+)/g, (_, url) =>
    ph(`<a href="${url}" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline break-all transition-all underline-offset-4">${url}</a>`))

  p = inline ? p.replace(/\n/g, " ") : p.replace(/\n/g, "<br>")
  p = p.replace(/\x00PH(\d+)\x00/g, (_, idx) => placeholders[parseInt(idx)])
  return p
}

function isNewGroup(msg: BackupMessage, prev: BackupMessage | null): boolean {
  if (!prev) return true
  if (msg.author.id !== prev.author.id) return true
  if (msg.createdTimestamp - prev.createdTimestamp > 7 * 60 * 1000) return true
  return false
}

function isDifferentDay(ts1: number, ts2: number): boolean {
  const d1 = new Date(ts1)
  const d2 = new Date(ts2)
  return d1.getDate() !== d2.getDate() || d1.getMonth() !== d2.getMonth() || d1.getFullYear() !== d2.getFullYear()
}

export default function PaginaBackups() {
  const [backups, setBackups] = useState<BackupMeta[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedBackup, setSelectedBackup] = useState<BackupMeta | null>(null)
  const [backupData, setBackupData] = useState<BackupData | null>(null)
  const [loadingData, setLoadingData] = useState(false)
  const [search, setSearch] = useState("")
  const [chatSearch, setChatSearch] = useState("")
  
  const [lightbox, setLightbox] = useState<{ images: { att: BackupAttachment; url: string }[]; index: number } | null>(null)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; att: BackupAttachment; url: string; localFullPath: string | null } | null>(null)

  const fetchBackups = useCallback(async () => {
    try {
      const res = await api.getBackups()
      setBackups((res.data || []) as BackupMeta[])
    } catch {
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchBackups() }, [fetchBackups])

  const handleSelectBackup = async (meta: BackupMeta) => {
    if (selectedBackup?.id === meta.id) return
    setSelectedBackup(meta)
    setBackupData(null)
    setLoadingData(true)
    try {
      const res = await api.getBackupData(meta.id)
      setBackupData(res.data as BackupData)
    } catch {
    } finally {
      setLoadingData(false)
    }
  }

  const handleDeleteBackup = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    if (!confirm("Deseja realmente excluir este backup?")) return
    try {
      await api.deleteBackup(id)
      setBackups(prev => prev.filter(b => b.id !== id))
      if (selectedBackup?.id === id) {
        setSelectedBackup(null)
        setBackupData(null)
      }
    } catch {}
  }

  const filteredBackups = backups.filter(b => 
    b.username.toLowerCase().includes(search.toLowerCase()) ||
    b.id.toLowerCase().includes(search.toLowerCase())
  )

  const filteredMessages = useMemo(() => {
    if (!backupData) return []
    if (!chatSearch.trim()) return backupData.messages
    return backupData.messages.filter(m => m.content.toLowerCase().includes(chatSearch.toLowerCase()))
  }, [backupData, chatSearch])

  const openLightbox = (att: BackupAttachment, allInBackup: BackupMessage[]) => {
    const images: { att: BackupAttachment; url: string }[] = []
    allInBackup.forEach(m => {
      m.attachments.forEach(a => {
        if (a.contentType?.startsWith("image/")) {
          images.push({ att: a, url: resolveAssetUrl(selectedBackup!.id, a) })
        }
      })
    })
    const idx = images.findIndex(img => img.att.id === att.id)
    setLightbox({ images, index: idx >= 0 ? idx : 0 })
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary/40" />
      </div>
    )
  }

  return (
    <div className="flex h-full -m-6 overflow-hidden bg-sidebar/5 rounded-3xl border border-border/20 shadow-2xl relative">
      {/* ── Sidebar de Backups ── */}
      <div className="w-80 flex-shrink-0 border-r border-border/40 bg-card/20 backdrop-blur-xl flex flex-col">
        <div className="p-6 border-b border-border/20 bg-card/40">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-inner">
              <Archive size={20} />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-foreground">Backups</h1>
              <p className="text-[10px] text-muted-foreground/40 font-bold uppercase tracking-widest">{backups.length} arquivos salvos</p>
            </div>
          </div>

          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/40 transition-colors group-focus-within:text-primary" size={14} />
            <input
              type="text"
              placeholder="Buscar backup..."
              className="w-full h-11 rounded-xl bg-secondary/30 pl-10 pr-4 text-[13px] font-medium border border-border/20 focus:border-primary/40 focus:bg-secondary/50 outline-none transition-all placeholder:text-muted-foreground/30"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto sidebar-nav-scroll p-4 space-y-2">
          {filteredBackups.length === 0 ? (
            <div className="text-center py-20 opacity-20">
              <Archive size={48} className="mx-auto mb-4" />
              <p className="text-[11px] font-black uppercase tracking-widest">Nenhum backup</p>
            </div>
          ) : (
            filteredBackups.map((meta) => (
              <button
                key={meta.id}
                onClick={() => handleSelectBackup(meta)}
                className={cn(
                  "w-full group relative flex flex-col gap-3 rounded-2xl p-4 text-left transition-all duration-300",
                  selectedBackup?.id === meta.id
                    ? "bg-primary/10 border-primary/50 shadow-xl shadow-primary/10 scale-[1.02]"
                    : "hover:bg-secondary/40 border border-transparent hover:border-border/30"
                )}
              >
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Avatar className={cn("h-11 w-11 border-2 transition-transform duration-500", selectedBackup?.id === meta.id ? "border-primary/40" : "border-border/30")}>
                      <AvatarImage src={meta.avatarUrl || ""} />
                      <AvatarFallback className={cn("text-sm font-black", selectedBackup?.id === meta.id ? "bg-primary/20 text-primary" : "bg-secondary")}>
                        {meta.username[0]?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    {meta.savedMediaLocally && (
                      <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-emerald-500 border-4 border-sidebar flex items-center justify-center shadow-lg" title="Mídia Local">
                        <HardDrive size={8} className="text-white" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={cn("text-[14px] font-black truncate", selectedBackup?.id === meta.id ? "text-primary" : "text-foreground")}>
                      {meta.username}
                    </p>
                    <p className={cn("text-[10px] font-bold opacity-60 uppercase tracking-widest", selectedBackup?.id === meta.id ? "text-primary/70" : "text-muted-foreground")}>
                      {formatDate(meta.createdAt)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={cn(
                      "h-8 w-8 rounded-xl shrink-0 transition-all opacity-0 group-hover:opacity-100",
                      selectedBackup?.id === meta.id ? "hover:bg-primary/20 text-primary" : "hover:bg-red-500/10 hover:text-red-500"
                    )}
                    onClick={(e) => handleDeleteBackup(e, meta.id)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div className={cn("rounded-lg px-2 py-1.5 flex items-center gap-2", selectedBackup?.id === meta.id ? "bg-primary/20 text-primary" : "bg-secondary/20")}>
                    <MessageSquare size={10} className={cn(selectedBackup?.id === meta.id ? "opacity-80" : "opacity-40")} />
                    <span className="text-[10px] font-black">{meta.totalMessages} <span className={cn("font-bold ml-0.5", selectedBackup?.id === meta.id ? "opacity-60" : "opacity-40")}>MSG</span></span>
                  </div>
                  <div className={cn("rounded-lg px-2 py-1.5 flex items-center gap-2", selectedBackup?.id === meta.id ? "bg-primary/20 text-primary" : "bg-secondary/20")}>
                    <Paperclip size={10} className={cn(selectedBackup?.id === meta.id ? "opacity-80" : "opacity-40")} />
                    <span className="text-[10px] font-black">{meta.totalAttachments} <span className={cn("font-bold ml-0.5", selectedBackup?.id === meta.id ? "opacity-60" : "opacity-40")}>FILE</span></span>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* ── Content Area ── */}
      <div className="flex-1 flex flex-col overflow-hidden bg-card/10 backdrop-blur-md">
        {!selectedBackup ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
            <div className="relative mb-8 group">
              <div className="absolute -inset-12 rounded-full bg-primary/5 blur-3xl animate-pulse group-hover:bg-primary/10 transition-all" />
              <Archive size={80} className="text-muted-foreground/10 relative transform group-hover:scale-110 transition-transform duration-700" />
            </div>
            <h2 className="text-xl font-black text-foreground mb-2">Selecione um Backup</h2>
            <p className="text-sm text-muted-foreground/40 max-w-sm leading-relaxed font-medium">
              Explore o histórico de mensagens, mídias e arquivos salvos localmente com total fidelidade visual.
            </p>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Header do Chat */}
            <div className="flex items-center justify-between px-8 py-4 border-b border-border/20 bg-card/40 backdrop-blur-xl shrink-0 z-10">
              <div className="flex items-center gap-4">
                <Avatar className="h-10 w-10 border border-border/20 shadow-lg">
                  <AvatarImage src={selectedBackup.avatarUrl || ""} />
                  <AvatarFallback className="bg-secondary text-xs font-black">{selectedBackup.username[0]?.toUpperCase()}</AvatarFallback>
                </Avatar>
                <div>
                  <h2 className="text-sm font-black text-foreground uppercase tracking-widest">{selectedBackup.username}</h2>
                  <p className="text-[10px] text-muted-foreground/40 font-bold flex items-center gap-2">
                    <History size={10} /> Backup de {formatDate(selectedBackup.createdAt)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                 <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/40" size={14} />
                    <input
                      type="text"
                      placeholder="Filtrar mensagens..."
                      className="h-9 w-64 rounded-xl bg-secondary/30 pl-10 pr-4 text-[12px] font-medium border border-border/20 focus:border-primary/40 outline-none transition-all"
                      value={chatSearch}
                      onChange={(e) => setChatSearch(e.target.value)}
                    />
                 </div>
                 <div className="h-6 w-px bg-border/20 mx-2" />
                 <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl hover:bg-primary/10 hover:text-primary transition-all" onClick={() => window.electronAPI?.shell.openPath(selectedBackup.folderPath)}>
                    <FolderOpen size={18} />
                 </Button>
              </div>
            </div>

            {/* Visualizador de Chat */}
            <div className="flex-1 overflow-y-auto sidebar-nav-scroll bg-black/5">
              {loadingData ? (
                <div className="flex flex-col items-center justify-center h-full gap-4">
                  <Loader2 className="h-10 w-10 animate-spin text-primary/40" />
                  <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/30">Carregando mensagens...</p>
                </div>
              ) : backupData ? (
                <div className="px-6 py-10 space-y-0.5">
                  <div className="mb-12 px-2">
                     <Avatar className="h-20 w-20 border-4 border-white/5 shadow-2xl mb-4">
                        <AvatarImage src={selectedBackup.avatarUrl || ""} />
                        <AvatarFallback className="text-2xl font-black">{selectedBackup.username[0]?.toUpperCase()}</AvatarFallback>
                     </Avatar>
                     <h3 className="text-2xl font-black text-foreground mb-1">{selectedBackup.username}</h3>
                     <p className="text-sm text-muted-foreground font-medium mb-6">Este é o início do histórico de mensagens diretas com <span className="text-foreground font-bold">@{selectedBackup.username}</span>.</p>
                     <div className="h-px bg-gradient-to-r from-border/40 via-border/10 to-transparent w-full" />
                  </div>

                  {filteredMessages.map((msg, idx) => {
                    const prev = idx > 0 ? filteredMessages[idx - 1] : null
                    const isNew = isNewGroup(msg, prev)
                    const isDayDiff = prev ? isDifferentDay(msg.createdTimestamp, prev.createdTimestamp) : true

                    return (
                      <div key={msg.id}>
                        {isDayDiff && (
                          <div className="flex items-center gap-4 my-8 px-4">
                            <div className="flex-1 h-px bg-border/20" />
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/30 whitespace-nowrap">
                              {new Date(msg.createdTimestamp).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" })}
                            </span>
                            <div className="flex-1 h-px bg-border/20" />
                          </div>
                        )}

                        <div className={cn(
                          "group relative flex gap-4 px-4 hover:bg-white/[0.02] transition-colors",
                          isNew ? "mt-5 pt-1" : "mt-0"
                        )}>
                          {isNew ? (
                            <Avatar className="h-10 w-10 mt-1 shrink-0 border border-white/5 shadow-sm">
                              <AvatarImage src={msg.author.avatarUrl} />
                              <AvatarFallback className="bg-secondary text-[10px] font-black">{msg.author.username[0]?.toUpperCase()}</AvatarFallback>
                            </Avatar>
                          ) : (
                            <div className="w-10 shrink-0 text-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <span className="text-[9px] font-bold text-muted-foreground/30 font-mono mt-2.5 inline-block">
                                {new Date(msg.createdTimestamp).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                              </span>
                            </div>
                          )}

                          <div className="flex-1 min-w-0 pb-1">
                            {isNew && (
                              <div className="flex items-center gap-2 mb-1">
                                <span className={cn("text-[14px] font-black", msg.author.id === selectedBackup.userId ? "text-foreground" : "text-primary hover:underline cursor-pointer")}>
                                  {msg.author.globalName || msg.author.username}
                                </span>
                                {msg.author.bot && (
                                  <span className="bg-primary/20 text-primary-foreground px-1 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter">BOT</span>
                                )}
                                <span className="text-[10px] font-bold text-muted-foreground/20 font-mono">
                                  {formatDate(new Date(msg.createdTimestamp).toISOString())}
                                </span>
                              </div>
                            )}

                            {msg.content && (
                              <div 
                                className="text-[14px] leading-relaxed text-zinc-300 font-medium break-words"
                                dangerouslySetInnerHTML={{ __html: processContent(msg.content) }}
                              />
                            )}

                            {/* Attachments */}
                            {msg.attachments.length > 0 && (
                              <div className="mt-2 space-y-2">
                                {msg.attachments.map(att => {
                                  const url = resolveAssetUrl(selectedBackup.id, att)
                                  const isImg = att.contentType?.startsWith("image/")
                                  const isVideo = att.contentType?.startsWith("video/")
                                  const isAudio = att.contentType?.startsWith("audio/")

                                  if (isImg) {
                                    return (
                                      <div key={att.id} className="relative group/media inline-block max-w-[500px]">
                                         <img 
                                          src={url} 
                                          alt={att.name} 
                                          className="rounded-xl border border-white/5 shadow-lg max-h-[400px] cursor-zoom-in hover:opacity-90 transition-all"
                                          onClick={() => openLightbox(att, filteredMessages)}
                                          onContextMenu={(e) => {
                                            e.preventDefault()
                                            setContextMenu({ x: e.clientX, y: e.clientY, att, url, localFullPath: att.localPath ? `${selectedBackup.folderPath}/${att.localPath}` : null })
                                          }}
                                         />
                                         <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover/media:opacity-100 transition-opacity">
                                            <Button variant="ghost" size="icon" className="h-8 w-8 bg-black/60 backdrop-blur-md rounded-lg text-white/70 hover:text-white" onClick={() => window.electronAPI?.shell.openExternal(url)}>
                                               <Download size={14} />
                                            </Button>
                                         </div>
                                      </div>
                                    )
                                  }

                                  if (isVideo) {
                                    return (
                                      <div key={att.id} className="rounded-xl border border-white/5 shadow-lg overflow-hidden max-w-[500px] bg-black/40">
                                         <video src={url} controls className="w-full max-h-[400px]" />
                                      </div>
                                    )
                                  }

                                  return (
                                    <div key={att.id} className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all max-w-[400px]">
                                       <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-primary/10 text-primary">
                                          <FileText size={20} />
                                       </div>
                                       <div className="flex-1 min-w-0">
                                          <p className="text-[13px] font-bold text-foreground truncate">{att.name}</p>
                                          <p className="text-[10px] font-medium text-muted-foreground/40">{formatSize(att.size)}</p>
                                       </div>
                                       <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => window.electronAPI?.shell.openExternal(url)}>
                                          <Download size={16} />
                                       </Button>
                                    </div>
                                  )
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center opacity-20">
                  <Zap size={48} className="mb-4" />
                  <p className="text-[11px] font-black uppercase tracking-widest">Nenhuma mensagem encontrada</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox e ContextMenu */}
      {lightbox && (
        <ImageLightbox
          images={lightbox.images}
          initialIndex={lightbox.index}
          onClose={() => setLightbox(null)}
          onContextMenu={(e, att, url) => {
            e.preventDefault()
            setContextMenu({ x: e.clientX, y: e.clientY, att, url, localFullPath: att.localPath ? `${selectedBackup!.folderPath}/${att.localPath}` : null })
          }}
        />
      )}

      {contextMenu && (
        <AttachmentContextMenu menu={contextMenu} onClose={() => setContextMenu(null)} />
      )}
    </div>
  )
}

function ImageLightbox({ images, initialIndex, onClose, onContextMenu }: {
  images: { att: BackupAttachment; url: string }[]
  initialIndex: number
  onClose: () => void
  onContextMenu: (e: React.MouseEvent, att: BackupAttachment, url: string) => void
}) {
  const [index, setIndex] = useState(initialIndex)
  const [zoom, setZoom] = useState(1)
  const current = images[index]

  return createPortal(
    <div className="fixed inset-0 z-[9998] flex flex-col bg-black/95 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="h-14 flex items-center justify-between px-6 border-b border-white/5">
        <div className="flex items-center gap-3">
          <p className="text-sm font-bold text-white/80">{current.att.name}</p>
          <span className="text-[10px] font-black bg-white/10 px-2 py-0.5 rounded-full text-white/40 uppercase tracking-widest">
            {index + 1} / {images.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="h-9 w-9 text-white/40 hover:text-white hover:bg-white/10" onClick={() => setZoom(z => Math.min(z + 0.5, 5))}><ZoomIn size={18} /></Button>
          <Button variant="ghost" size="icon" className="h-9 w-9 text-white/40 hover:text-white hover:bg-white/10" onClick={() => setZoom(z => Math.max(z - 0.5, 0.5))}><ZoomOut size={18} /></Button>
          <div className="w-px h-5 bg-white/10 mx-2" />
          <Button variant="ghost" size="icon" className="h-9 w-9 text-white/40 hover:text-white hover:bg-white/10" onClick={() => window.electronAPI?.shell.openExternal(current.url)}><Download size={18} /></Button>
          <Button variant="ghost" size="icon" className="h-9 w-9 text-white/40 hover:text-white hover:bg-white/10" onClick={onClose}><X size={20} /></Button>
        </div>
      </div>
      
      <div className="flex-1 relative flex items-center justify-center p-12">
        <button className="absolute left-6 h-14 w-14 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-white transition-all disabled:opacity-0" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          <ChevronLeft size={32} />
        </button>
        
        <div className="relative max-h-full max-w-full overflow-hidden flex items-center justify-center">
           <img
            src={current.url}
            alt={current.att.name}
            className="max-h-[calc(100vh-200px)] max-w-full object-contain transition-transform duration-200"
            style={{ transform: `scale(${zoom})` }}
            onContextMenu={(e) => onContextMenu(e, current.att, current.url)}
           />
        </div>

        <button className="absolute right-6 h-14 w-14 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-white transition-all disabled:opacity-0" disabled={index === images.length - 1} onClick={() => setIndex(index + 1)}>
          <ChevronRight size={32} />
        </button>
      </div>

      <div className="h-24 bg-black/40 flex items-center justify-center px-12 gap-2 overflow-x-auto sidebar-nav-scroll border-t border-white/5">
        {images.map((img, i) => (
          <button key={img.att.id} onClick={() => setIndex(i)} className={cn("h-16 w-16 shrink-0 rounded-lg overflow-hidden border-2 transition-all", i === index ? "border-primary scale-110 shadow-lg shadow-primary/20" : "border-transparent opacity-40 hover:opacity-100")}>
            <img src={img.url} className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>,
    document.body
  )
}

function AttachmentContextMenu({ menu, onClose }: { menu: { x: number; y: number; att: BackupAttachment; url: string; localFullPath: string | null }; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose() }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [onClose])

  const items = [
    { icon: <ExternalLink size={14} />, label: "Abrir Original", action: () => window.electronAPI?.shell.openExternal(menu.att.url) },
    { icon: <Download size={14} />, label: "Baixar Arquivo", action: () => { const a = document.createElement("a"); a.href = menu.url; a.download = menu.att.name; a.click() } },
    { icon: <Copy size={14} />, label: "Copiar Link", action: () => { navigator.clipboard.writeText(menu.att.url); } },
    { icon: <FolderOpen size={14} />, label: "Mostrar na Pasta", action: () => { if (menu.localFullPath) window.electronAPI?.shell.showItemInFolder(menu.localFullPath) }, show: !!menu.localFullPath },
  ].filter(i => i.show !== false)

  return (
    <div ref={ref} className="fixed z-[9999] min-w-[180px] bg-card/90 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl py-2 animate-in fade-in zoom-in-95 duration-100" style={{ left: menu.x, top: menu.y }}>
      {items.map((item, i) => (
        <button key={i} className="w-full flex items-center gap-3 px-4 py-2 text-[13px] font-bold text-foreground hover:bg-primary hover:text-white transition-all text-left" onClick={() => { item.action(); onClose() }}>
          {item.icon} {item.label}
        </button>
      ))}
    </div>
  )
}

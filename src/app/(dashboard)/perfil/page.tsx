
import { useEffect, useState, useCallback } from "react"
import {
  User,
  Shield,
  Crown,
  Calendar,
  Clock,
  Hash,
  RefreshCw,
  Loader2,
  Copy,
  Check,
  Sparkles,
  Star,
  CreditCard,
  ChevronRight,
  Zap,
  Eye,
  EyeOff,
  Monitor,
  Globe,
  Smartphone,
  Mail,
  SmartphoneIcon,
  ShieldCheck,
  History,
  TrendingUp,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { api } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import type { DiscordUser, Badge, CachedProfile } from "@/types/discord"

interface ProfileResponse {
  user: DiscordUser
  avatarUrl: string | null
  badges: Badge[]
  profileData: CachedProfile | null
  tokenId: string
  label: string
  addedAt: string
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

function formatDuration(startIso: string): string {
  const now = new Date()
  const start = new Date(startIso)
  const diffMs = now.getTime() - start.getTime()
  const days = Math.floor(diffMs / 86400000)
  const years = Math.floor(days / 365)
  const months = Math.floor((days % 365) / 30)
  const remainDays = days - years * 365 - months * 30
  const parts: string[] = []
  if (years > 0) parts.push(`${years} ano${years > 1 ? "s" : ""}`)
  if (months > 0) parts.push(`${months} mês${months > 1 ? "es" : ""}`)
  if (remainDays > 0 && years === 0) parts.push(`${remainDays} dia${remainDays > 1 ? "s" : ""}`)
  if (parts.length > 1) return parts.slice(0, -1).join(", ") + " e " + parts[parts.length - 1]
  return parts[0] || "Menos de 1 dia"
}

function getPremiumLabel(premiumType: number): string | null {
  switch (premiumType) {
    case 1: return "Nitro Classic"
    case 2: return "Nitro"
    case 3: return "Nitro Basic"
    default: return null
  }
}

const NITRO_LEVELS = [
  { days: 30,   name: "Bronze",    img: "https://ik.imagekit.io/xys3wb0qo/badges/bronze.png" },
  { days: 90,   name: "Prata",     img: "https://ik.imagekit.io/xys3wb0qo/badges/silver.png" },
  { days: 180,  name: "Ouro",      img: "https://ik.imagekit.io/xys3wb0qo/badges/gold.png" },
  { days: 365,  name: "Platina",   img: "https://ik.imagekit.io/xys3wb0qo/badges/platinum.png" },
  { days: 730,  name: "Diamante",  img: "https://ik.imagekit.io/xys3wb0qo/badges/diamond.png" },
  { days: 1095, name: "Esmeralda", img: "https://ik.imagekit.io/xys3wb0qo/badges/emerald.png" },
  { days: 1825, name: "Rubi",      img: "https://ik.imagekit.io/xys3wb0qo/badges/ruby.png" },
  { days: 2190, name: "Opala",     img: "https://ik.imagekit.io/xys3wb0qo/badges/opal.png" },
]

function getNitroProgress(premiumSince: string) {
  const totalDays = Math.floor((Date.now() - new Date(premiumSince).getTime()) / 86400000)
  let currentIdx = -1
  let nextIdx = 0
  for (let i = 0; i < NITRO_LEVELS.length; i++) {
    if (totalDays >= NITRO_LEVELS[i].days) {
      currentIdx = i
      if (i + 1 < NITRO_LEVELS.length) nextIdx = i + 1
      else nextIdx = -1
    } else {
      nextIdx = i
      break
    }
  }
  const current = currentIdx >= 0 ? NITRO_LEVELS[currentIdx] : null
  const next = nextIdx >= 0 ? NITRO_LEVELS[nextIdx] : null
  const prevDays = current ? current.days : 0
  const nextDays = next ? next.days : prevDays
  const rangeProgress = next ? ((totalDays - prevDays) / (nextDays - prevDays)) * 100 : 100
  const daysToNext = next ? Math.max(0, nextDays - totalDays) : 0
  return { totalDays, current, next, currentIdx, progress: Math.min(100, Math.max(0, rangeProgress)), daysToNext }
}

const BOOST_LEVELS: Record<number, string> = {
  1:  "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost1.svg",
  2:  "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost2.svg",
  3:  "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost3.svg",
  6:  "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost4.svg",
  9:  "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost5.svg",
  12: "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost6.svg",
  15: "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost7.svg",
  18: "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost8.svg",
  24: "https://ik.imagekit.io/xys3wb0qo/boosts/discordboost9.svg",
}
const BOOST_THRESHOLDS = [1, 2, 3, 6, 9, 12, 15, 18, 24]

function getBoostProgress(boostSince: string) {
  const now = Date.now()
  const start = new Date(boostSince).getTime()
  const monthsElapsed = (now - start) / (30.44 * 24 * 60 * 60 * 1000)
  let prevMonth = 1
  let nextMonth = 2
  for (const m of BOOST_THRESHOLDS) {
    if (monthsElapsed >= m) prevMonth = m
    else { nextMonth = m; break; }
  }
  if (monthsElapsed >= 24) { prevMonth = 24; nextMonth = -1 }
  const currentImg = BOOST_LEVELS[prevMonth]
  const nextImg = nextMonth > 0 ? BOOST_LEVELS[nextMonth] : null
  const rangeDays = nextMonth > 0 ? (nextMonth - prevMonth) * 30.44 : 1
  const elapsed = monthsElapsed - prevMonth > 0 ? (monthsElapsed - prevMonth) * 30.44 : 0
  const progress = nextMonth > 0 ? Math.min(100, (elapsed / rangeDays) * 100) : 100
  const daysToNext = nextMonth > 0 ? Math.max(0, Math.ceil((nextMonth * 30.44 * 86400000 - (now - start)) / 86400000)) : 0
  return { prevMonth, nextMonth, currentImg, nextImg, progress, daysToNext, monthsElapsed: Math.floor(monthsElapsed) }
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }}
      className="ml-auto text-muted-foreground/30 hover:text-foreground transition-colors p-1"
    >
      {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
    </button>
  )
}

function obfuscarEmail(email: string): string {
  const [local, dominio] = email.split("@")
  if (!dominio) return "••••••"
  const visivel = local.slice(0, 2)
  return `${visivel}${"•".repeat(Math.max(local.length - 2, 3))}@${dominio}`
}

function obfuscarTelefone(phone: string): string {
  const digitos = phone.replace(/\D/g, "")
  if (digitos.length <= 4) return "••••"
  return "•".repeat(digitos.length - 4) + digitos.slice(-4)
}

export default function PaginaPerfil() {
  const [profile, setProfile] = useState<ProfileResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState("")
  const [mostrarEmail, setMostrarEmail] = useState(false)
  const [mostrarTelefone, setMostrarTelefone] = useState(false)
  const [accountStatus, setAccountStatus] = useState<{ status: string; platform: string }>({ status: 'online', platform: 'desktop' })
  const [changingStatus, setChangingStatus] = useState(false)
  const [changingPlatform, setChangingPlatform] = useState(false)

  const fetchProfile = useCallback(async () => {
    try {
      const res = await api.getProfile()
      setProfile(res.data as ProfileResponse)
      setError("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar perfil")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchProfile() }, [fetchProfile])

  useEffect(() => {
    api.getAccountStatus().then((res) => {
      if (res.data) setAccountStatus({ status: (res.data as any).status, platform: (res.data as any).platform })
    }).catch(() => {})
  }, [])

  const handleStatusChange = async (status: string) => {
    setChangingStatus(true)
    try {
      const res = await api.setAccountStatus({ status })
      if (res.data) setAccountStatus({ status: (res.data as any).status, platform: (res.data as any).platform })
    } catch {}
    setChangingStatus(false)
  }

  const handlePlatformChange = async (platform: string) => {
    setChangingPlatform(true)
    try {
      const res = await api.setAccountStatus({ platform })
      if (res.data) setAccountStatus({ status: (res.data as any).status, platform: (res.data as any).platform })
    } catch {}
    setChangingPlatform(false)
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      const res = await api.refreshProfile()
      setProfile(res.data as ProfileResponse)
    } catch {}
    setRefreshing(false)
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 size={32} className="animate-spin text-primary/20" />
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="home-fade-in space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10">
            <User size={20} className="text-red-400" />
          </div>
          <h1 className="text-xl font-bold text-foreground">Perfil</h1>
        </div>
        <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-12 text-center">
          <p className="text-sm text-red-400/80 font-medium">{error || "Nenhuma conta selecionada"}</p>
          <Button variant="outline" className="mt-4 border-red-500/20 text-red-400 hover:bg-red-500/10" onClick={() => window.location.reload()}>
            Tentar novamente
          </Button>
        </div>
      </div>
    )
  }

  const { user, avatarUrl, badges, profileData } = profile
  const displayName = user.global_name || user.username
  const showUsername = user.global_name && user.global_name !== user.username
  const premiumLabel = getPremiumLabel(profileData?.premiumType ?? user.premium_type ?? 0)
  const createdAt = profileData?.createdAt || null
  const premiumSince = profileData?.premiumSince || null
  const boostSince = profileData?.premiumGuildSince || null

  const bannerColor = user.accent_color
    ? `#${user.accent_color.toString(16).padStart(6, "0")}`
    : null

  const bannerUrl = user.banner && user.id
    ? `https://cdn.discordapp.com/banners/${user.id}/${user.banner}.${user.banner.startsWith("a_") ? "gif" : "png"}?size=1024`
    : null

  return (
    <div className="space-y-6">
      {/* ═══ HEADER ═══ */}
      <div className="home-fade-in home-stagger-1 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
            <User size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Perfil</h1>
            <p className="text-[13px] text-muted-foreground/60 font-medium">Informações e status da sua conta.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-9 border-border/40 bg-card/50 text-[12px] font-semibold hover:bg-secondary/60"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            {refreshing ? <Loader2 size={14} className="mr-2 animate-spin" /> : <RefreshCw size={14} className="mr-2" />}
            Sincronizar
          </Button>
        </div>
      </div>

      {/* ═══ BANNER & AVATAR ═══ */}
      <div className="home-fade-in home-stagger-2 group relative rounded-3xl border border-border/30 bg-card/40 overflow-hidden">
        <div
          className="h-40 relative overflow-hidden"
          style={{
            background: bannerUrl
              ? `url(${bannerUrl}) center/cover no-repeat`
              : bannerColor
              ? bannerColor
              : "linear-gradient(135deg, hsl(var(--primary)/0.2), hsl(var(--primary)/0.05))",
          }}
        >
          {bannerUrl && <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px]" />}
          <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-card/90 to-transparent" />
        </div>

        <div className="relative px-8 pb-8">
          <div className="-mt-16 flex items-end gap-6">
            <div className="relative group/avatar">
              <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-primary/40 to-purple-500/40 blur-md opacity-0 group-hover/avatar:opacity-100 transition duration-500" />
              <Avatar className="h-32 w-32 border-4 border-card/60 ring-2 ring-border/50 shrink-0 relative">
                <AvatarImage src={avatarUrl || undefined} alt={displayName} />
                <AvatarFallback className="bg-secondary text-primary text-3xl font-bold">
                  {displayName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className={cn(
                "absolute bottom-2 right-2 h-7 w-7 rounded-full border-4 border-card",
                accountStatus.status === 'online' ? 'bg-emerald-500' :
                accountStatus.status === 'idle' ? 'bg-yellow-500' :
                accountStatus.status === 'dnd' ? 'bg-red-500' : 'bg-zinc-500'
              )} />
            </div>

            <div className="flex-1 min-w-0 pb-2">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-3xl font-black tracking-tight text-foreground">{displayName}</h2>
                {showUsername && (
                  <span className="text-lg font-medium text-muted-foreground/40 mt-1">@{user.username}</span>
                )}
              </div>
              
              <div className="flex items-center gap-4 mt-3">
                {badges.length > 0 && (
                  <div className="flex items-center gap-2 bg-secondary/30 px-3 py-1.5 rounded-xl border border-border/20">
                    {badges.map((badge) => (
                      <Tooltip key={badge.name}>
                        <TooltipTrigger asChild>
                          <img src={badge.url} alt={badge.tooltip} className="h-5 w-5 drop-shadow-sm hover:scale-110 transition-transform cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-[11px] font-medium">{badge.tooltip}</TooltipContent>
                      </Tooltip>
                    ))}
                  </div>
                )}
                
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-muted-foreground/30">
                  <Hash size={12} />
                  {user.id}
                </div>
              </div>
            </div>

            {/* Status & Platform Toggles */}
            <div className="hidden lg:flex flex-col gap-3 pb-2">
              <div className="flex items-center justify-center gap-1.5 bg-secondary/30 p-1.5 rounded-2xl border border-border/20">
                {([
                  { key: 'online', color: 'bg-emerald-500', label: 'Online' },
                  { key: 'idle', color: 'bg-yellow-500', label: 'Ausente' },
                  { key: 'dnd', color: 'bg-red-500', label: 'Não Perturbe' },
                  { key: 'invisible', color: 'bg-zinc-500', label: 'Invisível' },
                ] as const).map((s) => (
                  <Tooltip key={s.key}>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => handleStatusChange(s.key)}
                        disabled={changingStatus}
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-xl transition-all duration-300",
                          accountStatus.status === s.key
                            ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-105'
                            : 'hover:bg-secondary/80 text-muted-foreground/40'
                        )}
                      >
                        <div className={cn("h-2.5 w-2.5 rounded-full", s.color, accountStatus.status === s.key && "ring-2 ring-primary-foreground/30")} />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-[11px] font-bold">{s.label}</TooltipContent>
                  </Tooltip>
                ))}
              </div>

              <div className="flex items-center justify-center gap-1.5 bg-secondary/30 p-1.5 rounded-2xl border border-border/20">
                {([
                  { key: 'desktop', icon: Monitor, label: 'Desktop' },
                  { key: 'web', icon: Globe, label: 'Navegador' },
                  { key: 'mobile', icon: Smartphone, label: 'Mobile' },
                ] as const).map((p) => (
                  <Tooltip key={p.key}>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => handlePlatformChange(p.key)}
                        disabled={changingPlatform}
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-xl transition-all duration-300",
                          accountStatus.platform === p.key
                            ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-105'
                            : 'hover:bg-secondary/80 text-muted-foreground/40'
                        )}
                      >
                        {changingPlatform && accountStatus.platform === p.key ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <p.icon size={14} />
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-[11px] font-bold">{p.label}</TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ═══ LEFT COLUMN: Progress & Analytics ═══ */}
        <div className="lg:col-span-7 space-y-6">
          {/* Nitro & Boost */}
          <div className="grid grid-cols-1 gap-6">
            {premiumSince && premiumLabel && (() => {
              const nitro = getNitroProgress(premiumSince)
              return (
                <div className="home-fade-in home-stagger-3 stat-accent rounded-3xl border border-border/30 bg-card/50 p-6" style={{ '--stat-accent-color': '#f47fff' } as React.CSSProperties}>
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f47fff]/10 text-[#f47fff]">
                        <Crown size={20} />
                      </div>
                      <div>
                        <h3 className="text-[15px] font-bold text-foreground">Progresso {premiumLabel}</h3>
                        <p className="text-[11px] text-muted-foreground/40 font-medium">{nitro.totalDays} dias de assinatura ativa</p>
                      </div>
                    </div>
                    {nitro.current && (
                      <div className="flex items-center gap-2 bg-secondary/30 px-3 py-1.5 rounded-xl border border-border/20">
                        <img src={nitro.current.img} alt={nitro.current.name} className="h-5 w-5" />
                        <span className="text-[11px] font-bold text-foreground">{nitro.current.name}</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <div className="flex-1">
                        <div className="h-3 rounded-full bg-secondary/50 overflow-hidden border border-border/20">
                          <div
                            className="h-full rounded-full transition-all duration-1000 ease-out shadow-[0_0_12px_rgba(244,127,255,0.3)]"
                            style={{ width: `${nitro.progress}%`, background: "linear-gradient(90deg, #f47fff, #c084fc, #818cf8)" }}
                          />
                        </div>
                      </div>
                      <span className="text-[13px] font-black tabular-nums text-foreground">{Math.round(nitro.progress)}%</span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest text-muted-foreground/30">
                      <span>{nitro.current?.name ?? "Assinante"}</span>
                      {nitro.next ? (
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground/40 lowercase">{nitro.daysToNext}d p/ evoluir</span>
                          <img src={nitro.next.img} alt={nitro.next.name} className="h-4 w-4 opacity-30 grayscale" />
                        </div>
                      ) : (
                        <span className="text-emerald-400/60">Nível Máximo Atingido</span>
                      )}
                    </div>
                  </div>

                  <div className="mt-8 flex items-center justify-between gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {NITRO_LEVELS.map((lvl, i) => {
                      const unlocked = nitro.totalDays >= lvl.days
                      const isCurrent = i === nitro.currentIdx
                      return (
                        <Tooltip key={lvl.name}>
                          <TooltipTrigger asChild>
                            <div className={cn(
                              "flex flex-col items-center gap-2 min-w-[50px] transition-all duration-300",
                              isCurrent ? "scale-110" : "hover:scale-105"
                            )}>
                              <div className={cn(
                                "relative flex h-10 w-10 items-center justify-center rounded-xl border transition-all",
                                unlocked ? "bg-secondary/40 border-[#f47fff]/30 shadow-lg shadow-[#f47fff]/5" : "bg-transparent border-border/20 opacity-20 grayscale"
                              )}>
                                <img src={lvl.img} alt={lvl.name} className="h-6 w-6" />
                                {unlocked && !isCurrent && <Check size={10} className="absolute -top-1 -right-1 text-emerald-400 bg-card rounded-full" />}
                              </div>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="text-[10px] font-bold">{lvl.name} ({lvl.days}d)</TooltipContent>
                        </Tooltip>
                      )
                    })}
                  </div>
                </div>
              )
            })()}

            {boostSince && (() => {
              const boost = getBoostProgress(boostSince)
              return (
                <div className="home-fade-in home-stagger-4 stat-accent rounded-3xl border border-border/30 bg-card/50 p-6" style={{ '--stat-accent-color': '#ff73fa' } as React.CSSProperties}>
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff73fa]/10 text-[#ff73fa]">
                        <Zap size={20} />
                      </div>
                      <div>
                        <h3 className="text-[15px] font-bold text-foreground">Progresso Server Boost</h3>
                        <p className="text-[11px] text-muted-foreground/40 font-medium">{boost.monthsElapsed} meses boostando servidores</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 bg-secondary/30 px-3 py-1.5 rounded-xl border border-border/20">
                      <img src={boost.currentImg} alt="Boost" className="h-5 w-5" />
                      <span className="text-[11px] font-bold text-foreground">{boost.prevMonth}m</span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <div className="flex-1">
                        <div className="h-3 rounded-full bg-secondary/50 overflow-hidden border border-border/20">
                          <div
                            className="h-full rounded-full transition-all duration-1000 ease-out shadow-[0_0_12px_rgba(255,115,250,0.3)]"
                            style={{ width: `${boost.progress}%`, background: "linear-gradient(90deg, #ff73fa, #a855f7, #6366f1)" }}
                          />
                        </div>
                      </div>
                      <span className="text-[13px] font-black tabular-nums text-foreground">{Math.round(boost.progress)}%</span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest text-muted-foreground/30">
                      <span>{boost.prevMonth} {boost.prevMonth === 1 ? 'Mês' : 'Meses'}</span>
                      {boost.nextMonth > 0 ? (
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground/40 lowercase">{boost.daysToNext}d p/ evoluir</span>
                          {boost.nextImg && <img src={boost.nextImg} alt="Próximo Boost" className="h-4 w-4 opacity-30 grayscale" />}
                        </div>
                      ) : (
                        <span className="text-emerald-400/60">Nível Máximo Atingido</span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })()}
          </div>
        </div>

        {/* ═══ RIGHT COLUMN: Account Details ═══ */}
        <div className="lg:col-span-5 space-y-6">
          <div className="home-fade-in home-stagger-5 grid grid-cols-1 gap-4">
            <h3 className="text-[12px] font-black uppercase tracking-[0.2em] text-muted-foreground/30 ml-2">Dados da Conta</h3>
            
            <div className="rounded-2xl border border-border/30 bg-card/50 p-4 transition-all hover:bg-card/70 group">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 group-hover:scale-110 transition-transform">
                    <Mail size={16} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/40">Email</p>
                    <div className="flex items-center gap-2">
                      <p className="text-[14px] font-medium text-foreground">
                        {mostrarEmail ? user.email : obfuscarEmail(user.email || "")}
                      </p>
                      <button onClick={() => setMostrarEmail(!mostrarEmail)} className="text-muted-foreground/30 hover:text-foreground">
                        {mostrarEmail ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                    </div>
                  </div>
                </div>
                <CopyButton text={user.email || ""} />
              </div>
            </div>

            <div className="rounded-2xl border border-border/30 bg-card/50 p-4 transition-all hover:bg-card/70 group">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 group-hover:scale-110 transition-transform">
                    <SmartphoneIcon size={16} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/40">Telefone</p>
                    <div className="flex items-center gap-2">
                      <p className="text-[14px] font-medium text-foreground">
                        {user.phone ? (mostrarTelefone ? user.phone : obfuscarTelefone(user.phone)) : "Não vinculado"}
                      </p>
                      {user.phone && (
                        <button onClick={() => setMostrarTelefone(!mostrarTelefone)} className="text-muted-foreground/30 hover:text-foreground">
                          {mostrarTelefone ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                {user.phone && <CopyButton text={user.phone} />}
              </div>
            </div>

            <div className="rounded-2xl border border-border/30 bg-card/50 p-4 transition-all hover:bg-card/70 group">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-xl group-hover:scale-110 transition-transform",
                    user.mfa_enabled ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"
                  )}>
                    <ShieldCheck size={16} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/40">Segurança 2FA</p>
                    <p className={cn("text-[14px] font-bold", user.mfa_enabled ? "text-emerald-400" : "text-red-400")}>
                      {user.mfa_enabled ? "Ativada" : "Desativada"}
                    </p>
                  </div>
                </div>
                <div className="bg-secondary/30 px-2 py-1 rounded-lg border border-border/20 text-[10px] font-bold text-muted-foreground/60">
                  {user.mfa_enabled ? "SECURE" : "UNSAFE"}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border/30 bg-card/50 p-4 transition-all hover:bg-card/70 group">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400 group-hover:scale-110 transition-transform">
                    <History size={16} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/40">Criação da Conta</p>
                    <p className="text-[14px] font-medium text-foreground">
                      {createdAt ? formatDate(createdAt) : "—"}
                    </p>
                    <p className="text-[11px] text-muted-foreground/40 mt-0.5">Há {createdAt ? formatDuration(createdAt) : "—"}</p>
                  </div>
                </div>
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-secondary/30 text-muted-foreground/40">
                  <Calendar size={13} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══ FOOTER ═══ */}
      <div className="home-fade-in home-stagger-6 rounded-3xl border border-border/30 bg-card/50 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
            <TrendingUp size={20} />
          </div>
          <div>
            <p className="text-[13px] font-bold text-foreground">Sincronização de Dados</p>
            <p className="text-[11px] text-muted-foreground/40">Seus dados de perfil são atualizados em tempo real com o Discord.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/20 mr-2">Status da API</p>
          <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[11px] font-bold text-emerald-400/80">Online</span>
        </div>
      </div>
    </div>
  )
}

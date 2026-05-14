
import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Palette,
  Save,
  Loader2,
  Bell,
  BellOff,
  FolderOpen,
  HardDrive,
  Monitor,
  Wrench,
  X,
  Trash2,
  AlertTriangle,
  Sparkles,
  Grid3x3,
  Type,
  Square,
  ChevronRight,
  Zap,
  Settings2,
  Shield,
} from "lucide-react"
import { api } from "@/lib/api-client"
import { aplicarCorPainel, aplicarAparencia, aplicarTema, resetarTema } from "@/hooks/use-cor-painel"
import { TEMAS, getTema } from "@/lib/themes"
import { ThemePickerModal } from "@/components/theme-picker-modal"
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog"
import type { AppSettings } from "@/types/api"

const DELAY_OPTIONS = [
  { value: 300, label: "300ms", desc: "Rápido" },
  { value: 500, label: "500ms", desc: "Normal" },
  { value: 700, label: "700ms", desc: "Seguro" },
  { value: 1000, label: "1s", desc: "Lento" },
  { value: 1500, label: "1.5s", desc: "Muito lento" },
]

type Section = "aparencia" | "ferramentas" | "sistema" | "armazenamento" | "perigo"

const NAV_ITEMS: { id: Section; label: string; icon: React.ReactNode; color: string; dot?: string }[] = [
  { id: "aparencia",     label: "Aparência",     icon: <Palette size={15} />,      color: "text-purple-400",  dot: "bg-purple-400" },
  { id: "ferramentas",   label: "Ferramentas",   icon: <Wrench size={15} />,       color: "text-primary",     dot: "bg-primary" },
  { id: "sistema",       label: "Sistema",       icon: <Monitor size={15} />,      color: "text-blue-400",    dot: "bg-blue-400" },
  { id: "armazenamento", label: "Armazenamento", icon: <HardDrive size={15} />,    color: "text-orange-400",  dot: "bg-orange-400" },
  { id: "perigo",        label: "Zona de Perigo",icon: <Shield size={15} />,       color: "text-red-400",     dot: "bg-red-400" },
]

/* ─── Toggle reutilizável ─────────────────────────────────────────────────── */
function Toggle({ ativado, aoAlternar }: { ativado: boolean; aoAlternar: () => void }) {
  return (
    <button
      onClick={aoAlternar}
      className={`relative h-6 w-11 rounded-full transition-colors duration-300 ${
        ativado ? "bg-primary" : "bg-secondary"
      }`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-foreground shadow-sm transition-transform duration-300 ${
          ativado ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  )
}

/* ─── OptionGrid — botões de seleção ─────────────────────────────────────── */
function OptionGrid<T extends string>({
  options,
  value,
  onChange,
  cols = 3,
}: {
  options: { value: T; label: string; desc?: string }[]
  value: T
  onChange: (v: T) => void
  cols?: number
}) {
  return (
    <div className={`grid gap-2`} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {options.map((opt, i) => {
        const selected = value === opt.value
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            style={{ animationDelay: `${i * 0.04}s` }}
            className={`cfg-opt-btn relative flex flex-col items-center justify-center rounded-xl border px-3 py-3 text-center transition-all duration-200 active:scale-[0.97] ${
              selected
                ? "border-primary/50 bg-primary/10 text-primary shadow-[0_0_0_1px_hsl(var(--primary)/0.2)]"
                : "border-border/40 bg-secondary/20 text-muted-foreground hover:border-border/70 hover:bg-secondary/40 hover:text-foreground"
            }`}
          >
            {selected && (
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary" />
            )}
            <span className="text-xs font-semibold">{opt.label}</span>
            {opt.desc && <span className="text-[10px] opacity-60 mt-0.5">{opt.desc}</span>}
          </button>
        )
      })}
    </div>
  )
}

/* ─── SettingRow — linha com toggle ──────────────────────────────────────── */
function SettingRow({
  icon,
  title,
  desc,
  children,
  delay = 0,
}: {
  icon?: React.ReactNode
  title: string
  desc?: string
  children: React.ReactNode
  delay?: number
}) {
  return (
    <div
      className="cfg-row-in flex items-center justify-between gap-4 rounded-xl border border-border/30 bg-secondary/10 px-4 py-3.5 transition-all duration-200 hover:bg-secondary/20 hover:border-border/50"
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="flex items-center gap-3 min-w-0">
        {icon && (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary/60 text-muted-foreground">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">{title}</p>
          {desc && <p className="text-[11px] text-muted-foreground/70 mt-0.5">{desc}</p>}
        </div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

/* ─── SectionHeader ──────────────────────────────────────────────────────── */
function SectionHeader({
  icon,
  title,
  desc,
  iconBg,
}: {
  icon: React.ReactNode
  title: string
  desc: string
  iconBg: string
}) {
  return (
    <div className="cfg-fade-in flex items-center gap-3 mb-6">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconBg}`}>
        {icon}
      </div>
      <div>
        <h2 className="text-base font-bold text-foreground">{title}</h2>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
    </div>
  )
}

export default function PaginaConfiguracoes() {
  const [activeSection, setActiveSection] = useState<Section>("aparencia")
  const [settings, setSettings] = useState<Partial<AppSettings>>({
    corPainel: "#ffffff",
    tema: "custom",
    temaVariante: undefined,
    delay: 700,
    aguardarFetch: true,
    aparencia: {
      bloomIntensidade: "normal",
      estiloCards: "flat",
      tamanhoFonte: "normal",
      mostrarGrade: true,
    },
    general: {
      language: "pt-BR",
      notifications: true,
      minimizeToTray: true,
      logLevel: "info",
    },
    storage: {
      backupsDir: "",
      logsDir: "",
    },
  })
  const [salvando, setSalvando] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [customDelay, setCustomDelay] = useState(false)
  const savedSettings = useRef<string>("")

  const hasChanges = JSON.stringify(settings) !== savedSettings.current

  useEffect(() => {
    api.getSettings()
      .then((res) => {
        const data = res.data as Partial<AppSettings>
        setSettings(data)
        savedSettings.current = JSON.stringify(data)
        if (data.delay && !DELAY_OPTIONS.some((o) => o.value === data.delay)) {
          setCustomDelay(true)
        }
      })
      .catch(() => {})
      .finally(() => setCarregando(false))
  }, [])

  const handleSave = async () => {
    setSalvando(true)
    try {
      await api.updateSettings(settings)
      const temaId = settings.tema || 'custom'
      if (temaId === 'custom' || temaId === 'padrao') {
        resetarTema()
        if (temaId === 'custom' && settings.corPainel) aplicarCorPainel(settings.corPainel)
      } else {
        const tema = getTema(temaId)
        if (tema) aplicarTema(tema, settings.temaVariante)
      }
      if (settings.aparencia) aplicarAparencia(settings.aparencia)
      savedSettings.current = JSON.stringify(settings)
    } catch {} finally {
      setSalvando(false)
    }
  }

  const updateGeneral = (key: string, value: unknown) => {
    setSettings((s) => ({
      ...s,
      general: { ...s.general!, [key]: value } as AppSettings["general"],
    }))
  }

  const updateAparencia = (key: string, value: unknown) => {
    setSettings((s) => {
      const novaAparencia = { ...s.aparencia!, [key]: value } as AppSettings["aparencia"]
      aplicarAparencia(novaAparencia)
      return { ...s, aparencia: novaAparencia }
    })
  }

  const pickDirectory = async (key: "backupsDir" | "logsDir") => {
    const dir = await window.electronAPI?.dialog.openDirectory()
    if (dir) {
      setSettings((s) => ({
        ...s,
        storage: { ...s.storage!, [key]: dir } as AppSettings["storage"],
      }))
    }
  }

  const Toggle = ({ ativado, aoAlternar }: { ativado: boolean; aoAlternar: () => void }) => (
    <button
      onClick={aoAlternar}
      className={`relative h-6 w-11 rounded-full transition-colors duration-300 ${
        ativado ? "bg-primary" : "bg-secondary"
      }`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-foreground shadow-sm transition-transform duration-300 ${
          ativado ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  )

  if (carregando) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={28} className="animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="home-fade-in home-stagger-1">
        <h1 className="text-xl font-bold text-foreground">Configurações</h1>
        <p className="text-sm text-muted-foreground">Gerencie todas as configurações do GuihzzyClear</p>
      </div>

      <div className="home-fade-in home-stagger-2 grid gap-6 lg:grid-cols-[220px_1fr]">
        {/* ── Sidebar nav ── */}
        <nav className="space-y-1">
          {NAV_ITEMS.map((item, i) => {
            const active = activeSection === item.id
            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                style={{ animationDelay: `${0.05 + i * 0.04}s` }}
                className={`cfg-nav-item group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-200 ${
                  active
                    ? "bg-secondary/60 text-foreground"
                    : "text-muted-foreground hover:bg-secondary/30 hover:text-foreground"
                }`}
              >
                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${
                  active ? `bg-secondary/80 ${item.color}` : "bg-transparent text-muted-foreground group-hover:text-foreground"
                }`}>
                  {item.icon}
                </div>
                <span className="text-xs font-medium flex-1">{item.label}</span>
                {active && <ChevronRight size={12} className="text-muted-foreground/50" />}
              </button>
            )
          })}
        </nav>

        {/* ── Content panel ── */}
        <div key={activeSection} className="cfg-panel-in min-h-[400px]">

          {/* ══ APARÊNCIA ══ */}
          {activeSection === "aparencia" && (
            <div className="space-y-5">
              <SectionHeader
                icon={<Palette size={18} className="text-purple-400" />}
                iconBg="bg-purple-500/10"
                title="Aparência"
                desc="Personalize as cores e o visual do painel"
              />

              <div className="cfg-fade-in cfg-s1 rounded-xl border border-border/40 bg-card/40 p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-3">Tema</p>
                <ThemePickerModal
                  tema={settings.tema ?? "custom"}
                  corPainel={settings.corPainel ?? "#ffffff"}
                  temaVariante={settings.temaVariante}
                  onSelectTema={(temaId) => {
                    setSettings((s) => ({ ...s, tema: temaId, temaVariante: undefined }))
                    if (temaId === "custom" || temaId === "padrao") {
                      resetarTema()
                      if (temaId === "custom" && settings.corPainel) aplicarCorPainel(settings.corPainel)
                    } else {
                      const t = getTema(temaId)
                      if (t) aplicarTema(t, undefined)
                    }
                  }}
                  onSelectCor={(cor) => {
                    setSettings((s) => ({ ...s, corPainel: cor }))
                    resetarTema()
                    aplicarCorPainel(cor)
                  }}
                  onSelectVariante={(varianteId) => {
                    setSettings((s) => ({ ...s, temaVariante: varianteId }))
                    const t = getTema(settings.tema ?? 'custom')
                    if (t) aplicarTema(t, varianteId)
                  }}
                />
              </div>

              <div className="cfg-fade-in cfg-s2 rounded-xl border border-border/40 bg-card/40 p-5">
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles size={13} className="text-muted-foreground" />
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Intensidade do Bloom</p>
                </div>
                <p className="text-[11px] text-muted-foreground/60 mb-4">Controla o brilho das luzes de fundo</p>
                <OptionGrid
                  cols={4}
                  value={settings.aparencia?.bloomIntensidade ?? "normal"}
                  onChange={(v) => updateAparencia("bloomIntensidade", v)}
                  options={[
                    { value: "desligado", label: "Desligado", desc: "Sem efeito" },
                    { value: "sutil",     label: "Sutil",     desc: "Discreto" },
                    { value: "normal",    label: "Normal",    desc: "Padrão" },
                    { value: "intenso",   label: "Intenso",   desc: "Vibrante" },
                  ]}
                />
              </div>

              <div className="cfg-fade-in cfg-s3 rounded-xl border border-border/40 bg-card/40 p-5">
                <div className="flex items-center gap-2 mb-1">
                  <Square size={13} className="text-muted-foreground" />
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Estilo dos Cards</p>
                </div>
                <p className="text-[11px] text-muted-foreground/60 mb-4">Visual dos painéis e seções</p>
                <OptionGrid
                  cols={3}
                  value={settings.aparencia?.estiloCards ?? "flat"}
                  onChange={(v) => updateAparencia("estiloCards", v)}
                  options={[
                    { value: "flat",     label: "Flat",     desc: "Sólido" },
                    { value: "glass",    label: "Glass",    desc: "Transparente" },
                    { value: "bordered", label: "Bordered", desc: "Destaque" },
                  ]}
                />
              </div>

              <div className="cfg-fade-in cfg-s4 rounded-xl border border-border/40 bg-card/40 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Type size={13} className="text-muted-foreground" />
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Tamanho da Fonte</p>
                </div>
                <OptionGrid
                  cols={4}
                  value={settings.aparencia?.tamanhoFonte ?? "normal"}
                  onChange={(v) => updateAparencia("tamanhoFonte", v)}
                  options={[
                    { value: "muito-pequeno", label: "Muito Pequeno", desc: "12px" },
                    { value: "pequeno", label: "Pequeno", desc: "14px" },
                    { value: "normal",  label: "Normal",  desc: "16px" },
                    { value: "grande",  label: "Grande",  desc: "18px" },
                  ]}
                />
              </div>

              <div className="cfg-fade-in cfg-s5">
                <SettingRow
                  icon={<Grid3x3 size={15} />}
                  title="Grade de fundo"
                  desc="Exibe uma grade sutil no plano de fundo"
                >
                  <Toggle
                    ativado={settings.aparencia?.mostrarGrade ?? true}
                    aoAlternar={() => updateAparencia("mostrarGrade", !settings.aparencia?.mostrarGrade)}
                  />
                </SettingRow>
              </div>
            </div>
          )}

          {/* ══ FERRAMENTAS ══ */}
          {activeSection === "ferramentas" && (
            <div className="space-y-5">
              <SectionHeader
                icon={<Wrench size={18} className="text-primary" />}
                iconBg="bg-primary/10"
                title="Ferramentas"
                desc="Configurações de execução das ferramentas"
              />

              <div className="cfg-fade-in cfg-s1">
                <SettingRow
                  icon={<Zap size={15} />}
                  title="Aguardar Fetch"
                  desc="Aguarda a resposta da API antes de continuar"
                >
                  <Toggle
                    ativado={settings.aguardarFetch ?? true}
                    aoAlternar={() => setSettings((s) => ({ ...s, aguardarFetch: !s.aguardarFetch }))}
                  />
                </SettingRow>
              </div>

              <div className="cfg-fade-in cfg-s2 rounded-xl border border-border/40 bg-card/40 p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Delay padrão</p>
                <p className="text-[11px] text-muted-foreground/60 mb-4">Intervalo entre requisições para evitar rate-limit</p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {DELAY_OPTIONS.map((opt, i) => {
                    const selected = !customDelay && settings.delay === opt.value
                    return (
                      <button
                        key={opt.value}
                        onClick={() => { setSettings((s) => ({ ...s, delay: opt.value })); setCustomDelay(false) }}
                        style={{ animationDelay: `${i * 0.04}s` }}
                        className={`cfg-opt-btn relative flex flex-col items-center justify-center rounded-xl border px-3 py-3 text-center transition-all duration-200 active:scale-[0.97] ${
                          selected
                            ? "border-primary/50 bg-primary/10 text-primary shadow-[0_0_0_1px_hsl(var(--primary)/0.2)]"
                            : "border-border/40 bg-secondary/20 text-muted-foreground hover:border-border/70 hover:bg-secondary/40 hover:text-foreground"
                        }`}
                      >
                        {selected && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary" />}
                        <span className="text-xs font-semibold tabular-nums">{opt.label}</span>
                        <span className="text-[10px] opacity-60 mt-0.5">{opt.desc}</span>
                      </button>
                    )
                  })}
                  <button
                    onClick={() => setCustomDelay(true)}
                    className={`cfg-opt-btn relative flex flex-col items-center justify-center rounded-xl border px-3 py-3 text-center transition-all duration-200 active:scale-[0.97] ${
                      customDelay
                        ? "border-primary/50 bg-primary/10 text-primary shadow-[0_0_0_1px_hsl(var(--primary)/0.2)]"
                        : "border-border/40 bg-secondary/20 text-muted-foreground hover:border-border/70 hover:bg-secondary/40 hover:text-foreground"
                    }`}
                  >
                    {customDelay && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary" />}
                    <span className="text-xs font-semibold">Custom</span>
                    <span className="text-[10px] opacity-60 mt-0.5">Manual</span>
                  </button>
                </div>
                {customDelay && (
                  <div className="mt-4 flex items-center gap-3">
                    <Input
                      value={settings.delay ?? ""}
                      onChange={(e) => {
                        const raw = e.target.value
                        if (raw === "") setSettings((s) => ({ ...s, delay: undefined as unknown as number }))
                        else { const n = parseInt(raw); if (!isNaN(n)) setSettings((s) => ({ ...s, delay: n })) }
                      }}
                      className="w-28 border-border/40 bg-secondary/30 text-sm"
                      type="number" min={100} step={50} autoFocus
                    />
                    <span className="text-xs text-muted-foreground">milissegundos</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ══ SISTEMA ══ */}
          {activeSection === "sistema" && (
            <div className="space-y-5">
              <SectionHeader
                icon={<Monitor size={18} className="text-blue-400" />}
                iconBg="bg-blue-500/10"
                title="Sistema"
                desc="Comportamento geral da aplicação"
              />
              <div className="space-y-2">
                <div className="cfg-fade-in cfg-s1">
                  <SettingRow
                    icon={settings.general?.notifications ? <Bell size={15} className="text-primary" /> : <BellOff size={15} />}
                    title="Notificações"
                    desc="Alertas do Windows ao iniciar e concluir limpezas"
                  >
                    <Toggle
                      ativado={settings.general?.notifications ?? true}
                      aoAlternar={() => updateGeneral("notifications", !settings.general?.notifications)}
                    />
                  </SettingRow>
                </div>
                <div className="cfg-fade-in cfg-s2">
                  <SettingRow
                    title="Minimizar para bandeja"
                    desc="Ao fechar, minimiza para a bandeja do sistema"
                  >
                    <Toggle
                      ativado={settings.general?.minimizeToTray ?? true}
                      aoAlternar={() => updateGeneral("minimizeToTray", !settings.general?.minimizeToTray)}
                    />
                  </SettingRow>
                </div>
                <div className="cfg-fade-in cfg-s3">
                  <SettingRow title="Nível de log" desc="Define o nível de detalhe dos logs">
                    <select
                      value={settings.general?.logLevel ?? "info"}
                      onChange={(e) => updateGeneral("logLevel", e.target.value)}
                      className="rounded-lg border border-border/40 bg-secondary/40 px-3 py-1.5 text-xs text-foreground outline-none transition-colors hover:border-border/70"
                    >
                      <option value="debug">Debug</option>
                      <option value="info">Info</option>
                      <option value="warn">Warn</option>
                      <option value="error">Error</option>
                    </select>
                  </SettingRow>
                </div>
              </div>
            </div>
          )}

          {/* ══ ARMAZENAMENTO ══ */}
          {activeSection === "armazenamento" && (
            <div className="space-y-5">
              <SectionHeader
                icon={<HardDrive size={18} className="text-orange-400" />}
                iconBg="bg-orange-500/10"
                title="Armazenamento"
                desc="Diretórios para backup e logs"
              />
              {[
                { key: "backupsDir" as const, title: "Diretório de backups", desc: "Onde os backups de mensagens serão salvos" },
                { key: "logsDir"   as const, title: "Diretório de logs",    desc: "Onde os logs da aplicação serão salvos" },
              ].map((item, i) => (
                <div
                  key={item.key}
                  className="cfg-fade-in rounded-xl border border-border/40 bg-card/40 p-5"
                  style={{ animationDelay: `${i * 0.08}s` }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <FolderOpen size={13} className="text-muted-foreground" />
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{item.title}</p>
                  </div>
                  <p className="text-[11px] text-muted-foreground/60 mb-3">{item.desc}</p>
                  <div className="flex gap-2">
                    <Input
                      value={settings.storage?.[item.key] ?? ""}
                      readOnly
                      placeholder="Selecione um diretório..."
                      className="flex-1 border-border/40 bg-secondary/30 font-mono text-xs"
                    />
                    <Button
                      variant="outline"
                      onClick={() => pickDirectory(item.key)}
                      className="shrink-0 border-border/40 text-muted-foreground hover:text-foreground transition-all duration-200 hover:scale-[1.02]"
                    >
                      <FolderOpen size={13} className="mr-1.5" />
                      Selecionar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ══ ZONA DE PERIGO ══ */}
          {activeSection === "perigo" && (
            <div className="space-y-5">
              <SectionHeader
                icon={<Shield size={18} className="text-red-400" />}
                iconBg="bg-red-500/10"
                title="Zona de Perigo"
                desc="Ações irreversíveis que afetam todos os dados"
              />
              <div className="cfg-fade-in cfg-s1 rounded-xl border border-red-500/20 bg-red-500/5 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/15">
                      <Trash2 size={16} className="text-red-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">Apagar todos os dados</p>
                      <p className="text-[11px] text-muted-foreground/70 mt-0.5">Remove tokens, backups, logs, analytics e avatares. As configurações são mantidas.</p>
                    </div>
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" className="shrink-0 border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300 hover:border-red-500/50 transition-all duration-200">
                        <Trash2 size={13} className="mr-1.5" />
                        Apagar tudo
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="border-red-500/20 bg-card">
                      <AlertDialogHeader>
                        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10">
                          <AlertTriangle size={24} className="text-red-400" />
                        </div>
                        <AlertDialogTitle className="text-center">Apagar todos os dados?</AlertDialogTitle>
                        <AlertDialogDescription className="text-center">
                          Isso irá remover permanentemente todos os seus{" "}
                          <span className="font-medium text-foreground">tokens, backups, logs, analytics e avatares</span>.
                          As configurações serão mantidas. Esta ação não pode ser desfeita.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter className="mt-2 sm:justify-center">
                        <AlertDialogCancel className="border-border">Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={async () => {
                            try {
                              await api.clearAllData()
                              window.electronAPI?.notification.show({ title: "GuihzzyClear", body: "Todos os dados foram apagados. Reinicie o app." })
                              window.electronAPI?.app.quit()
                            } catch {}
                          }}
                          className="bg-red-500 text-white hover:bg-red-600"
                        >
                          <Trash2 size={13} className="mr-1.5" />
                          Sim, apagar tudo
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ── Floating save bar ── */}
      <div
        className={`fixed bottom-6 left-64 right-0 z-50 flex justify-center pointer-events-none transition-all duration-300 ease-out ${
          hasChanges ? "translate-y-0 opacity-100" : "translate-y-16 opacity-0"
        }`}
      >
        <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-border/60 bg-card/95 px-5 py-2.5 shadow-2xl shadow-black/40 backdrop-blur-xl">
          <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          <span className="text-sm font-medium text-foreground">Alterações pendentes</span>
          <button
            onClick={() => {
              const prev = JSON.parse(savedSettings.current) as Partial<AppSettings>
              setSettings(prev)
              const temaId = prev.tema || "custom"
              if (temaId === "custom" || temaId === "padrao") {
                resetarTema()
                if (temaId === "custom" && prev.corPainel) aplicarCorPainel(prev.corPainel)
              } else {
                const t = getTema(temaId)
                if (t) aplicarTema(t, prev.temaVariante)
              }
              if (prev.aparencia) aplicarAparencia(prev.aparencia)
            }}
            className="ml-1 flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X size={14} />
          </button>
          <Button
            onClick={handleSave}
            disabled={salvando}
            size="sm"
            className="rounded-full bg-primary px-5 text-primary-foreground hover:bg-primary/90 transition-all duration-200 hover:scale-[1.03]"
          >
            {salvando ? <Loader2 size={13} className="animate-spin mr-1.5" /> : <Save size={13} className="mr-1.5" />}
            Salvar
          </Button>
        </div>
      </div>
    </div>
  )
}

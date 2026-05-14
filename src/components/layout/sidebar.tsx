
import { useState, useRef, useEffect, useCallback } from "react"
import { Link } from "react-router-dom"
import { useLocation } from "react-router-dom"
import {
  LayoutDashboard,
  Trash2,
  UserMinus,
  LogOut as LogOutIcon,
  Phone,
  PhoneOff,
  MoveRight,
  Timer,
  MicOff,
  VolumeX,
  Users,
  Anchor,
  Shield,
  Volume2,
  Copy,
  Info,
  UserSearch,
  Image,
  Gamepad2,
  Skull,
  Settings,
  Sparkles,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  Plus,
  Terminal,
  Key,
  BarChart3,
  Archive,
  Package,
  User,
  MessageSquare,
  UserCog,
  Server,
  PhoneCall,
  Database,
  Wrench,
  ListTodo,
  Eye,
  Radio,
  Headphones,
  Lock,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip"
import { useTokens } from "@/hooks/use-tokens"
import { useSidebar } from "./sidebar-context"
import { AddAccountModal } from "./add-account-modal"

interface ItemMenu {
  titulo: string
  icone: React.ReactNode
  href: string
}

interface SecaoMenu {
  titulo: string
  icone: React.ReactNode
  itens: ItemMenu[]
  defaultOpen?: boolean
  alwaysOpen?: boolean
}

const secoesMenu: SecaoMenu[] = [
  {
    titulo: "Geral",
    icone: <LayoutDashboard size={16} />,
    defaultOpen: true,
    alwaysOpen: true,
    itens: [
      { titulo: "Visão Geral", icone: <LayoutDashboard size={16} />, href: "/" },
      { titulo: "Perfil", icone: <User size={16} />, href: "/perfil" },
      { titulo: "Analytics", icone: <BarChart3 size={16} />, href: "/analytics" },
    ],
  },
  {
    titulo: "Mensagens",
    icone: <MessageSquare size={16} />,
    itens: [
      { titulo: "Limpar DM", icone: <Trash2 size={16} />, href: "/limpar-dm" },
      { titulo: "Limpar DM dos Amigos", icone: <Trash2 size={16} />, href: "/limpar-dm-amigos" },
      { titulo: "Limpar DMs Abertas", icone: <Trash2 size={16} />, href: "/limpar-dms" },
      { titulo: "Limpar Package", icone: <Package size={16} />, href: "/limpar-package" },
      { titulo: "Fechar DMs", icone: <PhoneOff size={16} />, href: "/fechar-dms" },
    ],
  },
  {
    titulo: "Conta",
    icone: <UserCog size={16} />,
    itens: [
      { titulo: "Remover Amigos", icone: <UserMinus size={16} />, href: "/remover-amigos" },
      { titulo: "Sair de Servidores", icone: <LogOutIcon size={16} />, href: "/sair-servidores" },
    ],
  },
  {
    titulo: "Servidores",
    icone: <Server size={16} />,
    itens: [
      { titulo: "Clonar Servidor", icone: <Copy size={16} />, href: "/clonar-servidor" },
      { titulo: "Scraper Ícones", icone: <Image size={16} />, href: "/scraper-icones" },
    ],
  },
  {
    titulo: "Call",
    icone: <PhoneCall size={16} />,
    itens: [
      { titulo: "Desconectar Call", icone: <PhoneOff size={16} />, href: "/desconectar-call" },
      { titulo: "Mover Call", icone: <MoveRight size={16} />, href: "/mover-call" },
      { titulo: "Farm Call", icone: <Timer size={16} />, href: "/farm-call" },
      { titulo: "Mutar Call", icone: <MicOff size={16} />, href: "/mutar-call" },
      { titulo: "Ensurdecer Call", icone: <VolumeX size={16} />, href: "/ensurdecer-call" },
      { titulo: "Listar Call", icone: <Users size={16} />, href: "/listar-call" },
      { titulo: "Elevador", icone: <MoveRight size={16} />, href: "/elevador" },
      { titulo: "Coleira", icone: <Anchor size={16} />, href: "/coleira" },
      { titulo: "Proteger User", icone: <Shield size={16} />, href: "/proteger-user" },
      { titulo: "Privar Call", icone: <Lock size={16} />, href: "/privar-call" },
    ],
  },
  {
    titulo: "Dados",
    icone: <Database size={16} />,
    itens: [
      { titulo: "Backups", icone: <Archive size={16} />, href: "/backups" },
    ],
  },
  {
    titulo: "Monitoramento",
    icone: <Eye size={16} />,
    itens: [
      { titulo: "Dashboard", icone: <Radio size={16} />, href: "/monitoramento" },
      { titulo: "Configuração", icone: <Settings size={16} />, href: "/monitoramento/config" },
    ],
  },
  {
    titulo: "Sistema",
    icone: <Wrench size={16} />,
    alwaysOpen: true,
    itens: [
      { titulo: "Tasks", icone: <ListTodo size={16} />, href: "/tasks" },
      { titulo: "Prefix Commands", icone: <Terminal size={16} />, href: "/prefix-commands" },
      { titulo: "Rich Presence", icone: <Gamepad2 size={16} />, href: "/rpc" },
      { titulo: "Configurações", icone: <Settings size={16} />, href: "/configuracoes" },
    ],
  },
]

function AppVersion() {
  const [version, setVersion] = useState(import.meta.env.VITE_APP_VERSION || '...')
  useEffect(() => {
    window.electronAPI?.updater?.getVersion?.().then((v: string) => {
      if (v) setVersion(v)
    }).catch(() => {})
  }, [])
  return (
    <span className="text-[10px] font-medium leading-none text-primary/60">
      v{version}
    </span>
  )
}

export function Sidebar() {
  const caminhoAtual = useLocation().pathname
  const { collapsed, toggle: toggleCollapse } = useSidebar()
  const { tokens, activeTokenId, switchAccount, connecting, switchCooldownRemaining, removeToken, refetch } = useTokens()
  const [contasAbertas, setContasAbertas] = useState(false)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const contasRef = useRef<HTMLDivElement>(null)

  const [secoesAbertas, setSecoesAbertas] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {}
    for (const secao of secoesMenu) {
      if (secao.defaultOpen) {
        initial[secao.titulo] = true
      }
    }
    return initial
  })

  const secaoAtiva = secoesMenu.find((s) => s.itens.some((i) => i.href === caminhoAtual))
  if (secaoAtiva && !secoesAbertas[secaoAtiva.titulo]) {
    secoesAbertas[secaoAtiva.titulo] = true
  }

  const toggleSecao = (titulo: string) => {
    setSecoesAbertas((prev) => ({ ...prev, [titulo]: !prev[titulo] }))
  }

  const contaAtiva = tokens.find((t) => t.id === activeTokenId) || tokens[0]

  const outrasContas = tokens.filter((t) => t.id !== activeTokenId)

  const switchOnCooldown = switchCooldownRemaining > 0
  const cooldownSeconds = Math.ceil(switchCooldownRemaining / 1000)

  const [contextMenu, setContextMenu] = useState<{ tokenId: string; x: number; y: number } | null>(null)
  const contextMenuRef = useRef<HTMLDivElement>(null)

  const handleContextMenu = useCallback((e: React.MouseEvent, tokenId: string) => {
    e.preventDefault()
    e.stopPropagation()
    setContextMenu({ tokenId, x: e.clientX, y: e.clientY })
  }, [])

  const handleRemoverConta = useCallback(async () => {
    if (!contextMenu) return
    const id = contextMenu.tokenId
    setContextMenu(null)
    await removeToken(id)
    if (outrasContas.length <= 1) {
      setContasAbertas(false)
    }
  }, [contextMenu, removeToken, outrasContas.length])

  const handleRemoverContaById = useCallback(async (id: string) => {
    await removeToken(id)
    if (tokens.filter((t) => t.id !== id).length === 0) {
      setContasAbertas(false)
    }
  }, [removeToken, tokens])

  const handleDeslogarConta = useCallback(async (id: string) => {
    await removeToken(id)
    if (tokens.filter((t) => t.id !== id).length === 0) {
      setContasAbertas(false)
    }
  }, [removeToken, tokens])
  useEffect(() => {
    if (!contextMenu) return
    const handleClick = () => setContextMenu(null)
    window.addEventListener('click', handleClick)
    window.addEventListener('contextmenu', handleClick)
    return () => {
      window.removeEventListener('click', handleClick)
      window.removeEventListener('contextmenu', handleClick)
    }
  }, [contextMenu])

  const trocarConta = async (tokenId: string) => {
    const target = tokens.find((t) => t.id === tokenId)
    setContasAbertas(false)
    try {
      await switchAccount(tokenId)
      if (target) {
        window.electronAPI?.notification.show({
          title: "GuihzzyClear",
          body: `Logado como ${target.user?.global_name || target.user?.username || target.label}`,
          icon: target.avatarUrl || undefined,
        })
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : ''
      if (msg.startsWith('Aguarde')) {
        window.electronAPI?.notification.show({
          title: "GuihzzyClear",
          body: msg,
        })
      } else if (target) {
        window.electronAPI?.notification.show({
          title: "GuihzzyClear",
          body: `Falha ao conectar em ${target.user?.global_name || target.user?.username || target.label}`,
        })
      }
    }
  }

  return (
    <>
      <aside className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-border/50 bg-sidebar transition-[width] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]",
        collapsed ? "w-16" : "w-60"
      )}>
        {/* ── Header ── */}
        <div className="flex h-14 items-center gap-3 px-4">
          <button
            onClick={toggleCollapse}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/[0.08] hover:bg-primary/[0.15] transition-colors cursor-pointer"
          >
            <img
              src="/icon.png"
              alt="GuihzzyClear"
              className="h-5 w-5 rounded-md"
            />
          </button>
          <div className={cn(
            "flex items-baseline gap-2 transition-opacity duration-200",
            collapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100"
          )}>
            <span className="text-[13px] font-semibold leading-none tracking-tight text-foreground whitespace-nowrap">
              GuihzzyClear
            </span>
            <AppVersion />
          </div>
        </div>

        {/* ── Navigation ── */}
        <nav className="flex-1 overflow-y-auto px-2 pb-4 space-y-1 sidebar-nav-scroll">
          {secoesMenu.map((secao, secaoIdx) => {
            const aberta = secao.alwaysOpen || !!secoesAbertas[secao.titulo]
            return (
              <div key={secao.titulo}>
                {!collapsed && secaoIdx > 0 && (
                  <div className="my-2 mx-3 h-px bg-border/50" />
                )}
                {collapsed ? (
                  /* ── Collapsed: ícones com tooltip ── */
                  <div className="space-y-0.5 py-1">
                    {secao.itens.map((item) => {
                      const estaAtivo = caminhoAtual === item.href
                      return (
                        <Tooltip key={item.titulo}>
                          <TooltipTrigger asChild>
                            <Link
                              to={item.href}
                              className={cn(
                                "flex items-center justify-center rounded-md py-2 transition-all duration-150 relative",
                                estaAtivo
                                  ? "text-primary bg-primary/[0.06]"
                                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                              )}
                            >
                              {estaAtivo && (
                                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full bg-primary" />
                              )}
                              <span className={cn(estaAtivo ? "text-primary" : "text-muted-foreground/60")}>
                                {item.icone}
                              </span>
                            </Link>
                          </TooltipTrigger>
                          <TooltipContent side="right" className="text-xs">{item.titulo}</TooltipContent>
                        </Tooltip>
                      )
                    })}
                  </div>
                ) : (
                  /* ── Expanded: layout completo ── */
                  <>
                    <button
                      onClick={() => !secao.alwaysOpen && toggleSecao(secao.titulo)}
                      className={cn(
                        "flex w-full items-center gap-2 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/50 select-none",
                        !secao.alwaysOpen && "hover:text-muted-foreground/80 transition-colors cursor-pointer"
                      )}
                    >
                      <span>{secao.titulo}</span>
                      {!secao.alwaysOpen && (
                        <ChevronDown
                          size={12}
                          className={cn(
                            "ml-auto transition-transform duration-200",
                            !aberta && "-rotate-90"
                          )}
                        />
                      )}
                    </button>
                    <div
                      className={secao.alwaysOpen ? undefined : "overflow-hidden transition-all duration-200"}
                      style={secao.alwaysOpen ? undefined : {
                        maxHeight: aberta ? `${secao.itens.length * 36}px` : '0px',
                        opacity: aberta ? 1 : 0,
                      }}
                    >
                      <ul className="space-y-0.5 py-0.5">
                        {secao.itens.map((item) => {
                          const estaAtivo = caminhoAtual === item.href
                          return (
                            <li key={item.titulo}>
                              <Link
                                to={item.href}
                                className={cn(
                                  "group/item relative flex items-center gap-2.5 rounded-md px-3 py-1.5 text-[13px] transition-all duration-150",
                                  estaAtivo
                                    ? "text-primary bg-primary/[0.06]"
                                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                                )}
                              >
                                <span
                                  className={cn(
                                    "absolute left-0 top-1/2 -translate-y-1/2 w-[3px] rounded-r-full bg-primary transition-all duration-200",
                                    estaAtivo ? "h-4 opacity-100" : "h-0 opacity-0"
                                  )}
                                />
                                <span className={cn(
                                  "transition-colors duration-150",
                                  estaAtivo ? "text-primary" : "text-muted-foreground/60 group-hover/item:text-foreground/70"
                                )}>
                                  {item.icone}
                                </span>
                                <span className={cn(
                                  "flex-1 font-medium",
                                  estaAtivo ? "font-semibold" : "font-normal"
                                )}>
                                  {item.titulo}
                                </span>
                              </Link>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  </>
                )}
              </div>
            )
          })}
        </nav>

        {/* ── Account Footer ── */}
        <div className="border-t border-border/50 p-2">
          {contaAtiva ? (
            <div>
              {!collapsed && (
                <div
                  ref={contasRef}
                  style={{
                    height: contasAbertas ? 'auto' : 0,
                    opacity: contasAbertas ? 1 : 0,
                    transition: 'opacity 150ms ease-out',
                    overflow: 'hidden',
                  }}
                >
                  <div className="mb-2 rounded-lg bg-secondary/20 p-1.5">
                    <button
                      onClick={() => setAddModalOpen(true)}
                      className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
                    >
                      <div className="flex h-7 w-7 items-center justify-center rounded-md border border-dashed border-muted-foreground/20 shrink-0">
                        <Plus size={13} />
                      </div>
                      <span className="text-[12px]">Adicionar conta</span>
                    </button>

                    {outrasContas.length > 0 && (
                      <div className="space-y-px mt-0.5">
                        {outrasContas.map((token) => (
                          <div key={token.id} className="group/item relative flex items-center gap-1">
                            <button
                              onClick={() => trocarConta(token.id)}
                              onContextMenu={(e) => handleContextMenu(e, token.id)}
                              disabled={connecting || switchOnCooldown}
                              className="flex flex-1 items-center gap-2.5 rounded-md px-2 py-1.5 transition-all hover:bg-secondary/60 disabled:opacity-50"
                            >
                              <Avatar className="h-7 w-7 shrink-0">
                                <AvatarImage src={token.avatarUrl} alt={token.label} />
                                <AvatarFallback className="bg-primary/10 text-primary text-[10px]">
                                  {token.label.charAt(0).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex flex-col items-start flex-1 min-w-0">
                                <span className="text-[12px] truncate text-left text-foreground/70">
                                  {token.user?.global_name || token.user?.username || token.label}
                                </span>
                              </div>
                            </button>
                            <div className="flex items-center opacity-0 group-hover/item:opacity-100 transition-opacity shrink-0 pr-1">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    onClick={(e) => { e.stopPropagation(); handleDeslogarConta(token.id) }}
                                    className="flex h-5 w-5 items-center justify-center rounded text-muted-foreground hover:bg-red-500/10 hover:text-red-400 transition-colors"
                                  >
                                    <LogOutIcon size={11} />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent side="top" className="text-xs">Remover conta</TooltipContent>
                              </Tooltip>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => !collapsed && setContasAbertas(!contasAbertas)}
                    onContextMenu={(e) => handleContextMenu(e, contaAtiva.id)}
                    className={cn(
                      "group flex w-full items-center rounded-lg transition-colors hover:bg-secondary/40",
                      collapsed ? "justify-center px-0 py-2" : "gap-2.5 px-2 py-2"
                    )}
                  >
                    <div className="relative shrink-0">
                      <Avatar className={cn(collapsed ? "h-8 w-8" : "h-8 w-8 ring-1 ring-border/60")}>
                        <AvatarImage src={contaAtiva.avatarUrl} alt={contaAtiva.label} />
                        <AvatarFallback className="bg-primary/[0.08] text-primary text-xs">
                          {contaAtiva.label.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className={cn(
                        "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-sidebar",
                        contaAtiva.status === "valid" ? "bg-emerald-500" : contaAtiva.status === "checking" ? "bg-yellow-500" : "bg-red-500"
                      )} />
                    </div>
                    {!collapsed && (
                      <>
                        <div className="flex flex-1 flex-col items-start min-w-0">
                          <span className="text-[13px] font-medium text-foreground/90 truncate w-full text-left">
                            {contaAtiva.user?.global_name || contaAtiva.user?.username || contaAtiva.label}
                          </span>
                          <span className="text-[10px] text-muted-foreground/60">
                            {connecting ? "Conectando..." : switchOnCooldown ? `Aguarde ${cooldownSeconds}s` : contaAtiva.status === "valid" ? "Conectada" : contaAtiva.status === "checking" ? "Verificando..." : "Inválida"}
                          </span>
                        </div>
                        <ChevronUp size={14} className={cn(
                          "text-muted-foreground/40 shrink-0 transition-transform duration-200",
                          contasAbertas && "rotate-180"
                        )} />
                      </>
                    )}
                  </button>
                </TooltipTrigger>
                {collapsed && (
                  <TooltipContent side="right" className="text-xs">
                    {contaAtiva.user?.global_name || contaAtiva.user?.username || contaAtiva.label}
                  </TooltipContent>
                )}
              </Tooltip>
            </div>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => setAddModalOpen(true)}
                  className={cn(
                    "flex w-full items-center text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground",
                    collapsed ? "justify-center px-0 py-2" : "gap-2.5 px-2 py-2"
                  )}
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-dashed border-border/60">
                    <Plus size={13} />
                  </div>
                  {!collapsed && <span className="text-[12px]">Adicionar conta</span>}
                </button>
              </TooltipTrigger>
              {collapsed && (
                <TooltipContent side="right" className="text-xs">Adicionar conta</TooltipContent>
              )}
            </Tooltip>
          )}
        </div>
      </aside>

      {contextMenu && (
        <div
          ref={contextMenuRef}
          className="fixed z-[100] min-w-[160px] rounded-lg border border-border bg-popover p-1 shadow-lg animate-in fade-in-0 zoom-in-95"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          <button
            onClick={handleRemoverConta}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <LogOutIcon size={14} />
            Remover conta
          </button>
        </div>
      )}

      <AddAccountModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onAdded={() => refetch()}
      />
    </>
  )
}

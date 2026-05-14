export interface ThemeColors {
  background: string
  foreground: string
  card: string
  cardForeground: string
  popover: string
  popoverForeground: string
  primary: string
  primaryForeground: string
  secondary: string
  secondaryForeground: string
  muted: string
  mutedForeground: string
  accent: string
  accentForeground: string
  destructive: string
  destructiveForeground: string
  border: string
  input: string
  ring: string
  sidebar: string
  sidebarForeground: string
  sidebarPrimary: string
  sidebarPrimaryForeground: string
  sidebarAccent: string
  sidebarAccentForeground: string
  sidebarBorder: string
  sidebarRing: string
}

export interface ThemeVariant {
  id: string
  nome: string
  backgroundImage: string
  backgroundOpacity?: number
  backgroundSize?: string
  backgroundRepeat?: string
  backgroundMask?: string
}

export interface ThemeDefinition {
  id: string
  nome: string
  descricao: string
  previewColors: [string, string, string]
  cores: ThemeColors
  backgroundImage?: string
  backgroundOpacity?: number
  backgroundSize?: string
  backgroundRepeat?: string
  backgroundMask?: string
  scrollbarTrack?: string
  scrollbarThumb?: string
  scrollbarThumbHover?: string
  variantes?: ThemeVariant[]
}

const TEMA_PADRAO: ThemeDefinition = {
  id: 'padrao',
  nome: 'Padrão',
  descricao: 'Tema escuro clássico',
  previewColors: ['#000000', '#111111', '#ffffff'],
  cores: {
    background: '#000000',
    foreground: '#e5e5e5',
    card: '#0a0a0a',
    cardForeground: '#e5e5e5',
    popover: '#0a0a0a',
    popoverForeground: '#e5e5e5',
    primary: '#ffffff',
    primaryForeground: '#000000',
    secondary: '#111111',
    secondaryForeground: '#e5e5e5',
    muted: '#171717',
    mutedForeground: '#737373',
    accent: '#ffffff',
    accentForeground: '#000000',
    destructive: '#ff4444',
    destructiveForeground: '#ffffff',
    border: '#1a1a1a',
    input: '#1a1a1a',
    ring: '#ffffff',
    sidebar: '#050505',
    sidebarForeground: '#e5e5e5',
    sidebarPrimary: '#ffffff',
    sidebarPrimaryForeground: '#000000',
    sidebarAccent: '#111111',
    sidebarAccentForeground: '#e5e5e5',
    sidebarBorder: '#1a1a1a',
    sidebarRing: '#ffffff',
  },
}

const TEMA_HELLO_KITTY: ThemeDefinition = {
  id: 'hello-kitty',
  nome: 'Hello Kitty',
  descricao: 'Rosa fofo com decorações da Hello Kitty',
  previewColors: ['#1a0a10', '#ff6b9d', '#ffb3d1'],
  cores: {
    background: '#0d0608',
    foreground: '#f5e6ec',
    card: '#150a0f',
    cardForeground: '#f5e6ec',
    popover: '#150a0f',
    popoverForeground: '#f5e6ec',
    primary: '#ff6b9d',
    primaryForeground: '#1a0a10',
    secondary: '#1f0e15',
    secondaryForeground: '#f5e6ec',
    muted: '#1a0c12',
    mutedForeground: '#b87a94',
    accent: '#ff6b9d',
    accentForeground: '#1a0a10',
    destructive: '#ff4466',
    destructiveForeground: '#ffffff',
    border: '#2a1520',
    input: '#2a1520',
    ring: '#ff6b9d',
    sidebar: '#0a0507',
    sidebarForeground: '#f5e6ec',
    sidebarPrimary: '#ff6b9d',
    sidebarPrimaryForeground: '#1a0a10',
    sidebarAccent: '#1f0e15',
    sidebarAccentForeground: '#f5e6ec',
    sidebarBorder: '#2a1520',
    sidebarRing: '#ff6b9d',
  },
  backgroundImage: '/themes/hellokittybg.jpg',
  backgroundOpacity: 0.18,
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat',
  backgroundMask: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 90%)',
  scrollbarTrack: '#150a0f',
  scrollbarThumb: '#2a1520',
  scrollbarThumbHover: '#3d1f30',
  variantes: [
    {
      id: 'bg1',
      nome: 'Rosa Clássico',
      backgroundImage: '/themes/hellokittybg.jpg',
      backgroundOpacity: 0.18,
      backgroundSize: 'cover',
      backgroundRepeat: 'no-repeat',
      backgroundMask: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 90%)',
    },
    {
      id: 'bg2',
      nome: 'Kawaii Dream',
      backgroundImage: '/themes/hellokittybg2.png',
      backgroundOpacity: 0.15,
      backgroundSize: 'cover',
      backgroundRepeat: 'no-repeat',
      backgroundMask: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 90%)',
    },
    {
      id: 'bg4',
      nome: 'Kitty Pattern',
      backgroundImage: '/themes/hellokittybg4.png',
      backgroundOpacity: 0.12,
      backgroundSize: 'cover',
      backgroundRepeat: 'no-repeat',
      backgroundMask: 'radial-gradient(ellipse 85% 85% at 50% 50%, black 20%, transparent 100%)',
    },
  ],
}

const TEMA_CYBERPUNK: ThemeDefinition = {
  id: 'cyberpunk',
  nome: 'Cyberpunk',
  descricao: 'Neon com visual futurista',
  previewColors: ['#0a0a14', '#00ffcc', '#ff0066'],
  cores: {
    background: '#05050d',
    foreground: '#e0f0ef',
    card: '#0a0a16',
    cardForeground: '#e0f0ef',
    popover: '#0a0a16',
    popoverForeground: '#e0f0ef',
    primary: '#00ffcc',
    primaryForeground: '#050d0b',
    secondary: '#0f0f1e',
    secondaryForeground: '#e0f0ef',
    muted: '#12122a',
    mutedForeground: '#6b8a85',
    accent: '#00ffcc',
    accentForeground: '#050d0b',
    destructive: '#ff0066',
    destructiveForeground: '#ffffff',
    border: '#1a1a35',
    input: '#1a1a35',
    ring: '#00ffcc',
    sidebar: '#040410',
    sidebarForeground: '#e0f0ef',
    sidebarPrimary: '#00ffcc',
    sidebarPrimaryForeground: '#050d0b',
    sidebarAccent: '#0f0f1e',
    sidebarAccentForeground: '#e0f0ef',
    sidebarBorder: '#1a1a35',
    sidebarRing: '#00ffcc',
  },
  scrollbarTrack: '#0a0a16',
  scrollbarThumb: '#1a1a35',
  scrollbarThumbHover: '#2a2a4a',
}

const TEMA_DRACULA: ThemeDefinition = {
  id: 'dracula',
  nome: 'Dracula',
  descricao: 'Tema escuro roxo clássico',
  previewColors: ['#282a36', '#bd93f9', '#ff79c6'],
  cores: {
    background: '#1a1b26',
    foreground: '#f8f8f2',
    card: '#21222e',
    cardForeground: '#f8f8f2',
    popover: '#21222e',
    popoverForeground: '#f8f8f2',
    primary: '#bd93f9',
    primaryForeground: '#1a1b26',
    secondary: '#282a36',
    secondaryForeground: '#f8f8f2',
    muted: '#2a2c3a',
    mutedForeground: '#6272a4',
    accent: '#bd93f9',
    accentForeground: '#1a1b26',
    destructive: '#ff5555',
    destructiveForeground: '#f8f8f2',
    border: '#343746',
    input: '#343746',
    ring: '#bd93f9',
    sidebar: '#171822',
    sidebarForeground: '#f8f8f2',
    sidebarPrimary: '#bd93f9',
    sidebarPrimaryForeground: '#1a1b26',
    sidebarAccent: '#282a36',
    sidebarAccentForeground: '#f8f8f2',
    sidebarBorder: '#343746',
    sidebarRing: '#bd93f9',
  },
  scrollbarTrack: '#21222e',
  scrollbarThumb: '#343746',
  scrollbarThumbHover: '#44475a',
}

const TEMA_KUROMI: ThemeDefinition = {
  id: 'kuromi',
  nome: 'Kuromi',
  descricao: 'Roxo escuro com estilo punk fofo',
  previewColors: ['#110b18', '#9b59b6', '#c084fc'],
  cores: {
    background: '#0a0710',
    foreground: '#ede6f5',
    card: '#110b18',
    cardForeground: '#ede6f5',
    popover: '#110b18',
    popoverForeground: '#ede6f5',
    primary: '#b476d4',
    primaryForeground: '#0e0816',
    secondary: '#170e22',
    secondaryForeground: '#ede6f5',
    muted: '#1a1025',
    mutedForeground: '#9680aa',
    accent: '#b476d4',
    accentForeground: '#0e0816',
    destructive: '#ff4477',
    destructiveForeground: '#ffffff',
    border: '#261838',
    input: '#261838',
    ring: '#b476d4',
    sidebar: '#080510',
    sidebarForeground: '#ede6f5',
    sidebarPrimary: '#b476d4',
    sidebarPrimaryForeground: '#0e0816',
    sidebarAccent: '#170e22',
    sidebarAccentForeground: '#ede6f5',
    sidebarBorder: '#261838',
    sidebarRing: '#b476d4',
  },
  backgroundImage: '/themes/kuromi.jpg',
  backgroundOpacity: 0.15,
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat',
  backgroundMask: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 90%)',
  scrollbarTrack: '#110b18',
  scrollbarThumb: '#261838',
  scrollbarThumbHover: '#3a2550',
  variantes: [
    {
      id: 'v1',
      nome: 'Punk Clássico',
      backgroundImage: '/themes/kuromi.jpg',
      backgroundOpacity: 0.15,
      backgroundSize: 'cover',
      backgroundRepeat: 'no-repeat',
      backgroundMask: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 90%)',
    },
    {
      id: 'v2',
      nome: 'Midnight Style',
      backgroundImage: '/themes/kuromi2.png',
      backgroundOpacity: 0.12,
      backgroundSize: 'cover',
      backgroundRepeat: 'no-repeat',
      backgroundMask: 'radial-gradient(ellipse 85% 85% at 50% 50%, black 20%, transparent 100%)',
    },
    {
      id: 'v3',
      nome: 'Dark Pastel',
      backgroundImage: '/themes/kuromi3.png',
      backgroundOpacity: 0.14,
      backgroundSize: 'cover',
      backgroundRepeat: 'no-repeat',
      backgroundMask: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 90%)',
    },
  ],
}

const TEMA_MANGA: ThemeDefinition = {
  id: 'manga',
  nome: 'Manga',
  descricao: 'Papel branco com tinta preta, painéis recortados e impacto',
  previewColors: ['#f5f1e8', '#000000', '#c91919'],
  cores: {
    background: '#f5f1e8',
    foreground: '#0a0a0a',
    card: '#ffffff',
    cardForeground: '#0a0a0a',
    popover: '#ffffff',
    popoverForeground: '#0a0a0a',
    primary: '#000000',
    primaryForeground: '#ffffff',
    secondary: '#ece5d3',
    secondaryForeground: '#0a0a0a',
    muted: '#eae3d0',
    mutedForeground: '#4a4a4a',
    accent: '#000000',
    accentForeground: '#ffffff',
    destructive: '#c91919',
    destructiveForeground: '#ffffff',
    border: '#0a0a0a',
    input: '#0a0a0a',
    ring: '#000000',
    sidebar: '#ebe3cf',
    sidebarForeground: '#0a0a0a',
    sidebarPrimary: '#000000',
    sidebarPrimaryForeground: '#ffffff',
    sidebarAccent: '#ded4bb',
    sidebarAccentForeground: '#0a0a0a',
    sidebarBorder: '#0a0a0a',
    sidebarRing: '#000000',
  },
  backgroundImage: '/themes/manga-pattern.svg',
  backgroundOpacity: 0.08,
  backgroundSize: '300px',
  backgroundRepeat: 'repeat',
  backgroundMask: 'radial-gradient(ellipse 95% 95% at 50% 50%, black 30%, transparent 100%)',
  scrollbarTrack: '#ece5d3',
  scrollbarThumb: '#0a0a0a',
  scrollbarThumbHover: '#333333',
}

const TEMA_PANDA: ThemeDefinition = {
  id: 'panda',
  nome: 'Panda',
  descricao: 'Monocromático suave e elegante',
  previewColors: ['#080808', '#ffffff', '#222222'],
  cores: {
    background: '#050505',
    foreground: '#f0f0f0',
    card: '#0c0c0c',
    cardForeground: '#f0f0f0',
    popover: '#0c0c0c',
    popoverForeground: '#f0f0f0',
    primary: '#ffffff',
    primaryForeground: '#000000',
    secondary: '#151515',
    secondaryForeground: '#f0f0f0',
    muted: '#121212',
    mutedForeground: '#666666',
    accent: '#ffffff',
    accentForeground: '#000000',
    destructive: '#ff4444',
    destructiveForeground: '#ffffff',
    border: '#1a1a1a',
    input: '#1a1a1a',
    ring: '#ffffff',
    sidebar: '#030303',
    sidebarForeground: '#f0f0f0',
    sidebarPrimary: '#ffffff',
    sidebarPrimaryForeground: '#000000',
    sidebarAccent: '#151515',
    sidebarAccentForeground: '#f0f0f0',
    sidebarBorder: '#1a1a1a',
    sidebarRing: '#ffffff',
  },
  backgroundImage: '/themes/panda.jpg',
  backgroundOpacity: 0.12,
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat',
  backgroundMask: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 90%)',
  scrollbarTrack: '#0c0c0c',
  scrollbarThumb: '#1a1a1a',
  scrollbarThumbHover: '#2a2a2a',
}

const TEMA_GATOS: ThemeDefinition = {
  id: 'gatos',
  nome: 'Gatos',
  descricao: 'Tons quentes e aconchegantes',
  previewColors: ['#1a0f0a', '#ff9f43', '#fdfaf5'],
  cores: {
    background: '#0d0806',
    foreground: '#fdfaf5',
    card: '#150e0b',
    cardForeground: '#fdfaf5',
    popover: '#150e0b',
    popoverForeground: '#fdfaf5',
    primary: '#ff9f43',
    primaryForeground: '#1a0f0a',
    secondary: '#1e140f',
    secondaryForeground: '#fdfaf5',
    muted: '#1a110c',
    mutedForeground: '#a68a7b',
    accent: '#ff9f43',
    accentForeground: '#1a0f0a',
    destructive: '#ff6b6b',
    destructiveForeground: '#ffffff',
    border: '#2a1b15',
    input: '#2a1b15',
    ring: '#ff9f43',
    sidebar: '#080504',
    sidebarForeground: '#fdfaf5',
    sidebarPrimary: '#ff9f43',
    sidebarPrimaryForeground: '#1a0f0a',
    sidebarAccent: '#1e140f',
    sidebarAccentForeground: '#fdfaf5',
    sidebarBorder: '#2a1b15',
    sidebarRing: '#ff9f43',
  },
  backgroundImage: '/themes/cat.jpg',
  backgroundOpacity: 0.15,
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat',
  backgroundMask: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 90%)',
  scrollbarTrack: '#150e0b',
  scrollbarThumb: '#2a1b15',
  scrollbarThumbHover: '#3d281f',
}

export const TEMAS: ThemeDefinition[] = [
  TEMA_PADRAO,
  TEMA_HELLO_KITTY,
  TEMA_KUROMI,
  TEMA_PANDA,
  TEMA_GATOS,
  TEMA_MANGA,
  TEMA_CYBERPUNK,
  TEMA_DRACULA,
]

export function getTema(id: string): ThemeDefinition | undefined {
  return TEMAS.find((t) => t.id === id)
}

export function getVariante(temaId: string, varianteId?: string): ThemeVariant | undefined {
  if (!varianteId) return undefined
  const tema = getTema(temaId)
  if (!tema?.variantes) return undefined
  return tema.variantes.find((v) => v.id === varianteId)
}

export function resolveBackground(tema: ThemeDefinition, varianteId?: string): {
  backgroundImage: string | undefined
  backgroundOpacity: number | undefined
  backgroundSize: string | undefined
  backgroundRepeat: string | undefined
  backgroundMask: string | undefined
} {
  if (varianteId && tema.variantes) {
    const v = tema.variantes.find((v) => v.id === varianteId)
    if (v) {
      return {
        backgroundImage: v.backgroundImage,
        backgroundOpacity: v.backgroundOpacity,
        backgroundSize: v.backgroundSize,
        backgroundRepeat: v.backgroundRepeat,
        backgroundMask: v.backgroundMask,
      }
    }
  }
  return {
    backgroundImage: tema.backgroundImage,
    backgroundOpacity: tema.backgroundOpacity,
    backgroundSize: tema.backgroundSize,
    backgroundRepeat: tema.backgroundRepeat,
    backgroundMask: tema.backgroundMask,
  }
}
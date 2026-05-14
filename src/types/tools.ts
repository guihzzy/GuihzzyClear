export type ToolStatus = 'idle' | 'running' | 'paused' | 'completed' | 'error' | 'cancelled'

export interface ToolTask {
  id: string
  tool: ToolType
  status: ToolStatus
  progress: number
  total: number
  phase?: 'fetching' | 'deleting' | 'completed' | 'backup'
  startedAt: string
  completedAt?: string
  error?: string
  config: Record<string, unknown>
  results: ToolResult[]
}

export interface ToolResult {
  timestamp: string
  success: boolean
  message: string
  data?: Record<string, unknown>
}

export type ToolType =
  | 'limpar-dm'
  | 'backup'
  | 'limpar-package'
  | 'limpar-dms-abertas'
  | 'remover-amigos'
  | 'remover-servidores'
  | 'clonar-servidor'
  | 'scraper-icons'
  | 'scraper-icones'
  | 'fechar-dms'
  | 'limpar-dm-amigos'
  | 'call-utils'
  | 'prefix-commands'

export type ToolCategory = 'mensagens' | 'servidores' | 'social' | 'utilidades'

export interface ToolDefinition {
  id: ToolType
  name: string
  description: string
  icon: string
  category: ToolCategory
  dangerous: boolean
}

export interface LimparDmConfig {
  tokenId: string
  targetId: string
  delay: number
  aguardarFetch: boolean
  fazerBackup: boolean
  salvarMidiaLocal: boolean
  removerAmizade: boolean
  fecharDm: boolean
}

export interface LimparPackageConfig {
  tokenId: string
  zipPath: string
  whitelist: string[]
  delay: number
  fazerBackup: boolean
  salvarMidiaLocal: boolean
  continuar: boolean
}

export interface LimparDmsAbertasConfig {
  tokenId: string
  delay: number
  fazerBackup: boolean
  salvarMidiaLocal: boolean
  fecharApos: boolean
}

export interface RemoverAmigosConfig {
  tokenId: string
  delay: number
}

export interface LimparDmAmigosConfig {
  tokenId: string
  delay: number
  fazerBackup: boolean
  salvarMidiaLocal: boolean
  fecharApos: boolean
}

export interface RemoverServidoresConfig {
  tokenId: string
  delay: number
}

export interface ClonarServidorConfig {
  tokenId: string
  sourceGuildId: string
  targetGuildId: string
}

export interface ScraperIconsConfig {
  tokenId: string
  webhookUrl: string
  fileType: 'png' | 'all'
  searchMethod: 'channel' | 'category'
  targetId: string
  batchSize: number
}

export interface FecharDmsConfig {
  tokenId: string
}

export interface CallUtilsConfig {
  tokenId: string
  action: 'disconnect-all' | 'move-members' | 'farm-hours' | 'mute-all' | 'unmute-all' | 'deafen-all' | 'undeafen-all' | 'list-members' | 'elevator' | 'leash' | 'protect' | 'private-call'
  channelId?: string
  sourceChannelId?: string
  targetChannelId?: string
  guildId?: string
  userIds?: string[]
  categoryId?: string
  selfMute?: boolean
  selfDeaf?: boolean
}

export interface PrefixCommandsConfig {
  tokenId: string
  action: 'enable' | 'disable' | 'set-prefix' | 'status'
  prefix?: string
}

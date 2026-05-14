import { discord } from '../../services/discord.service'
import { taskManager } from '../../services/task-manager.service'
import { sleep, chunkArray } from '../../utils/helpers'
import { logger } from '../../core/logger'
import { stats } from '../../services/stats.service'
import type { ScraperIconsConfig } from '../../../src/types/tools'

/**
 * Verifica se a URL da imagem corresponde ao tipo solicitado
 */
function isValidFileType(url: string, fileType: 'png' | 'all'): boolean {
  const urlLower = url.toLowerCase()
  const isImage = urlLower.includes('.png') || urlLower.includes('.jpg') || urlLower.includes('.jpeg') || urlLower.includes('.webp')
  const isGif = urlLower.includes('.gif')

  if (fileType === 'png') return isImage
  return isImage || isGif
}

/**
 * Envia um conjunto de imagens para um Webhook via FormData
 */
async function enviarViaWebhook(webhookUrl: string, items: { url: string; name: string }[]): Promise<void> {
  const formData = new FormData()
  
  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    try {
      const response = await fetch(item.url)
      if (!response.ok) continue
      
      const arrayBuffer = await response.arrayBuffer()
      const blob = new Blob([arrayBuffer])
      const extension = item.url.split('.').pop()?.split('?')[0] || 'png'
      formData.append(`file${i}`, blob, `${item.name}_${i}.${extension}`)
    } catch (err) {
      logger.error('ScraperIcons', `Erro ao baixar imagem ${item.url}: ${err}`)
    }
  }

  const webhookResponse = await fetch(webhookUrl, {
    method: 'POST',
    body: formData,
  })

  if (!webhookResponse.ok) {
    throw new Error(`HTTP ${webhookResponse.status}: ${webhookResponse.statusText}`)
  }
}

/**
 * Ponto de entrada da ferramenta Scraper de Ícones
 */
export async function scraperIcons(cfg: ScraperIconsConfig) {
  const client = discord.getActiveClient()

  const task = taskManager.createTask('scraper-icones', {
    ...(cfg as unknown as Record<string, unknown>),
  })
  
  const controller = taskManager.startTask(task.id)
  if (!controller) throw new Error('Falha ao iniciar task')

  executarScraper(task.id, cfg, client).catch((err) => {
    logger.error('ScraperIcons', `Erro fatal na task ${task.id}: ${err}`)
  })

  return { taskId: task.id }
}

/**
 * Lógica principal de execução do Scraper
 */
async function executarScraper(taskId: string, cfg: ScraperIconsConfig, client: any) {
  const startTime = Date.now()
  try {
    taskManager.updateProgress(taskId, 0, 0, 'Iniciando coleta...', 'fetching')

    const canaisParaScrapar: any[] = []

    if (cfg.searchMethod === 'channel') {
      logger.info('ScraperIcons', `Buscando canal individual: ${cfg.targetId}`)
      const canal = await client.channels.fetch(cfg.targetId).catch((err: any) => {
        logger.error('ScraperIcons', `Erro ao buscar canal: ${err.message}`)
        return null
      })
      if (canal) {
        logger.info('ScraperIcons', `Canal encontrado: ${canal.name}`)
        canaisParaScrapar.push(canal)
      }
    } else {
      logger.info('ScraperIcons', `Buscando categoria: ${cfg.targetId}`)
      const categoria = await client.channels.fetch(cfg.targetId).catch((err: any) => {
        logger.error('ScraperIcons', `Erro ao buscar categoria: ${err.message}`)
        return null
      })
      
      const isCategory = categoria && (categoria.type === 4 || categoria.type === 'GUILD_CATEGORY')
      if (isCategory) {
        logger.info('ScraperIcons', `Categoria encontrada: ${categoria.name}. Buscando canais...`)
        const guild = categoria.guild
        const allChannels = await guild.channels.fetch()
        const canaisFilhos = allChannels.filter((c: any) => {
          if (!c) return false
          const isChild = c.parentId === cfg.targetId
          const isText = c.type === 0 || c.type === 'GUILD_TEXT' || c.type === 5 || c.type === 'GUILD_NEWS'
          return isChild && isText
        })
        logger.info('ScraperIcons', `${canaisFilhos.size} canais de texto encontrados na categoria.`)
        canaisParaScrapar.push(...canaisFilhos.values())
      } else {
        logger.warn('ScraperIcons', `ID fornecido (${cfg.targetId}) não é uma categoria válida ou não foi encontrada.`)
      }
    }

    if (canaisParaScrapar.length === 0) {
      logger.warn('ScraperIcons', 'Nenhum canal para scrapar.')
      taskManager.updateProgress(taskId, 0, 0, 'Nenhum canal encontrado para os critérios.', 'completed')
      taskManager.completeTask(taskId)
      return
    }

    const todasUrls: { url: string; name: string }[] = []
    let totalCanais = canaisParaScrapar.length
    let canaisProcessados = 0

    for (let canal of canaisParaScrapar) {
      if (taskManager.isAborted(taskId)) return

      // Garantir que temos o objeto de canal completo com o messages manager
      if (!canal.messages) {
        logger.info('ScraperIcons', `Canal ${canal.name} sem manager de mensagens. Recarregando...`)
        canal = await client.channels.fetch(canal.id).catch(() => canal)
      }

      if (!canal.messages) {
        logger.warn('ScraperIcons', `Canal ${canal.name} (${canal.id}) não suporta mensagens. Pulando...`)
        continue
      }

      canaisProcessados++
      logger.info('ScraperIcons', `Iniciando coleta no canal [${canaisProcessados}/${totalCanais}] ${canal.name}`)
      taskManager.updateProgress(
        taskId, 
        todasUrls.length, 
        0, 
        `Coletando de [${canaisProcessados}/${totalCanais}] ${canal.name}...`, 
        'fetching'
      )

      let ultimoId: string | undefined
      let canalUrlsCount = 0

      while (true) {
        if (taskManager.isAborted(taskId)) return

        try {
          const fetched: any = await canal.messages.fetch({
            limit: 100,
            ...(ultimoId && { before: ultimoId }),
          })

          if (fetched.size === 0) break

          for (const msg of fetched.values()) {
            if ((msg as any).attachments.size > 0) {
              for (const attachment of (msg as any).attachments.values()) {
                if (isValidFileType(attachment.url, cfg.fileType)) {
                  todasUrls.push({ 
                    url: attachment.url, 
                    name: `${canal.name}_${msg.author.username}`.replace(/[^a-z0-9]/gi, '_') 
                  })
                  canalUrlsCount++
                }
              }
            }
          }

          ultimoId = fetched.lastKey()
          await sleep(200)
        } catch (err) {
          logger.error('ScraperIcons', `Erro ao buscar mensagens no canal ${canal.id}: ${err}`)
          break
        }
      }
      logger.info('ScraperIcons', `Coleta finalizada no canal ${canal.name}. ${canalUrlsCount} imagens encontradas.`)
    }

    if (todasUrls.length === 0) {
      logger.warn('ScraperIcons', 'Nenhuma imagem encontrada em nenhum dos canais.')
      taskManager.updateProgress(taskId, 0, 0, 'Nenhuma imagem encontrada nos canais.', 'completed')
      taskManager.completeTask(taskId)
      return
    }

    logger.info('ScraperIcons', `Total de ${todasUrls.length} imagens coletadas. Iniciando envio para webhook...`)

    // Envio para o Webhook
    const chunks = chunkArray(todasUrls, cfg.batchSize)
    let enviadas = 0
    let erros = 0

    taskManager.updateProgress(taskId, 0, todasUrls.length, `Enviando para o Webhook...`, 'deleting')

    for (const chunk of chunks) {
      if (taskManager.isAborted(taskId)) {
        taskManager.failTask(taskId, `Cancelado (${enviadas}/${todasUrls.length} enviadas)`)
        return
      }

      try {
        await enviarViaWebhook(cfg.webhookUrl, chunk)
        enviadas += chunk.length
        await sleep(1000)
      } catch (err) {
        erros += chunk.length
        logger.error('ScraperIcons', `Erro ao enviar para webhook: ${err}`)
      }

      taskManager.updateProgress(
        taskId, 
        enviadas, 
        todasUrls.length, 
        `${enviadas}/${todasUrls.length} mídias enviadas${erros > 0 ? ` (${erros} erros)` : ''}`,
        'deleting'
      )
    }

    const duration = Math.floor((Date.now() - startTime) / 1000)
    stats.recordAction('scraper-icones', duration, {
      total: todasUrls.length,
      success: enviadas,
      errors: erros
    })

    taskManager.completeTask(taskId)
    logger.success('ScraperIcons', `Scraper finalizado: ${enviadas} mídias processadas em ${duration}s.`)
  } catch (err) {
    taskManager.failTask(taskId, String(err))
    logger.error('ScraperIcons', `Erro na execução: ${err}`)
  }
}

import { Router } from 'express'
import { z } from 'zod'
import { validate } from '../../middleware'
import { asyncHandler, requireConnected } from '../_shared'
import { callUtils, getActiveCallTasks, stopCallTask, toggleMuteCallTask, toggleDeafCallTask, addAuthorizedUserToTask, removeAuthorizedUserFromTask } from './call-utils.service'

const router = Router()

const callUtilsSchema = z.object({
  tokenId: z.string(),
  action: z.enum([
    'disconnect-all',
    'move-members',
    'farm-hours',
    'mute-all',
    'unmute-all',
    'deafen-all',
    'undeafen-all',
    'list-members',
    'elevator',
    'leash',
    'protect',
    'private-call',
  ]),
  channelId: z.string().optional(),
  sourceChannelId: z.string().optional(),
  targetChannelId: z.string().optional(),
  guildId: z.string().optional(),
  userIds: z.array(z.string()).optional(),
  categoryId: z.string().optional(),
  selfMute: z.boolean().optional(),
  selfDeaf: z.boolean().optional(),
})

router.post('/call-utils', validate(callUtilsSchema), asyncHandler(async (req, res) => {
  await requireConnected(req.body.tokenId)
  const result = await callUtils(req.body)
  res.status(201).json({ success: true, data: result, timestamp: new Date().toISOString() })
}))

router.get('/call-utils/active', asyncHandler(async (_req, res) => {
  res.json({ success: true, data: getActiveCallTasks() })
}))

router.delete('/call-utils/:taskId', asyncHandler(async (req, res) => {
  const stopped = await stopCallTask(req.params.taskId)
  res.json({ success: true, stopped })
}))

router.patch('/call-utils/:taskId/mute', asyncHandler(async (req, res) => {
  const { mute } = req.body as { mute: boolean }
  const toggled = await toggleMuteCallTask(req.params.taskId, !!mute)
  if (!toggled) {
    res.status(404).json({ success: false, error: 'Task não encontrada' })
    return
  }
  res.json({ success: true, mute: !!mute })
}))

router.patch('/call-utils/:taskId/deaf', asyncHandler(async (req, res) => {
  const { deaf } = req.body as { deaf: boolean }
  const toggled = await toggleDeafCallTask(req.params.taskId, !!deaf)
  if (!toggled) {
    res.status(404).json({ success: false, error: 'Task não encontrada' })
    return
  }
  res.json({ success: true, deaf: !!deaf })
}))

router.post('/call-utils/:taskId/authorize', asyncHandler(async (req, res) => {
  const { userId } = req.body as { userId: string }
  if (!userId) {
    res.status(400).json({ success: false, error: 'userId é obrigatório' })
    return
  }
  const ok = addAuthorizedUserToTask(req.params.taskId, userId)
  if (!ok) {
    res.status(404).json({ success: false, error: 'Task não encontrada' })
    return
  }
  res.json({ success: true, userId })
}))

router.post('/call-utils/:taskId/unauthorize', asyncHandler(async (req, res) => {
  const { userId } = req.body as { userId: string }
  if (!userId) {
    res.status(400).json({ success: false, error: 'userId é obrigatório' })
    return
  }
  const ok = removeAuthorizedUserFromTask(req.params.taskId, userId)
  if (!ok) {
    res.status(404).json({ success: false, error: 'Task não encontrada' })
    return
  }
  res.json({ success: true, userId })
}))

router.get('/call-utils/channel/:channelId/members', asyncHandler(async (req, res) => {
  const client = (await import('../../services/discord.service')).discord.getActiveClient()
  const channel = client.channels.cache.get(req.params.channelId)
  if (!channel || channel.type !== 'GUILD_VOICE') {
    res.status(404).json({ success: false, error: 'Canal não encontrado' })
    return
  }
  const members = Array.from(channel.members.values()).map((member: any) => ({
    id: member.id,
    username: member.user.username,
    globalName: member.user.globalName || member.user.global_name || null,
    discriminator: member.user.discriminator,
    avatar: member.user.displayAvatarURL?.({ format: 'png', size: 128 }) || null,
    mute: member.voice.mute,
    deaf: member.voice.deaf,
    selfMute: member.voice.selfMute,
    selfDeaf: member.voice.selfDeaf,
  }))
  res.json({ success: true, data: members, timestamp: new Date().toISOString() })
}))

router.get('/call-utils/user/:userId', asyncHandler(async (req, res) => {
  const client = (await import('../../services/discord.service')).discord.getActiveClient()
  try {
    const user = await client.users.fetch(req.params.userId)
    res.json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        globalName: user.globalName || user.global_name || null,
        discriminator: user.discriminator,
        avatar: user.displayAvatarURL?.({ format: 'png', size: 128 }) || null,
      },
      timestamp: new Date().toISOString(),
    })
  } catch {
    res.status(404).json({ success: false, error: 'Usuário não encontrado' })
  }
}))

export default router

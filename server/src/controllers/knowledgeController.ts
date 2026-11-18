import type { Request, Response } from 'express'
import { isValidObjectId } from 'mongoose'
import { KnowledgeItem } from '../models/KnowledgeItem.js'
import { AppError } from '../utils/AppError.js'

export async function listKnowledge(req: Request, res: Response) {
  const type = typeof req.query.type === 'string' ? req.query.type : undefined
  const filter: Record<string, unknown> = { businessId: req.tenant!.businessId }
  if (type) filter.type = type
  const items = await KnowledgeItem.find(filter).sort({ updatedAt: -1 })
  res.json({ items: items.map((item) => item.toJSON()) })
}

export async function createKnowledge(req: Request, res: Response) {
  const body = req.body as {
    type: 'faq' | 'service' | 'policy' | 'menu' | 'room'
    title: string
    content: string
  }
  const item = await KnowledgeItem.create({
    businessId: req.tenant!.businessId,
    type: body.type,
    title: body.title,
    content: body.content,
  })
  res.status(201).json({ item: item.toJSON() })
}

async function findOwnedItem(req: Request) {
  const { id } = req.params
  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Knowledge item not found', 'NOT_FOUND')
  }
  const item = await KnowledgeItem.findOne({ _id: id, businessId: req.tenant!.businessId })
  if (!item) {
    throw new AppError(404, 'Knowledge item not found', 'NOT_FOUND')
  }
  return item
}

export async function updateKnowledge(req: Request, res: Response) {
  const item = await findOwnedItem(req)
  Object.assign(item, req.body)
  await item.save()
  res.json({ item: item.toJSON() })
}

export async function deleteKnowledge(req: Request, res: Response) {
  const item = await findOwnedItem(req)
  await item.deleteOne()
  res.json({ ok: true as const })
}

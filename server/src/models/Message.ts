import { Schema, model, type InferSchemaType, type Types } from 'mongoose'

const messageSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    role: { type: String, enum: ['customer', 'assistant'] as const, required: true },
    content: { type: String, required: true, trim: true },
  },
  { timestamps: true },
)

messageSchema.index({ businessId: 1, conversationId: 1, createdAt: 1 })

messageSchema.set('toJSON', {
  transform(_doc, ret: Record<string, unknown>) {
    ret.id = String(ret._id)
    ret.businessId = String(ret.businessId)
    ret.conversationId = String(ret.conversationId)
    delete ret._id
    delete ret.__v
    return ret
  },
})

export type MessageDocument = InferSchemaType<typeof messageSchema> & {
  _id: Types.ObjectId
}

export const Message = model('Message', messageSchema)

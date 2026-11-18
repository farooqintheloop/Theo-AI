import { Schema, model, type InferSchemaType, type Types } from 'mongoose'

const conversationSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    employeeId: { type: Schema.Types.ObjectId, ref: 'AiEmployee', default: null },
    channel: { type: String, enum: ['web', 'phone', 'email'] as const, default: 'web' },
    visitorId: { type: String, default: '', trim: true },
    visitorName: { type: String, default: '', trim: true },
    lastMessage: { type: String, default: '', trim: true },
    startedAt: { type: Date, default: Date.now },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
)

conversationSchema.index({ businessId: 1, lastMessageAt: -1 })

conversationSchema.set('toJSON', {
  transform(_doc, ret: Record<string, unknown>) {
    ret.id = String(ret._id)
    ret.businessId = String(ret.businessId)
    if (ret.employeeId) ret.employeeId = String(ret.employeeId)
    delete ret._id
    delete ret.__v
    return ret
  },
})

export type ConversationDocument = InferSchemaType<typeof conversationSchema> & {
  _id: Types.ObjectId
}

export const Conversation = model('Conversation', conversationSchema)

import { Schema, model, type InferSchemaType, type Types } from 'mongoose'

const knowledgeItemSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    type: {
      type: String,
      enum: ['faq', 'service', 'policy', 'menu', 'room'] as const,
      required: true,
    },
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true, trim: true },
  },
  { timestamps: true },
)

knowledgeItemSchema.index({ businessId: 1, type: 1 })

knowledgeItemSchema.set('toJSON', {
  transform(_doc, ret: Record<string, unknown>) {
    ret.id = String(ret._id)
    ret.businessId = String(ret.businessId)
    delete ret._id
    delete ret.__v
    return ret
  },
})

export type KnowledgeItemDocument = InferSchemaType<typeof knowledgeItemSchema> & {
  _id: Types.ObjectId
}

export const KnowledgeItem = model('KnowledgeItem', knowledgeItemSchema)

import { Schema, model, type InferSchemaType, type Types } from 'mongoose'

const enquirySchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', default: null },
    customerName: { type: String, default: '', trim: true },
    contact: { type: String, default: '', trim: true },
    type: { type: String, enum: ['general', 'booking request'] as const, default: 'general' },
    details: { type: String, default: '', trim: true },
    status: { type: String, enum: ['new', 'handled'] as const, default: 'new' },
  },
  { timestamps: true },
)

enquirySchema.index({ businessId: 1, createdAt: -1 })

enquirySchema.set('toJSON', {
  transform(_doc, ret: Record<string, unknown>) {
    ret.id = String(ret._id)
    ret.businessId = String(ret.businessId)
    if (ret.conversationId) ret.conversationId = String(ret.conversationId)
    delete ret._id
    delete ret.__v
    return ret
  },
})

export type EnquiryDocument = InferSchemaType<typeof enquirySchema> & {
  _id: Types.ObjectId
}

export const Enquiry = model('Enquiry', enquirySchema)

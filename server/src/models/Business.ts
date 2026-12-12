import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose'

const businessSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    industry: { type: String, enum: ['hotel', 'restaurant'] as const, required: true },
    location: { type: String, default: '', trim: true },
    contactEmail: { type: String, default: '', trim: true, lowercase: true },
    phone: { type: String, default: '', trim: true },
    hours: { type: String, default: '', trim: true },
    timezone: { type: String, default: 'UTC', trim: true },
    websiteUrl: { type: String, default: '', trim: true },
    publicKey: { type: String, required: true },
    plan: { type: String, enum: ['basic'] as const, default: 'basic' },
    subscriptionStatus: {
      type: String,
      enum: ['inactive', 'active', 'past_due', 'canceled'] as const,
      default: 'inactive',
    },
    stripeCustomerId: { type: String, default: null },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
)

businessSchema.index({ publicKey: 1 }, { unique: true })
businessSchema.index({ ownerId: 1 })
businessSchema.index({ stripeCustomerId: 1 }, { unique: true, sparse: true })

businessSchema.set('toJSON', {
  transform(_doc, ret: Record<string, unknown>) {
    ret.id = String(ret._id)
    delete ret._id
    delete ret.__v
    return ret
  },
})

export type BusinessDocument = HydratedDocument<InferSchemaType<typeof businessSchema>>

export const Business = model('Business', businessSchema)

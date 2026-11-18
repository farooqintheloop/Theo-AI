import { Schema, model, type InferSchemaType, type Types } from 'mongoose'

const aiEmployeeSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    name: { type: String, required: true, trim: true },
    personality: { type: String, default: '', trim: true },
    responsibilities: { type: String, default: '', trim: true },
    instructions: { type: String, default: '', trim: true },
    voice: { type: String, default: '', trim: true },
    skills: { type: [String], default: [] },
    enabled: { type: Boolean, default: true },
  },
  { timestamps: true },
)

aiEmployeeSchema.index({ businessId: 1 }, { unique: true })

aiEmployeeSchema.set('toJSON', {
  transform(_doc, ret: Record<string, unknown>) {
    ret.id = String(ret._id)
    ret.businessId = String(ret.businessId)
    delete ret._id
    delete ret.__v
    return ret
  },
})

export type AiEmployeeDocument = InferSchemaType<typeof aiEmployeeSchema> & {
  _id: Types.ObjectId
}

export const AiEmployee = model('AiEmployee', aiEmployeeSchema)

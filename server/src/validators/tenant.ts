import { z } from 'zod'

export const onboardingSchema = z.object({
  name: z.string().trim().min(2, 'Enter a business name').max(120),
  industry: z.enum(['hotel', 'restaurant']),
  location: z.string().trim().max(160).optional().default(''),
  contactEmail: z.union([z.email(), z.literal('')]).optional().default(''),
  phone: z.string().trim().max(40).optional().default(''),
  hours: z.string().trim().max(200).optional().default(''),
  timezone: z.string().trim().max(80).optional().default('UTC'),
  websiteUrl: z.string().trim().max(300).optional().default(''),
})

export const updateBusinessSchema = onboardingSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'No changes provided' },
)

export const updateEmployeeSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    personality: z.string().trim().max(2000).optional(),
    responsibilities: z.string().trim().max(4000).optional(),
    instructions: z.string().trim().max(4000).optional(),
    voice: z.string().trim().max(80).optional(),
    skills: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
    enabled: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'No changes provided' })

export const knowledgeSchema = z.object({
  type: z.enum(['faq', 'service', 'policy', 'menu', 'room']),
  title: z.string().trim().min(2, 'Enter a title').max(200),
  content: z.string().trim().min(2, 'Enter content').max(8000),
})

export const updateKnowledgeSchema = knowledgeSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'No changes provided' },
)

export const updateEnquirySchema = z.object({
  status: z.enum(['new', 'handled']),
})

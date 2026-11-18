import type { Request, Response } from 'express'
import { AiEmployee } from '../models/AiEmployee.js'
import { employeeDefaults } from '../services/onboardingDefaults.js'

async function loadEmployee(businessId: string, industry: 'hotel' | 'restaurant') {
  const existing = await AiEmployee.findOne({ businessId })
  if (existing) return existing
  return AiEmployee.create({
    businessId,
    ...employeeDefaults(industry),
    enabled: true,
  })
}

export async function getEmployee(req: Request, res: Response) {
  const employee = await loadEmployee(req.tenant!.businessId, req.tenant!.business.industry)
  res.json({ employee: employee.toJSON() })
}

export async function updateEmployee(req: Request, res: Response) {
  const employee = await loadEmployee(req.tenant!.businessId, req.tenant!.business.industry)
  Object.assign(employee, req.body)
  await employee.save()
  res.json({ employee: employee.toJSON() })
}

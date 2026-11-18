import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { getApiErrorMessage } from '@/services/http'
import { tenantApi } from '@/services/tenant'
import type { Employee } from '@/types/tenant'

export function AIEmployeeBuilderPage() {
  const [employee, setEmployee] = useState<Employee | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    tenantApi
      .getEmployee()
      .then((response) => setEmployee(response.data.employee))
      .catch((loadError) => setError(getApiErrorMessage(loadError, 'Could not load employee')))
  }, [])

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSaving(true)
    setError(null)
    setStatus(null)
    try {
      const response = await tenantApi.updateEmployee({
        name: String(form.get('name') ?? ''),
        personality: String(form.get('personality') ?? ''),
        responsibilities: String(form.get('responsibilities') ?? ''),
        instructions: String(form.get('instructions') ?? ''),
      })
      setEmployee(response.data.employee)
      setStatus('Employee saved.')
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Could not save employee'))
    } finally {
      setSaving(false)
    }
  }

  if (!employee && !error) {
    return <p className="text-sm text-theo-muted">Loading employee…</p>
  }

  return (
    <form className="space-y-5" onSubmit={save}>
      <h1 className="text-2xl font-bold">Manage AI Staff</h1>
      <p className="text-sm text-theo-muted">
        Name, personality and responsibilities for your receptionist. Basic plan includes one
        employee.
      </p>
      {employee ? (
        <div className="overflow-hidden rounded-2xl bg-theo p-6 text-white">
          <p className="text-xs tracking-[0.18em] uppercase text-white/70">
            {employee.enabled ? 'Active' : 'Off'}
          </p>
          <h2 className="mt-2 text-2xl font-bold">{employee.name}</h2>
          <p className="mt-2 text-sm text-white/90">{employee.personality}</p>
        </div>
      ) : null}
      <Input label="Name" name="name" defaultValue={employee?.name} required />
      <label className="block text-sm font-medium">
        Personality
        <textarea
          name="personality"
          defaultValue={employee?.personality}
          className="mt-1.5 min-h-24 w-full rounded-xl bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-theo/15"
        />
      </label>
      <label className="block text-sm font-medium">
        Job responsibilities
        <textarea
          name="responsibilities"
          defaultValue={employee?.responsibilities}
          className="mt-1.5 min-h-24 w-full rounded-xl bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-theo/15"
        />
      </label>
      <label className="block text-sm font-medium">
        Custom instructions
        <textarea
          name="instructions"
          defaultValue={employee?.instructions}
          className="mt-1.5 min-h-24 w-full rounded-xl bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-theo/15"
        />
      </label>
      {error ? <p className="text-sm text-red-500">{error}</p> : null}
      {status ? <p className="text-sm text-emerald-600">{status}</p> : null}
      <Button variant="bar" type="submit" disabled={saving}>
        {saving ? 'Saving…' : 'Save employee'}
      </Button>
    </form>
  )
}

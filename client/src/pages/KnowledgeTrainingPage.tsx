import { Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { cn } from '@/lib/cn'
import { getApiErrorMessage } from '@/services/http'
import { tenantApi } from '@/services/tenant'
import type { KnowledgeItem } from '@/types/tenant'

const tabs = [
  { id: 'faq', label: 'FAQs' },
  { id: 'policy', label: 'Policies' },
  { id: 'service', label: 'Services' },
  { id: 'menu', label: 'Menu / rooms' },
] as const

type TabId = (typeof tabs)[number]['id']

function knowledgeType(tab: TabId): KnowledgeItem['type'] {
  if (tab === 'menu') return 'menu'
  return tab
}

export function KnowledgeTrainingPage() {
  const [tab, setTab] = useState<TabId>('faq')
  const [items, setItems] = useState<KnowledgeItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      const response = await tenantApi.listKnowledge()
      setItems(response.data.items)
      setError(null)
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Could not load knowledge'))
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const visible = useMemo(() => {
    if (tab === 'menu') {
      return items.filter((item) => item.type === 'menu' || item.type === 'room')
    }
    return items.filter((item) => item.type === tab)
  }, [items, tab])

  async function addItem(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    try {
      await tenantApi.createKnowledge({ type: knowledgeType(tab), title, content })
      setTitle('')
      setContent('')
      await load()
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Could not add item'))
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: string) {
    try {
      await tenantApi.deleteKnowledge(id)
      await load()
    } catch (deleteError) {
      setError(getApiErrorMessage(deleteError, 'Could not delete item'))
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Train Your AI</h1>
        <p className="mt-1 text-sm text-theo-muted">
          FAQs and policies saved to your business knowledge base
        </p>
      </div>

      <div className="grid grid-cols-4 rounded-full bg-zinc-200/70 p-1">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              'rounded-full py-2.5 text-xs font-semibold sm:text-sm',
              tab === item.id ? 'bg-zinc-300 text-theo-ink' : 'text-theo-muted',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? <p className="text-sm text-red-500">{error}</p> : null}

      <section className="space-y-3">
        {visible.map((item) => (
          <article key={item.id} className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-theo uppercase">
                  {item.type}
                </p>
                <p className="mt-1 font-medium">{item.title}</p>
                <p className="mt-2 text-sm text-theo-muted">{item.content}</p>
              </div>
              <button type="button" aria-label="Delete" onClick={() => void remove(item.id)}>
                <Trash2 className="h-4 w-4 text-theo-muted" />
              </button>
            </div>
          </article>
        ))}
        {visible.length === 0 ? (
          <p className="text-sm text-theo-muted">No items in this tab yet.</p>
        ) : null}
      </section>

      <form className="space-y-3 rounded-2xl bg-white p-4 shadow-sm" onSubmit={addItem}>
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Plus className="h-4 w-4" />
          Add {tabs.find((item) => item.id === tab)?.label}
        </p>
        <Input
          placeholder="Question or title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
        />
        <textarea
          placeholder="Answer or details"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          required
          className="min-h-24 w-full rounded-xl bg-[#efeef3] px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-theo/15"
        />
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save item'}
        </Button>
      </form>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

type Doc = { id: string; file_name: string; created_at: string }

export function DocumentList({ refreshKey }: { refreshKey: number }) {
  const [docs, setDocs] = useState<Doc[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  const [summaries, setSummaries] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    api<Doc[]>('/documents')
      .then(setDocs)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }, [refreshKey, reload])

  async function toggleSummary(id: string) {
    if (summaries[id]) {
      setSummaries((s) => {
        const { [id]: _hidden, ...rest } = s
        return rest
      })
      return
    }
    setBusy(id)
    setActionError('')
    try {
      const result = await api<{ summary: string }>(`/documents/${id}/summary`, {
        method: 'POST',
      })
      setSummaries((s) => ({ ...s, [id]: result.summary }))
    } catch (e) {
      setActionError((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  async function remove(doc: Doc) {
    if (!window.confirm(`Delete "${doc.file_name}"? Its text and summary will be removed.`)) return
    setBusy(doc.id)
    setActionError('')
    try {
      await api(`/documents/${doc.id}`, { method: 'DELETE' })
      setReload((k) => k + 1)
    } catch (e) {
      setActionError((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  if (loading) return <p className="text-sm">Loading documents...</p>
  if (error) return <p className="text-sm font-medium">{error}</p>
  if (docs.length === 0) return <p className="text-sm">No documents yet.</p>

  return (
    <ul className="flex w-full flex-col gap-2">
      {docs.map((doc) => (
        <li key={doc.id} className="flex flex-col gap-2 rounded-md border px-3 py-2 text-sm">
          <span className="truncate font-medium">{doc.file_name}</span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={busy === doc.id}
              onClick={() => toggleSummary(doc.id)}
            >
              {busy === doc.id ? 'Working...' : summaries[doc.id] ? 'Hide summary' : 'Summarize'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy === doc.id}
              onClick={() => remove(doc)}
            >
              Delete
            </Button>
          </div>
          {summaries[doc.id] && (
            <p className="whitespace-pre-wrap text-xs text-muted-foreground">
              {summaries[doc.id]}
            </p>
          )}
        </li>
      ))}
      {actionError && <p className="text-sm font-medium">{actionError}</p>}
    </ul>
  )
}
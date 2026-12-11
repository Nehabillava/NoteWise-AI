import { useEffect, useState } from 'react'
import { api } from '@/lib/api'

type Doc = { id: string; file_name: string; created_at: string }

export function DocumentList({ refreshKey }: { refreshKey: number }) {
  const [docs, setDocs] = useState<Doc[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<Doc[]>('/documents')
      .then(setDocs)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }, [refreshKey])

  if (loading) return <p className="text-sm">Loading documents...</p>
  if (error) return <p className="text-sm font-medium">{error}</p>
  if (docs.length === 0) return <p className="text-sm">No documents yet.</p>

  return (
    <ul className="flex w-full max-w-sm flex-col gap-2">
      {docs.map((doc) => (
        <li key={doc.id} className="rounded-md border px-3 py-2 text-sm">
          {doc.file_name}
        </li>
      ))}
    </ul>
  )
}
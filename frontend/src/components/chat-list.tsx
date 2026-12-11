import { Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

type ChatItem = { id: string; title: string; created_at: string }

export function ChatList({
  activeId,
  refreshKey,
  onSelect,
  onNew,
}: {
  activeId: string | null
  refreshKey: number
  onSelect: (id: string) => void
  onNew: () => void
}) {
  const [chats, setChats] = useState<ChatItem[]>([])
  const [reload, setReload] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    api<ChatItem[]>('/chats')
      .then(setChats)
      .catch(() => setChats([]))
  }, [refreshKey, reload])

  async function remove(chat: ChatItem) {
    if (!window.confirm(`Delete the chat "${chat.title}"?`)) return
    setError('')
    try {
      await api(`/chats/${chat.id}`, { method: 'DELETE' })
      if (chat.id === activeId) onNew() // clear the screen if it was open
      setReload((k) => k + 1)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <Button variant="outline" onClick={onNew}>
        New chat
      </Button>
      {chats.length === 0 && <p className="text-sm">No chats yet.</p>}
      {chats.map((c) => (
        <div
          key={c.id}
          className={`flex items-center gap-1 rounded-md border pl-3 ${
            c.id === activeId ? 'bg-muted' : ''
          }`}
        >
          <button
            onClick={() => onSelect(c.id)}
            className={`min-w-0 flex-1 truncate py-2 text-left text-sm ${
              c.id === activeId ? 'font-medium' : ''
            }`}
          >
            {c.title}
          </button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete chat ${c.title}`}
            onClick={() => remove(c)}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      {error && <p className="text-sm font-medium">{error}</p>}
    </div>
  )
}
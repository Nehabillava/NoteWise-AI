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

  useEffect(() => {
    api<ChatItem[]>('/chats')
      .then(setChats)
      .catch(() => setChats([]))
  }, [refreshKey])

  return (
    <div className="flex w-full flex-col gap-2">
      <Button variant="outline" onClick={onNew}>
        New chat
      </Button>
      {chats.length === 0 && <p className="text-sm">No chats yet.</p>}
      {chats.map((c) => (
        <button
          key={c.id}
          onClick={() => onSelect(c.id)}
          className={`truncate rounded-md border px-3 py-2 text-left text-sm ${
            c.id === activeId ? 'bg-muted font-medium' : ''
          }`}
        >
          {c.title}
        </button>
      ))}
    </div>
  )
}
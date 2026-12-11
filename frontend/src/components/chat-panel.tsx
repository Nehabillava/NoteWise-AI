import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'

type Source = { file_name: string; page: number; similarity: number; content: string }
type Message = { role: 'user' | 'assistant'; content: string; sources?: Source[] | null }
type ChatResponse = { chat_id: string; answer: string; sources: Source[] }
type ChatDetail = { chat: { id: string; title: string }; messages: Message[] }

export function ChatPanel({
  chatId,
  onChatCreated,
}: {
  chatId: string | null
  onChatCreated: (id: string) => void
}) {
  const [messages, setMessages] = useState<Message[]>([])
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  // Load a saved chat when one is selected; clear the screen for a new chat
  useEffect(() => {
    setError('')
    if (!chatId) {
      setMessages([])
      return
    }
    api<ChatDetail>(`/chats/${chatId}`)
      .then((d) => setMessages(d.messages))
      .catch((e: Error) => setError(e.message))
  }, [chatId])

  // Keep the newest message in view
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = question.trim()
    if (!text || loading) return

    setMessages((m) => [...m, { role: 'user', content: text }])
    setQuestion('')
    setLoading(true)
    setError('')

    try {
      const reply = await api<ChatResponse>('/chat', {
        method: 'POST',
        body: JSON.stringify({ question: text, chat_id: chatId }),
      })
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: reply.answer, sources: reply.sources },
      ])
      if (reply.chat_id !== chatId) onChatCreated(reply.chat_id)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-full min-h-[60vh] w-full max-w-2xl flex-col gap-4">
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
        {messages.length === 0 && !loading && !error && (
          <p className="m-auto text-sm text-muted-foreground">
            Ask a question about your uploaded notes.
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={
              m.role === 'user'
                ? 'max-w-[85%] self-end rounded-md border px-3 py-2 text-sm'
                : 'max-w-[85%] self-start rounded-md bg-muted px-3 py-2 text-sm'
            }
          >
            <p className="whitespace-pre-wrap">{m.content}</p>
            {m.sources && m.sources.length > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">
                Sources:{' '}
                {[...new Set(m.sources.map((s) => `${s.file_name}, page ${s.page}`))].join(' · ')}
              </p>
            )}
          </div>
        ))}
        {loading && <p className="text-sm text-muted-foreground">Thinking...</p>}
        {error && <p className="text-sm font-medium">{error}</p>}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask a question about your notes"
          maxLength={1000}
        />
        <Button type="submit" disabled={loading}>
          Ask
        </Button>
      </form>
    </div>
  )
}
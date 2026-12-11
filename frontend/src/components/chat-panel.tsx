import { useState, type SubmitEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'

type Source = { file_name: string; page: number; similarity: number; content: string }
type Message = { role: 'user' | 'assistant'; content: string; sources?: Source[] }
type ChatResponse = { chat_id: string; answer: string; sources: Source[] }

export function ChatPanel() {
  const [messages, setMessages] = useState<Message[]>([])
  const [chatId, setChatId] = useState<string | null>(null)
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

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
      setChatId(reply.chat_id)
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: reply.answer, sources: reply.sources },
      ])
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-col gap-3">
        {messages.map((m, i) => (
          <div
            key={i}
            className={
              m.role === 'user'
                ? 'self-end rounded-md border px-3 py-2 text-sm'
                : 'self-start rounded-md bg-muted px-3 py-2 text-sm'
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
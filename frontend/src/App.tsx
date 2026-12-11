import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { AuthForm } from '@/components/auth-form'
import { ChatList } from '@/components/chat-list'
import { ChatPanel } from '@/components/chat-panel'
import { DocumentList } from '@/components/document-list'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { UploadButton } from '@/components/upload-button'
import { supabase } from '@/lib/supabase'

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
      {children}
    </h2>
  )
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [docsKey, setDocsKey] = useState(0)
  const [chatsKey, setChatsKey] = useState(0)
  const [chatId, setChatId] = useState<string | null>(null)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (!session) setChatId(null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground md:h-screen">
      <header className="flex items-center justify-between border-b px-6 py-3">
        <span className="font-semibold">NoteWise AI</span>
        <div className="flex items-center gap-2">
          {session && (
            <Button variant="outline" onClick={() => supabase.auth.signOut()}>
              Log out
            </Button>
          )}
          <ThemeToggle />
        </div>
      </header>

      {session ? (
        <div className="flex min-h-0 flex-1 flex-col gap-6 p-6 md:flex-row">
          <aside className="flex w-full flex-col gap-6 md:w-72 md:shrink-0 md:overflow-y-auto">
            <div className="flex flex-col gap-2">
              <SectionTitle>Documents</SectionTitle>
              <UploadButton onUploaded={() => setDocsKey((k) => k + 1)} />
              <DocumentList refreshKey={docsKey} />
            </div>
            <div className="flex flex-col gap-2">
              <SectionTitle>Chats</SectionTitle>
              <ChatList
                activeId={chatId}
                refreshKey={chatsKey}
                onSelect={setChatId}
                onNew={() => setChatId(null)}
              />
            </div>
          </aside>
          <main className="flex min-h-0 flex-1 justify-center">
            <ChatPanel
              chatId={chatId}
              onChatCreated={(id) => {
                setChatId(id)
                setChatsKey((k) => k + 1)
              }}
            />
          </main>
        </div>
      ) : (
        <main className="flex flex-1 items-center justify-center px-6">
          <AuthForm />
        </main>
      )}
    </div>
  )
}

export default App
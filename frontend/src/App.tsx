import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { AuthForm } from '@/components/auth-form'
import { ChatPanel } from '@/components/chat-panel'
import { DocumentList } from '@/components/document-list'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { UploadButton } from '@/components/upload-button'
import { supabase } from '@/lib/supabase'

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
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
      <main className="flex flex-1 flex-col items-center gap-6 px-6 py-6">
        {session ? (
          <>
            <UploadButton onUploaded={() => setRefreshKey((k) => k + 1)} />
            <DocumentList refreshKey={refreshKey} />
            <ChatPanel />
          </>
        ) : (
          <div className="flex flex-1 items-center">
            <AuthForm />
          </div>
        )}
      </main>
    </div>
  )
}

export default App
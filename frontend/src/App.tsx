import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'

function App() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex items-center justify-between border-b px-6 py-3">
        <span className="font-semibold">NoteWise AI</span>
        <ThemeToggle />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-4">
        <h1 className="text-3xl font-bold">Chat with your notes</h1>
        <Button>Get started</Button>
      </main>
    </div>
  )
}

export default App
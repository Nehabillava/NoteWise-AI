import { useState, type SubmitEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { supabase } from '@/lib/supabase'

export function AuthForm() {
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault() // stop the page from reloading
    setLoading(true)
    setError('')

    const details = { email, password }
    const { error } = isSignUp
      ? await supabase.auth.signUp(details)
      : await supabase.auth.signInWithPassword(details)

    if (error) setError(error.message)
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-3">
      <h1 className="text-center text-2xl font-bold">
        {isSignUp ? 'Create an account' : 'Log in'}
      </h1>

      <Input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <Input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        minLength={6}
        required
      />

      {error && <p className="text-sm font-medium">{error}</p>}

      <Button type="submit" disabled={loading}>
        {loading ? 'Please wait...' : isSignUp ? 'Sign up' : 'Log in'}
      </Button>
      <Button type="button" variant="link" onClick={() => setIsSignUp(!isSignUp)}>
        {isSignUp ? 'Have an account? Log in' : 'New here? Sign up'}
      </Button>
    </form>
  )
}
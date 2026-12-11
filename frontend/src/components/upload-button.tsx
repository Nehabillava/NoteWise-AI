import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

export function UploadButton({ onUploaded }: { onUploaded: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  async function handleFile(file: File) {
    setUploading(true)
    setError('')
    try {
      const form = new FormData()
      form.append('file', file)
      await api('/documents', { method: 'POST', body: form })
      onUploaded()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.txt"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) handleFile(file)
        }}
      />
      <Button className="w-full" disabled={uploading} onClick={() => inputRef.current?.click()}>
        {uploading ? 'Uploading... this can take a minute' : 'Upload PDF or TXT'}
      </Button>
      {error && <p className="text-sm font-medium">{error}</p>}
    </div>
  )
}
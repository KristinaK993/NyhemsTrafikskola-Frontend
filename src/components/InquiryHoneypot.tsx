import type { FormEvent } from 'react'

const honeypotName = 'website'

// Hidden from people (off-screen, skipped by tab and screen readers). Bots that fill in every field reveal themselves.
export function InquiryHoneypot() {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
      <label>
        Webbplats
        <input type="text" name={honeypotName} tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  )
}

export function readHoneypot(event: FormEvent<HTMLFormElement>) {
  const value = new FormData(event.currentTarget).get(honeypotName)
  return typeof value === 'string' ? value : ''
}

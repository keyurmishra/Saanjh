'use client'

import { MessagePage } from '@/components/account/message-page'

export default function ErrorPage() {
  return (
    <MessagePage title="Something went wrong">
      <p className="muted">Please check your internet and try again.</p>
      <p><button className="btn" onClick={() => window.location.reload()}>Try again</button></p>
    </MessagePage>
  )
}

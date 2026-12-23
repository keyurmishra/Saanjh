import Link from 'next/link'
import { MessagePage } from '@/components/account/message-page'

export default function NotFound() {
  return (
    <MessagePage title="We could not find this page">
      <p className="muted">The food may be gone or the pickup time may be over, or the link may be wrong.</p>
      <p><Link className="btn" href="/tonight">See tonight&apos;s food</Link></p>
    </MessagePage>
  )
}

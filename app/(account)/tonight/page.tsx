import { Header } from '@/components/account/header'
import { Listings } from '@/components/account/listings'

export const metadata = { title: "Tonight's food | Saanjh" }

export default function TonightPage() {
  return (
    <>
      <Header />
      <main>
        <section>
          <h1>Tonight&apos;s food</h1>
          <p className="muted">Reserve here, pay at the shop when you collect.</p>
        </section>
        <Listings />
      </main>
    </>
  )
}

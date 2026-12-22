import Link from 'next/link'
import { Header } from '@/components/account/header'
import { Listings } from '@/components/account/listings'

export default function HomePage() {
  return (
    <>
      <div className="home-hero">
        <img src="/images/hero.jpg" alt="A baker ties up a paper bag of croissants, fruit tarts and a seeded sourdough loaf" fetchPriority="high" />
        <Header over />
        <div className="words">
          <p className="eyebrow">{'//'} साँझ, the evening hour when good food finds a second home</p>
          <h1>Tonight&apos;s good food, <em>rescued</em> before closing.</h1>
          <p>Bakeries and restaurants near you post the good food they couldn&apos;t sell today. Reserve a bag, collect it yourself before closing, and keep it out of the bin.</p>
          <p className="eyebrow">Many more discounts are waiting for you</p>
          <Link className="btn light" href="/tonight">Find tonight&apos;s bags</Link>
        </div>
      </div>
      <main>
        <section>
          <h2>Ending soon</h2>
          <Listings limit={6} />
        </section>
        <section>
          <h2>How it works</h2>
          <ol className="steps">
            <li><h3>Reserve</h3><p>Pick a bag and log in with your phone number.</p></li>
            <li><h3>Collect</h3><p>Go to the shop before pickup ends and pay there.</p></li>
            <li><h3>Show your code</h3><p>The shop checks your 4-digit code and hands over the food.</p></li>
          </ol>
        </section>
      </main>
      <div className="half">
        <div className="words">
          <p className="eyebrow">{'//'} essence</p>
          <p className="lead">Every bag you rescue keeps good food <em>out of the bin.</em></p>
          <p className="muted">8 to 10% of the world&apos;s greenhouse gas emissions come from food that is wasted, while up to 783 million people face hunger. Source: UN Environment Programme, Food Waste Index Report 2024.</p>
        </div>
        <img src="/images/essence.jpg" alt="A tall iced chocolate coffee topped with cream, on a wooden counter" loading="lazy" />
      </div>
      <div className="half dark">
        <div className="words">
          <p className="eyebrow">{'//'} around the table</p>
          <p className="lead">Good food is meant to be eaten. <em>Let&apos;s keep it that way.</em></p>
          <p>Own a bakery, cafe or restaurant? List what is left at closing time in under a minute.</p>
          <Link className="btn light" href="/shop/login">Shop login</Link>
        </div>
        <img src="/images/table.jpg" alt="A crisp fried chicken burger with tomato and lettuce on a wooden board" loading="lazy" />
      </div>
      <footer className="end">
        <p>Good food from neighbourhood kitchens, rescued at closing time. Pickup only.</p>
        <p><Link href="/tonight">Tonight&apos;s food</Link> <Link href="/shop/login">For shops</Link></p>
        <p className="giant" aria-hidden="true">saanjh<i>.</i></p>
      </footer>
    </>
  )
}

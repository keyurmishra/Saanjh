'use client'

import Image from 'next/image'
import { useMemo, useState } from 'react'
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Check, ChevronDown, Clock3,
  Heart, Leaf, MapPin, Minus, Plus, Search, ShoppingBag, Sparkles,
  Store, X,
} from 'lucide-react'

type Listing = {
  id: number
  title: string
  shop: string
  area: string
  type: string
  price: number
  original: number
  left: number
  time: string
  image: string
  veg: boolean
  rating: string
  kg: number
}

const initialListings: Listing[] = [
  { id: 1, title: 'The baker’s dozen', shop: 'Morrow Bakehouse', area: 'Malviya Nagar', type: 'Surprise bag', price: 149, original: 480, left: 4, time: 'Pickup by 9:30 PM', image: 'photo-1509440159596-0249088772ff', veg: true, rating: '4.9', kg: 1.1 },
  { id: 2, title: 'Tonight’s pastry box', shop: 'Petit Grain', area: 'Hauz Khas', type: 'Surprise bag', price: 179, original: 550, left: 2, time: 'Pickup by 9:00 PM', image: 'photo-1555507036-ab1f4038808a', veg: true, rating: '4.8', kg: 0.8 },
  { id: 3, title: 'Sourdough & a little extra', shop: 'Morrow Bakehouse', area: 'Malviya Nagar', type: 'Surprise bag', price: 199, original: 620, left: 3, time: 'Pickup by 10:00 PM', image: 'photo-1585478259715-876acc5be8eb', veg: true, rating: '5.0', kg: 1.4 },
  { id: 4, title: 'A little bit of everything', shop: 'Juniper Table', area: 'Saket', type: 'Surprise bag', price: 229, original: 690, left: 5, time: 'Pickup by 9:45 PM', image: 'photo-1555939594-58d7cb561ad1', veg: false, rating: '4.7', kg: 1.2 },
  { id: 5, title: 'Croissants for tomorrow', shop: 'Atelier N°8', area: 'Green Park', type: 'Bakery box', price: 129, original: 390, left: 2, time: 'Pickup by 8:45 PM', image: 'photo-1555507036-ab1f4038808a', veg: true, rating: '4.9', kg: 0.7 },
  { id: 6, title: 'The dinner saver', shop: 'Little Dhaba', area: 'Malviya Nagar', type: 'Surprise bag', price: 189, original: 560, left: 3, time: 'Pickup by 10:15 PM', image: 'photo-1547592180-85f173990554', veg: true, rating: '4.8', kg: 1.3 },
]

const photo = (id: string, width = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`
const rupees = (amount: number) => `₹${amount.toLocaleString('en-IN')}`

export function Marketplace() {
  const [listings, setListings] = useState(initialListings)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All finds')
  const [vegOnly, setVegOnly] = useState(false)
  const [view, setView] = useState<'discover' | 'bags' | 'impact' | 'partner'>('discover')
  const [selected, setSelected] = useState<Listing | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [optIn, setOptIn] = useState(false)
  const [orders, setOrders] = useState<{ listing: Listing; quantity: number; code: string; name: string }[]>([])
  const [confirmation, setConfirmation] = useState<{ listing: Listing; quantity: number; code: string; name: string } | null>(null)
  const [toast, setToast] = useState('')
  const [showPartnerForm, setShowPartnerForm] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newPrice, setNewPrice] = useState('')

  const visible = useMemo(() => listings.filter((item) => {
    const matchesSearch = `${item.title} ${item.shop} ${item.area}`.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = category === 'All finds' || item.type === category
    return matchesSearch && matchesCategory && (!vegOnly || item.veg)
  }), [listings, search, category, vegOnly])
  const mealsSaved = orders.reduce((sum, order) => sum + order.quantity, 38)
  const kilosSaved = orders.reduce((sum, order) => sum + order.listing.kg * order.quantity, 24.6)
  const basketCount = orders.reduce((sum, order) => sum + order.quantity, 0)

  function reserve() {
    if (!selected || !name.trim() || !/^\+?[\d\s()-]{8,16}$/.test(phone.trim())) return
    const code = String(Math.floor(1000 + Math.random() * 9000))
    const order = { listing: selected, quantity, code, name: name.trim().split(' ')[0] }
    setOrders((previous) => [...previous, order])
    setListings((previous) => previous.map((item) => item.id === selected.id ? { ...item, left: Math.max(0, item.left - quantity) } : item).filter((item) => item.left > 0))
    setSelected(null)
    setConfirmation(order)
  }

  function addListing() {
    const amount = Number(newPrice)
    if (!newTitle.trim() || !Number.isFinite(amount) || amount < 19) return
    const listing: Listing = {
      id: Date.now(), title: newTitle.trim(), shop: 'Morrow Bakehouse', area: 'Malviya Nagar',
      type: 'Surprise bag', price: amount, original: Math.ceil(amount * 2.5), left: 3,
      time: 'Pickup by 10:00 PM', image: 'photo-1509440159596-0249088772ff', veg: true, rating: '4.9', kg: 1,
    }
    setListings((previous) => [listing, ...previous])
    setNewTitle('')
    setNewPrice('')
    setShowPartnerForm(false)
    setToast('Your listing is live in this preview.')
    window.setTimeout(() => setToast(''), 2800)
  }

  return (
    <main className="site-shell">
      <div className="demo-ribbon"><span className="ribbon-dot" /> Preview mode <span className="ribbon-divider">/</span> sample listings · no real orders or payments</div>
      <header className="topbar">
        <button className="wordmark" onClick={() => setView('discover')} aria-label="Saanjh home"><span className="brand-mark">s.</span><span>saanjh<span className="brand-period">.</span></span></button>
        <nav className="desktop-nav" aria-label="Main navigation">
          <button className={view === 'discover' ? 'nav-link active' : 'nav-link'} onClick={() => setView('discover')}>Discover</button>
          <button className={view === 'impact' ? 'nav-link active' : 'nav-link'} onClick={() => setView('impact')}>Our impact</button>
          <button className={view === 'partner' ? 'nav-link active' : 'nav-link'} onClick={() => setView('partner')}>For food partners</button>
        </nav>
        <div className="topbar-actions">
          <span className="location-pill"><MapPin size={15} strokeWidth={1.8} /> <span>South Delhi</span><ChevronDown size={14} /></span>
          <button className="bag-button" aria-label={`My bags${basketCount ? `, ${basketCount} items` : ''}`} onClick={() => setView('bags')}><ShoppingBag size={19} strokeWidth={1.8} /><span>My bags</span>{basketCount > 0 && <i>{basketCount}</i>}</button>
          <a className="location-pill" href="/login">Log in</a>
          <button className="avatar-button" aria-label="Open partner dashboard" onClick={() => setView('partner')}>M</button>
        </div>
      </header>

      {view === 'partner' ? (
        <PartnerView listings={listings} showForm={showPartnerForm} setShowForm={setShowPartnerForm} title={newTitle} setTitle={setNewTitle} price={newPrice} setPrice={setNewPrice} addListing={addListing} />
      ) : view === 'bags' ? (
        <OrdersView orders={orders} onDiscover={() => setView('discover')} />
      ) : view === 'impact' ? (
        <ImpactView meals={mealsSaved} kilos={kilosSaved} onDiscover={() => setView('discover')} />
      ) : (
        <>
          <section className="hero">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-line" /> GOOD FOOD. SECOND CHANCES.</div>
              <h1 className="font-serif">Tonight tastes<br />better <em>rescued.</em></h1>
              <p className="hero-description">The last lovely things from the best neighbourhood kitchens. A little late, a lot less, and ready for you.</p>
              <div className="hero-actions"><button className="button button-dark" onClick={() => document.getElementById('tonight')?.scrollIntoView({ behavior: 'smooth' })}>Find your tonight <ArrowRight size={17} /></button><span className="hero-note"><MapPin size={14} /> Pickup only · South Delhi</span></div>
              <div className="hero-proof"><div className="proof-avatars"><span>A</span><span>R</span><span>S</span><span>+</span></div><p><strong>2,400+</strong> good meals rescued this month</p><ArrowUpRight size={15} /></div>
            </div>
            <div className="hero-visual">
              <Image src="/images/marketplace-hero.png" alt="Fresh bakery pastries and sourdough set out for a second chance" fill priority sizes="(max-width: 760px) 100vw, 52vw" className="hero-image" />
              <div className="hero-image-shade" />
              <div className="image-caption"><span className="caption-dot" /><span>GOOD THINGS, NOT GONE</span><span className="caption-rule" /><span>01 / 03</span></div>
              <div className="floating-note"><span className="floating-icon"><Leaf size={18} /></span><span><strong>One bag, a little impact.</strong><small>≈ 1 kg food kept from waste</small></span><ArrowDownRight size={17} /></div>
              <div className="image-stamp"><span>MADE FOR</span><strong>tonight.</strong><span>DELHI · INDIA</span></div>
            </div>
          </section>

          <section className="impact-strip" aria-label="Community impact so far"><div className="strip-intro"><span className="live-dot" /> A LITTLE GOOD, ADDED UP</div><div className="impact-metric"><strong>{mealsSaved.toLocaleString('en-IN')}</strong><span>meals rescued</span></div><div className="impact-metric"><strong>{kilosSaved.toFixed(1)} <small>kg</small></strong><span>food saved</span></div><div className="impact-metric"><strong>{(kilosSaved * 2.5).toFixed(1)} <small>kg</small></strong><span>CO₂e avoided</span></div><button className="strip-link" onClick={() => setView('impact')}>See the good <ArrowUpRight size={15} /></button></section>

          <section className="market-section" id="tonight">
            <div className="section-topline"><div><div className="eyebrow dark-eyebrow"><span className="eyebrow-line" /> SOUTH DELHI · TONIGHT</div><h2 className="font-serif">Good things, <em>going soon.</em></h2><p className="section-subtitle">Freshly listed by neighbourhood kitchens. Gone when they’re gone.</p></div><div className="open-status"><span className="live-dot" /> {visible.length} {visible.length === 1 ? 'find' : 'finds'} near you</div></div>
            <div className="market-toolbar"><label className="search-box"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Try sourdough, pastries, Malviya Nagar…" aria-label="Search food and kitchens" /><kbd>⌘ K</kbd></label><div className="filter-controls"><div className="category-tabs" role="group" aria-label="Filter listings">{['All finds', 'Surprise bag', 'Bakery box'].map((item) => <button key={item} onClick={() => setCategory(item)} className={category === item ? 'filter-tab selected' : 'filter-tab'}>{item}</button>)}</div><button className={vegOnly ? 'diet-filter selected' : 'diet-filter'} onClick={() => setVegOnly(!vegOnly)}><Leaf size={15} /> Veg <span className="switch-dot" /></button></div></div>
            {visible.length > 0 ? <div className="listing-grid">{visible.map((item, index) => <article className="listing-card" key={item.id} style={{ animationDelay: `${index * 65}ms` }}><button className="listing-photo" onClick={() => { setSelected(item); setQuantity(1) }} aria-label={`View ${item.title}`}><Image src={photo(item.image, 780)} alt={`${item.title} from ${item.shop}`} fill sizes="(max-width: 680px) 100vw, (max-width: 1024px) 50vw, 33vw" /><span className="saving-tag">-{Math.round((1 - item.price / item.original) * 100)}%</span><span className="photo-heart"><Heart size={17} /></span><span className="photo-time"><Clock3 size={13} /> {item.time.replace('Pickup by ', '')}</span></button><div className="listing-info"><div className="shop-line"><span>{item.shop}</span><span className="rating">★ {item.rating}</span></div><h3>{item.title}</h3><div className="listing-meta"><span><MapPin size={13} /> {item.area}</span><span className="meta-separator">·</span><span>{item.left} left</span>{item.veg && <span className="veg-mark" title="Vegetarian"><Leaf size={12} /></span>}</div><div className="listing-footer"><div className="price-block"><strong>{rupees(item.price)}</strong><del>{rupees(item.original)}</del><span>worth</span></div><button className="add-button" onClick={() => { setSelected(item); setQuantity(1) }}>Rescue this <ArrowRight size={15} /></button></div></div></article>)}</div> : <div className="empty-state"><Search size={23} /><h3>No finds just yet</h3><p>Try another kitchen, dish, or neighbourhood.</p><button className="text-button" onClick={() => { setSearch(''); setCategory('All finds'); setVegOnly(false) }}>Clear filters <ArrowRight size={15} /></button></div>}
            <div className="market-footnote"><span><Sparkles size={15} /> Every bag is a surprise, every bite is the same delicious food.</span><span>Listings refresh throughout the evening <span className="ticker">↗</span></span></div>
          </section>

          <section className="closing-note"><div className="closing-mark">“</div><div><p className="font-serif">Good food is meant to be eaten.<br /><em>Let’s keep it that way.</em></p><span>Rescuing a bag is a small thing. Until we all do it.</span></div><button className="closing-button" onClick={() => setView('impact')}>The why behind it <ArrowUpRight size={16} /></button></section>
          <footer className="footer"><button className="wordmark footer-brand" onClick={() => setView('discover')}><span className="brand-mark">s.</span><span>saanjh<span className="brand-period">.</span></span></button><span>Made with care in Delhi <span className="footer-dot">·</span> Less waste, more taste.</span><button onClick={() => setView('partner')}>A kitchen? Join us <ArrowUpRight size={14} /></button></footer>
        </>
      )}

      {selected && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null) }}><section className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title"><button className="close-modal" onClick={() => setSelected(null)} aria-label="Close booking"><X size={19} /></button><div className="modal-photo"><Image src={photo(selected.image, 900)} alt="" fill sizes="(max-width: 640px) 100vw, 560px" /></div><div className="modal-body"><div className="eyebrow dark-eyebrow"><span className="eyebrow-line" /> {selected.shop} · {selected.area}</div><h2 id="booking-title">{selected.title}</h2><p className="modal-desc">A hand-picked mix of today’s good things, packed up before closing. Pay at the counter when you collect.</p><div className="pickup-detail"><MapPin size={16} /><span><strong>Pickup at {selected.shop}</strong><small>{selected.area}, South Delhi · {selected.time}</small></span></div><div className="quantity-price"><span>How many bags?</span><div className="quantity-stepper"><button onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Decrease quantity"><Minus size={15} /></button><strong>{quantity}</strong><button onClick={() => setQuantity(Math.min(selected.left, quantity + 1))} aria-label="Increase quantity" disabled={quantity >= selected.left}><Plus size={15} /></button></div></div><div className="modal-total"><span>Total at pickup</span><strong>{rupees(selected.price * quantity)}</strong><del>{rupees(selected.original * quantity)}</del></div><label className="field-label">Your name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="First and last name" autoComplete="name" /></label><label className="field-label">Mobile number<input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+91 98765 43210" type="tel" autoComplete="tel" /></label><label className="consent-check"><input type="checkbox" checked={optIn} onChange={(event) => setOptIn(event.target.checked)} /><span>Send me occasional offers on WhatsApp. You can opt out whenever you like.</span></label><button className="button button-dark reserve-button" disabled={!name.trim() || !/^\+?[\d\s()-]{8,16}$/.test(phone.trim())} onClick={reserve}>Reserve for pickup <ArrowRight size={17} /></button><p className="payment-note">No payment now · Pay by UPI or cash at the kitchen</p><p className="demo-note">Preview only. This reservation isn’t sent to a restaurant.</p></div></section></div>}

      {confirmation && <div className="modal-backdrop"><section className="confirmation-modal" role="dialog" aria-modal="true" aria-labelledby="confirmed-title"><button className="close-modal" onClick={() => setConfirmation(null)} aria-label="Close confirmation"><X size={19} /></button><span className="confirm-icon"><Check size={24} /></span><div className="eyebrow dark-eyebrow"><span className="eyebrow-line" /> YOUR GOOD THING IS HELD</div><h2 id="confirmed-title">Bag secured, {confirmation.name}.</h2><p className="confirmation-copy">Show your pickup code at <strong>{confirmation.listing.shop}</strong> in {confirmation.listing.area}. Pay at the counter when you arrive.</p><div className="ticket"><span>PICKUP CODE</span><strong>{confirmation.code}</strong><small>{confirmation.quantity} × {confirmation.listing.title}</small><small>{confirmation.listing.time}</small></div><p className="demo-note">This is a sample confirmation. No real order was sent.</p><button className="button button-dark reserve-button" onClick={() => { setConfirmation(null); setView('bags') }}>See my bags <ShoppingBag size={17} /></button></section></div>}
      {toast && <div className="toast-message" role="status"><Check size={16} /> {toast}</div>}
      <nav className="mobile-dock" aria-label="Mobile navigation"><button className={view === 'discover' ? 'dock-active' : ''} onClick={() => setView('discover')}><Search size={19} /><span>Discover</span></button><button className={view === 'bags' ? 'dock-active' : ''} onClick={() => setView('bags')}><ShoppingBag size={19} /><span>My bags{basketCount ? ` · ${basketCount}` : ''}</span></button><button className={view === 'impact' ? 'dock-active' : ''} onClick={() => setView('impact')}><Leaf size={19} /><span>Impact</span></button></nav>
    </main>
  )
}

function OrdersView({ orders, onDiscover }: { orders: { listing: Listing; quantity: number; code: string; name: string }[]; onDiscover: () => void }) {
  return <section className="inner-page"><div className="eyebrow dark-eyebrow"><span className="eyebrow-line" /> YOUR LITTLE GOOD</div><div className="inner-heading"><div><h1 className="font-serif">My bags<span className="brand-period">.</span></h1><p>All your rescued good things, in one place.</p></div><ShoppingBag className="inner-heading-icon" size={34} /></div>{orders.length ? <div className="order-list">{orders.map((order, index) => <article className="order-card" key={`${order.code}-${index}`}><div className="order-card-top"><span className="order-status"><span className="live-dot" /> Ready for pickup</span><span>#{order.code}</span></div><h2>{order.listing.title}</h2><p>{order.listing.shop} · {order.listing.area}, South Delhi</p><div className="order-card-bottom"><span>{order.quantity} bag{order.quantity > 1 ? 's' : ''} · Pickup by {order.listing.time.replace('Pickup by ', '')}</span><strong>{rupees(order.listing.price * order.quantity)}</strong></div><div className="order-code"><span>Your pickup code</span><strong>{order.code}</strong><small>Pay at the counter when you collect</small></div></article>)}</div> : <div className="empty-state bags-empty"><div className="empty-bag-icon"><ShoppingBag size={24} /></div><h3>No bags yet</h3><p>Your next delicious discovery is just around the corner.</p><button className="button button-dark" onClick={onDiscover}>Find a good thing <ArrowRight size={16} /></button></div>}<p className="demo-note page-demo-note">Bookings made in this preview stay on this page only. The real app needs connected ordering and payment services.</p></section>
}

function ImpactView({ meals, kilos, onDiscover }: { meals: number; kilos: number; onDiscover: () => void }) {
  return <section className="inner-page impact-page"><div className="eyebrow dark-eyebrow"><span className="eyebrow-line" /> LESS WASTE, MORE TASTE</div><div className="inner-heading"><div><h1 className="font-serif">Every bite <em>counts.</em></h1><p>When good food gets a second chance, we all win a little.</p></div><Leaf className="inner-heading-icon" size={35} /></div><div className="impact-feature"><div className="impact-feature-copy"><span>OUR NEIGHBOURHOOD, SO FAR</span><strong>{meals.toLocaleString('en-IN')}</strong><h2>meals rescued and counting.</h2><p>Each surprise bag is a good meal that found its way to a table instead of the bin.</p><button className="text-button" onClick={onDiscover}>Rescue something tonight <ArrowRight size={15} /></button></div><div className="impact-feature-image"><Image src={photo('photo-1547592180-85f173990554', 1000)} alt="A freshly prepared meal shared at a dinner table" fill sizes="(max-width: 760px) 100vw, 50vw" /></div></div><div className="impact-cards"><div><Leaf size={19} /><strong>{kilos.toFixed(1)} kg</strong><span>good food kept in circulation</span></div><div><Sparkles size={19} /><strong>{(kilos * 2.5).toFixed(1)} kg</strong><span>estimated CO₂e avoided</span></div><div><Heart size={19} /><strong>One small act</strong><span>can make a neighbourhood feel different</span></div></div><p className="impact-source">Food-waste emissions context: UNEP Food Waste Index Report 2024. Avoided emissions are an illustrative estimate, not a measured total.</p></section>
}

function PartnerView({ listings, showForm, setShowForm, title, setTitle, price, setPrice, addListing }: { listings: Listing[]; showForm: boolean; setShowForm: (value: boolean) => void; title: string; setTitle: (value: string) => void; price: string; setPrice: (value: string) => void; addListing: () => void }) {
  return <section className="inner-page partner-page"><div className="eyebrow dark-eyebrow"><span className="eyebrow-line" /> THE KITCHEN DESK</div><div className="inner-heading"><div><h1>Your kitchen, <em>doing good.</em></h1><p>Give tonight’s extras a new home. Pickup only, right here in the neighbourhood.</p></div><Store className="inner-heading-icon" size={34} /></div><div className="partner-welcome"><div className="partner-avatar">M</div><div><strong>Morrow Bakehouse</strong><span>Malviya Nagar · Partner preview</span></div><span className="partner-live"><span className="live-dot" /> Kitchen open</span></div><div className="partner-stats"><div><span>Tonight’s listings</span><strong>{listings.length}</strong></div><div><span>Ready for pickup</span><strong>02</strong></div><div><span>Good food rescued</span><strong>38 <small>bags</small></strong></div></div><div className="partner-section-head"><div><h2>Tonight’s listings</h2><p>Manage tonight’s good things from here.</p></div><button className="button button-dark" onClick={() => setShowForm(!showForm)}>{showForm ? <X size={16} /> : <Plus size={17} />}{showForm ? 'Close' : 'Add a listing'}</button></div>{showForm && <div className="partner-form"><div><label className="field-label">What’s in the bag?<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Tonight’s pastry box" /></label><label className="field-label">Rescue price (₹)<input value={price} onChange={(event) => setPrice(event.target.value)} type="number" min="19" placeholder="149" /></label></div><button className="button button-dark" disabled={!title.trim() || Number(price) < 19} onClick={addListing}>Publish in preview <ArrowRight size={16} /></button><p>Live in this browser preview only; real customers won’t see this.</p></div>}<div className="partner-table-wrap"><table className="partner-table"><thead><tr><th>Tonight’s good things</th><th>Rescue price</th><th>Left</th><th>Pickup</th><th>Status</th></tr></thead><tbody>{listings.slice(0, 5).map((item) => <tr key={item.id}><td><span className="partner-item-name">{item.title}</span><small>{item.type} · {item.area}</small></td><td><strong>{rupees(item.price)}</strong><del>{rupees(item.original)}</del></td><td>{item.left}</td><td>{item.time.replace('Pickup by ', '')}</td><td><span className="table-status"><span className="live-dot" /> Live</span></td></tr>)}</tbody></table></div><div className="partner-help"><div className="help-mark"><Leaf size={17} /></div><p><strong>Let nothing lovely go to waste.</strong><span>Surprise bags are pickup only. Make sure every listing is fresh and safe to enjoy.</span></p><ArrowUpRight size={17} /></div><p className="demo-note page-demo-note">Partner dashboard preview. Sign-in, inventory and live order updates are not connected yet.</p></section>
}

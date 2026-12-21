import { DM_Mono, Instrument_Serif } from 'next/font/google'
import './account.css'

const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-desk-serif' })
const mono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-desk-mono' })

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <div className={`desk ${serif.variable} ${mono.variable}`}>{children}</div>
}

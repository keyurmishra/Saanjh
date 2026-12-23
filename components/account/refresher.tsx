'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

// Brings in new orders, and pickups the shop has just marked, every 20 seconds while the page is on screen.
export function Refresher() {
  const router = useRouter()
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh()
    }, 20_000)
    return () => clearInterval(timer)
  }, [router])
  return null
}

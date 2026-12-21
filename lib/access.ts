import 'server-only'
import { notFound, redirect } from 'next/navigation'
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

export type AdminRole = 'super_admin' | 'operations' | 'support'
export type MyShop = {
  id: string
  name: string
  area: string
  status: 'pending' | 'approved' | 'suspended'
  role: 'owner' | 'staff'
}
export type Access = { phone: string; name: string | null; admin_role: AdminRole | null; shops: MyShop[] }

// Who is logged in and what they may open. Null when nobody is.
export const getAccess = cache(async (): Promise<Access | null> => {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) return null
  const { data: access, error } = await supabase.rpc('my_access')
  if (error) throw new Error(`my_access failed: ${error.message}`)
  return access as Access | null
})

export async function requireShop(shopId: string, ownerOnly = false) {
  const access = await getAccess()
  if (!access) redirect('/shop/login')
  const shop = access.shops.find((s) => s.id === shopId)
  if (!shop) notFound()
  if (ownerOnly && shop.role !== 'owner') redirect(`/shop/${shopId}`)
  return { access, shop }
}

export async function requireAdmin(...roles: AdminRole[]) {
  const access = await getAccess()
  if (!access?.admin_role) redirect('/admin/login')
  if (roles.length && !roles.includes(access.admin_role)) redirect('/admin')
  return { access, role: access.admin_role }
}

'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { normalizePhone, pickupTimes } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export type FormState = { error?: string; ok?: string; phone?: string }

const text = (form: FormData, key: string) => String(form.get(key) ?? '').trim()
const number = (form: FormData, key: string) => {
  const value = text(form, key)
  return value === '' ? null : Number(value)
}

// The database refuses bad or forbidden changes. P0001 is a message we wrote for people.
function explain(error: { code?: string; message: string }): string {
  if (error.code === 'P0001') return error.message
  if (['23514', '23502', '22P02', '22003'].includes(error.code ?? '')) return 'Please check the details and try again.'
  if (error.code === '42501') return 'You do not have access to do this.'
  console.error('Database error', error.code, error.message)
  return 'Something went wrong. Please try again.'
}

async function call(fn: string, args: Record<string, unknown>, ok: string): Promise<FormState> {
  const supabase = await createClient()
  const { error } = await supabase.rpc(fn, args)
  if (error) return { error: explain(error) }
  revalidatePath('/', 'layout')
  return { ok }
}

// ------------------------------------------------------------------ logging in

export async function sendCode(_: FormState, form: FormData): Promise<FormState> {
  const phone = normalizePhone(text(form, 'phone'))
  if (!phone) return { error: 'Enter a 10-digit Indian mobile number.' }
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithOtp({ phone: `+${phone}` })
  if (error) {
    if (error.status === 429) return { error: 'Please wait a minute before asking for another code.' }
    console.error('Could not send code', error.code, error.message)
    return { error: 'We could not send a code to that number. Please try again.' }
  }
  return { phone }
}

const safePath = (path: string) => (/^\/(tonight|orders)(\/[\w-]+)?$/.test(path) ? path : '/tonight')

export async function checkCode(_: FormState, form: FormData): Promise<FormState> {
  const phone = normalizePhone(text(form, 'phone'))
  const token = text(form, 'code')
  if (!phone) return { error: 'Please start again with your phone number.' }
  if (!/^\d{6}$/.test(token)) return { phone, error: 'Enter the 6-digit code.' }
  const supabase = await createClient()
  const { error } = await supabase.auth.verifyOtp({ phone: `+${phone}`, token, type: 'sms' })
  if (error) return { phone, error: 'That code is wrong or has expired.' }
  revalidatePath('/', 'layout')
  const door = text(form, 'door')
  redirect(door === 'shop' ? '/shop' : door === 'admin' ? '/admin' : safePath(text(form, 'next')))
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut({ scope: 'local' })
  revalidatePath('/', 'layout')
  redirect('/login')
}

// ------------------------------------------------------------------ customers

export async function reserve(_: FormState, form: FormData): Promise<FormState> {
  const result = await call('book_listing', {
    p_listing_id: text(form, 'listing'), p_qty: number(form, 'qty'), p_name: text(form, 'name'),
  }, 'Reserved.')
  if (result.error) return result
  redirect('/orders')
}
export async function cancelMyOrder(_: FormState, form: FormData) {
  return call('cancel_my_order', { p_order_id: text(form, 'order') }, 'Cancelled.')
}
export async function raiseComplaint(_: FormState, form: FormData) {
  return call('raise_complaint', { p_order_id: text(form, 'order'), p_message: text(form, 'message') },
    'Thank you. Our team will look into it.')
}

// ------------------------------------------------------------------ shops

export async function postListing(_: FormState, form: FormData): Promise<FormState> {
  if (!text(form, 'till')) return { error: 'Choose when pickup ends.' }
  const pickup = pickupTimes(text(form, 'from'), text(form, 'till'), new Date())
  if (!pickup) return { error: 'Check the pickup times. Pickup must end after it starts, within 8 hours.' }
  return call('post_listing', {
    p_bag_type_id: text(form, 'bag'), p_qty: number(form, 'qty'), p_pickup_from: pickup.from.toISOString(),
    p_pickup_till: pickup.till.toISOString(), p_food_is_safe: form.get('safe') === 'on',
  }, 'Listed. Customers can see it now.')
}

export async function changeListing(_: FormState, form: FormData): Promise<FormState> {
  const change = form.get('paused') !== null
    ? { paused: form.get('paused') === 'true' }
    : { qty_left: number(form, 'qty_left') }
  const supabase = await createClient()
  const { data, error } = await supabase.from('listings').update(change).eq('id', text(form, 'listing')).select('id')
  if (error?.code === '23514') return { error: 'That is more than you listed. Add a new listing instead.' }
  if (error) return { error: explain(error) }
  if (!data.length) return { error: 'You do not have access to do this.' }
  revalidatePath('/', 'layout')
  return { ok: 'Saved.' }
}

export async function markPickedUp(_: FormState, form: FormData) {
  return call('mark_picked_up', { p_order_id: text(form, 'order'), p_code: text(form, 'code') }, 'Handed over.')
}
export async function markNotCollected(_: FormState, form: FormData) {
  return call('mark_not_collected', { p_order_id: text(form, 'order') }, 'Marked as not collected.')
}

export async function saveBagType(_: FormState, form: FormData): Promise<FormState> {
  const id = text(form, 'id')
  const menuValue = number(form, 'menu_value') ?? 0
  const price = number(form, 'price') ?? 0
  if (price * 10 > menuValue * 7) return { error: 'The price must be at least 30% below the menu value.' }
  const bag = {
    title: text(form, 'title'), description: text(form, 'description'), veg: form.get('veg') === 'true',
    photo: text(form, 'photo') || null, menu_value: menuValue, price,
  }
  const supabase = await createClient()
  const { data, error } = id
    ? await supabase.from('bag_types').update({ ...bag, active: form.get('active') === 'on' }).eq('id', id).select('id')
    : await supabase.from('bag_types').insert({ ...bag, shop_id: text(form, 'shop') }).select('id')
  if (error) return { error: explain(error) }
  if (!data.length) return { error: 'You do not have access to do this.' }
  revalidatePath('/', 'layout')
  return { ok: 'Saved.' }
}

export async function addShopMember(_: FormState, form: FormData): Promise<FormState> {
  const phone = normalizePhone(text(form, 'phone'))
  if (!phone) return { error: 'Enter a 10-digit Indian mobile number.' }
  return call('add_shop_member', {
    p_shop_id: text(form, 'shop'), p_phone: phone, p_name: text(form, 'name'), p_role: text(form, 'role'),
  }, 'Added. They can log in with that phone number.')
}
export async function removeShopMember(_: FormState, form: FormData) {
  return call('remove_shop_member', { p_member_id: text(form, 'member') }, 'Removed.')
}
export async function saveBankDetails(_: FormState, form: FormData) {
  return call('save_bank_details', {
    p_shop_id: text(form, 'shop'), p_pan: text(form, 'pan').toUpperCase(), p_account_name: text(form, 'account_name'),
    p_account_number: text(form, 'account_number'), p_ifsc: text(form, 'ifsc').toUpperCase(),
  }, 'Saved. The Saanjh team will check it.')
}

// ------------------------------------------------------------------ admin team

export async function createShop(_: FormState, form: FormData): Promise<FormState> {
  const phone = normalizePhone(text(form, 'owner_phone'))
  if (!phone) return { error: 'Enter a 10-digit Indian mobile number for the owner.' }
  return call('admin_create_shop', {
    p_name: text(form, 'name'), p_type: text(form, 'type'), p_area: text(form, 'area'),
    p_address: text(form, 'address'), p_fssai_no: text(form, 'fssai_no'),
    p_owner_name: text(form, 'owner_name'), p_owner_phone: phone,
  }, 'Added. The owner can now log in and fill in PAN and bank details.')
}
export async function setShopStatus(_: FormState, form: FormData) {
  const status = text(form, 'status')
  return call('admin_set_shop_status', { p_shop_id: text(form, 'shop'), p_status: status, p_reason: text(form, 'reason') },
    status === 'approved' ? 'Approved.' : 'Suspended.')
}
export async function setCommission(_: FormState, form: FormData) {
  return call('admin_set_commission', { p_shop_id: text(form, 'shop'), p_rate: number(form, 'rate') },
    'Saved. New orders use this rate.')
}
export async function recordPayout(_: FormState, form: FormData) {
  return call('admin_record_payout', {
    p_shop_id: text(form, 'shop'), p_start: text(form, 'start'), p_end: text(form, 'end'),
    p_amount: number(form, 'amount'), p_reference: text(form, 'reference'),
  }, 'Recorded.')
}
export async function addAdmin(_: FormState, form: FormData): Promise<FormState> {
  const phone = normalizePhone(text(form, 'phone'))
  if (!phone) return { error: 'Enter a 10-digit Indian mobile number.' }
  return call('admin_add_admin', { p_phone: phone, p_name: text(form, 'name'), p_role: text(form, 'role') },
    'Added. They can log in with that phone number.')
}
export async function removeAdmin(_: FormState, form: FormData) {
  return call('admin_remove_admin', { p_admin_id: text(form, 'admin') }, 'Removed.')
}
export async function supportCancelOrder(_: FormState, form: FormData) {
  return call('admin_cancel_order', { p_order_id: text(form, 'order'), p_reason: text(form, 'reason') }, 'Cancelled.')
}
export async function resolveComplaint(_: FormState, form: FormData) {
  return call('admin_resolve_complaint', { p_complaint_id: text(form, 'complaint'), p_resolution: text(form, 'resolution') },
    'Settled.')
}

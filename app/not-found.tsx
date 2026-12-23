import AccountLayout from './(account)/layout'
import NotFound from './(account)/not-found'

// For addresses that match no page at all.
export default function RootNotFound() {
  return <AccountLayout><NotFound /></AccountLayout>
}

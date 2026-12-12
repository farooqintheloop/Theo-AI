export type SubscriptionStatus = 'inactive' | 'active' | 'past_due' | 'canceled'

export function isPaidAccess(status: string | undefined | null) {
  return status === 'active'
}

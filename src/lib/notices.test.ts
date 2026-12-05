import { describe, expect, it } from 'vitest'
import { noticeDay, noticeGroup, noticeText } from './notices'
import type { Notice } from '../features/house/house'

const n = (kind: Notice['kind'], data: Notice['data'] = {}): Notice => ({
  id: '1', kind, billId: 'b', choreId: null, fromId: 'x', createdAt: '2026-12-04T15:00:00Z', read: false, data,
})

describe('notices', () => {
  it('sorts kinds into Activity and Reminders', () => {
    expect(noticeGroup(n('share_sent'))).toBe('activity')
    expect(noticeGroup(n('member_left'))).toBe('activity')
    expect(noticeGroup(n('bill_reminder'))).toBe('reminders')
    expect(noticeGroup(n('chore_due'))).toBe('reminders')
  })

  it('writes each kind from my point of view', () => {
    expect(noticeText(n('share_sent', { title: 'Hydro', amount_cents: 4820 }), 'Ola', 'Home').body).toBe(
      'Ola sent $48.20 for Hydro. Confirm it once it arrives.',
    )
    expect(noticeText(n('provider_paid', { title: 'Rent', amount_cents: 320000 }), 'Bankole', 'Home').body).toBe(
      'Bankole paid $3,200 to the service provider for Rent.',
    )
    expect(noticeText(n('bill_due', { title: 'Hydro', amount_cents: 19280, due_date: '2026-12-06', is_payer: true }), null, 'Home').body).toBe(
      'Pay $192.80 to the service provider for Hydro by Dec 6.',
    )
    expect(noticeText(n('chore_added', { title: 'Dishes', assignee_name: 'Dave', due_date: '2026-12-07' }), 'Moyin', 'Home').body).toBe(
      'Moyin added Dishes for Dave, due Dec 7.',
    )
    // someone who left is named from the saved data
    expect(noticeText(n('member_left', { name: 'Dave' }), null, 'Maple House').body).toBe('Dave left Maple House.')
  })

  it('groups by day', () => {
    const now = new Date(2026, 11, 5, 9, 0)
    expect(noticeDay(new Date(2026, 11, 5, 1, 0).toISOString(), now)).toBe('Today')
    expect(noticeDay(new Date(2026, 11, 4, 23, 0).toISOString(), now)).toBe('Yesterday')
    expect(noticeDay(new Date(2026, 11, 1, 12, 0).toISOString(), now)).toBe('Earlier')
  })
})

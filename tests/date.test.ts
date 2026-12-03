import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, todayKey, weekStart, daysInMonth } from '../src/lib/date'

describe('India dates', () => {
  it('rolls over at midnight India time, not UTC', () => {
    expect(todayKey(new Date('2026-12-03T18:29:00Z'))).toBe('2026-12-03') // 23:59 IST
    expect(todayKey(new Date('2026-12-03T18:30:00Z'))).toBe('2026-12-04') // 00:00 IST
  })
  it('counts days to the deadline', () => {
    expect(daysBetween('2026-12-03', '2027-01-07')).toBe(35)
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
  it('weeks start on Monday', () => {
    expect(weekStart('2026-12-06')).toBe('2026-11-30') // Sunday
    expect(weekStart('2026-11-30')).toBe('2026-11-30')
  })
  it('knows month lengths', () => {
    expect(daysInMonth('2028-02')).toBe(29)
  })
})

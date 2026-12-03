export type FundTransactionType = 'CONTRIBUTION' | 'EXPENSE'
export type FundReminderFrequency = 'WEEKLY' | 'MONTHLY'

export interface FundMember {
  id: string
  displayName: string
}

export interface FundSummary {
  id: string
  name: string
  description: string | null
  targetVnd: number | null
  deadline: string | null
  balanceVnd: number
  transactionCount: number
  progressPercent: number | null
  createdAt: string
  createdBy: FundMember
}

export interface FundTransaction {
  id: string
  type: FundTransactionType
  amountVnd: number
  effectVnd: number
  category: string | null
  description: string | null
  occurredAt: string
  createdBy: FundMember
  isReversal: boolean
  hasReversal: boolean
  reversalOfId: string | null
  reversalReason: string | null
  shares: { memberOneVnd: number | null; memberTwoVnd: number | null } | null
}

export interface FundReminderSchedule {
  id: string
  version: number
  amountVnd: number
  frequency: FundReminderFrequency
  weekday: number | null
  dayOfMonth: number | null
  startsOn: string
  minutesAfterMidnight: number
  agreedMembers: Array<FundMember & { agreedAt: string }>
  pendingMembers: FundMember[]
  reminderActive: boolean
  nextReminderAt: string | null
}

export interface FundDetailResponse {
  fund: FundSummary & {
    contributionsVnd: number
    expensesVnd: number
  }
  members: FundMember[]
  period: { from: string | null; to: string | null }
  statistics: {
    contributionsVnd: number
    expensesVnd: number
    balanceChangeVnd: number
    contributors: Array<FundMember & { amountVnd: number }>
    categories: Array<{ category: string; amountVnd: number }>
    monthlyTrend: Array<{
      month: string
      contributionsVnd: number
      expensesVnd: number
    }>
  }
  schedule: FundReminderSchedule | null
  transactions: FundTransaction[]
}

export type CareMood = 'CALM' | 'HAPPY' | 'LOW' | 'IRRITABLE' | 'TIRED' | 'OTHER'
export type CareSymptom =
  | 'CRAMPS'
  | 'HEADACHE'
  | 'FATIGUE'
  | 'BLOATING'
  | 'TENDERNESS'
  | 'OTHER'

export interface LoveCareCycle {
  id: string
  isDemo: boolean
  periodStartDate: string
  periodEndDate: string | null
  createdAt: string
  updatedAt: string
}

export interface LoveCareNote {
  id: string
  isDemo: boolean
  date: string
  mood: CareMood | null
  symptoms: CareSymptom[]
  createdAt: string
  updatedAt: string
}

export interface CyclePrediction {
  available: boolean
  basedOnIntervals: number
  cycleLengthDays: number | null
  periodDurationDays: number | null
  expectedStart: string | null
  windowStart: string | null
  windowEnd: string | null
  expectedEnd: string | null
  daysUntilStart: number | null
}

export interface CarePhase {
  code: string
  label: string
  note: string
}

export interface LoveCareInsights {
  prediction: CyclePrediction
  phase: CarePhase | null
  reminder: {
    enabled: boolean
    daysBefore: number
    due: boolean
  }
}

export interface LoveCareSettings {
  shareSummary: boolean
  reminderEnabled: boolean
  reminderDaysBefore: number
  updatedAt: string
}

export interface SharedCareSummary {
  displayName: string
  nextPeriodWindow: {
    startsOn: string
    endsOn: string
  } | null
}

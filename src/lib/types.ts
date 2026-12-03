/** Every synced row has these. `dirty` is local only (1 = not yet sent to the server). */
export interface Row {
  id: string
  updated_at: string
  deleted: boolean
  dirty?: number
}

export interface Day extends Row {
  /** id is the India date, YYYY-MM-DD */
  apps_sent: number
  cs_steps: number
  exercise: boolean
  posted: boolean
}

export const STAGES = ['wishlist', 'applied', 'replied', 'interview', 'offer', 'rejected'] as const
export type Stage = (typeof STAGES)[number]
export const STAGE_LABEL: Record<Stage, string> = {
  wishlist: 'Wishlist',
  applied: 'Applied',
  replied: 'Replied',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
}

export interface Application extends Row {
  company: string
  role: string
  url: string
  stage: Stage
  closes_on: string | null
  applied_on: string | null
  replied_on: string | null
  interview_on: string | null
  offer_on: string | null
  rejected_on: string | null
}

export interface Step {
  id: string
  label: string
  done_on: string | null
}

export interface CaseStudy extends Row {
  title: string
  position: number
  steps: Step[]
}

export interface BigDay extends Row {
  date: string
  text: string
}

export interface Targets {
  apps_per_day: number
  steps_per_day: number
  posts_per_week: number
  apps_goal: number
  case_studies_goal: number
}

export interface Settings extends Row {
  name: string
  deadline: string
  targets: Targets
  last_export_at: string | null
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'me',
  name: 'Arpita',
  deadline: '2027-01-07',
  targets: { apps_per_day: 3, steps_per_day: 1, posts_per_week: 3, apps_goal: 90, case_studies_goal: 3 },
  last_export_at: null,
  // Oldest possible stamp, so a copy from the server always wins over these defaults.
  updated_at: '1970-01-01T00:00:00.000Z',
  deleted: false,
}

export const DEFAULT_STEPS = [
  'Pick the problem',
  'Research',
  'Define the problem',
  'Ideas and sketches',
  'Wireframes',
  'Test with users',
  'Final screens',
  'Write-up',
  'Portfolio visuals',
  'Publish',
]

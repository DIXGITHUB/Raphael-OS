export interface Toggle { id: string; on: boolean }
export type LuciusRoom = 'gimnasio' | 'pieza' | 'cocina' | 'jardin' | 'biblioteca' | 'estudio'
export type LuciusTone = 'tierno' | 'chileno' | 'motivador'
export type LuciusAccessory =
  | 'none' | 'mago' | 'corona' | 'gorra' | 'boina' | 'audifonos' | 'estrellas'
  | 'lentes' | 'lentes_sol' | 'banda' | 'bufanda' | 'humita' | 'capa'
export type LuciusHouseTheme = 'clasica' | 'nordica' | 'japon' | 'loft'
export interface LuciusDedication { id: string; text: string; date: string }
export interface LuciusState {
  tone: LuciusTone
  accessory: LuciusAccessory
  unlocked: LuciusAccessory[]
  houseTheme?: LuciusHouseTheme
  unlockedThemes?: LuciusHouseTheme[]
  spentCarrots: number
  snacksGiven: number
  hardDays: string[]
  muted: boolean
  roomNames: Partial<Record<LuciusRoom, string>>
  dedications: LuciusDedication[]
  challengeStart: string
}
export interface Settings {
  user_id: string; name: string; avatar: string | null; accent: string
  sections: Toggle[]; home_cards: Toggle[]
  lead_minutes: number; rest_seconds: number
  photo_start: string; photo_time: string; vlog_time: string
  money_categories: Partial<Record<MoneyKind, string[]>>
  lucius?: Partial<LuciusState>
}
export type Repeat = 'none' | 'daily' | 'days' | 'weekly'
export interface Task {
  id: string; user_id: string; title: string; note: string; date: string | null; time: string | null
  priority: number; repeat: Repeat; repeat_days: number[]; done_at: string | null; done_dates: string[]
  sort: number; created_at: string
}
export interface Habit {
  id: string; user_id: string; name: string; emoji: string; color: string; days: number[]; time: string | null
  goal_type: 'bool' | 'count'; goal_amount: number; unit: string; archived: boolean; sort: number; created_at: string
  room?: LuciusRoom; weekly_target?: number | null; special?: boolean; subtitle?: string
}
export interface HabitLog { id: string; user_id: string; habit_id: string; date: string; amount: number }
export interface Step { id: string; text: string; done: boolean }
export interface Goal {
  id: string; user_id: string; title: string; note: string; kind: 'month' | 'year' | 'long'; due: string | null
  measure: 'bool' | 'number' | 'steps'; target: number; current: number; unit: string; steps: Step[]
  done_at: string | null; sort: number; created_at: string
}
export type MoneyKind = 'income' | 'expense' | 'saving' | 'reinvest'
export interface Money { id: string; user_id: string; kind: MoneyKind; amount: number; date: string; category: string; note: string; saving_goal_id: string | null; created_at: string }
export interface SavingGoal { id: string; user_id: string; name: string; target: number; created_at: string }
export type BookStatus = 'want' | 'reading' | 'done'
export interface Book {
  id: string; user_id: string; title: string; author: string; pages: number
  current_page: number; status: BookStatus; rating: number | null; notes: string
  category: string; finished_at: string | null; created_at: string
}
export interface Note { id: string; user_id: string; title: string; body: string; date: string; tags: string[]; diary: boolean; mood: string | null; created_at: string; updated_at: string }

export interface Tables {
  ros_tasks: Task; ros_habits: Habit; ros_habit_logs: HabitLog; ros_goals: Goal; ros_money: Money; ros_saving_goals: SavingGoal
  ros_books: Book; ros_notes: Note
}
export type TableName = keyof Tables
export type Row<T extends TableName> = Tables[T]
export const TABLES: TableName[] = ['ros_tasks', 'ros_habits', 'ros_habit_logs', 'ros_goals', 'ros_money', 'ros_saving_goals', 'ros_books', 'ros_notes']
export type Data = { settings: Settings } & { [K in TableName]: Row<K>[] }

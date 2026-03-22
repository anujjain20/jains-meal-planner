// ============================================
// JAINS MEAL PLANNER — TypeScript Types
// ============================================

export type UserRole = 'admin' | 'member'
export type MealType = 'breakfast' | 'lunch' | 'dinner'
export type QuantityLevel = 'low' | 'medium' | 'high'
export type Difficulty = 'easy' | 'medium' | 'hard'
export type VegetableCategory = 'vegetable' | 'leafy' | 'root' | 'gourd' | 'legume' | 'spice' | 'other'

export interface User {
  id: string
  email: string
  name: string
  avatar_url?: string
  role: UserRole
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Invite {
  id: string
  email: string
  invited_by?: string
  token: string
  accepted: boolean
  expires_at: string
  created_at: string
}

export interface Vegetable {
  id: string
  name: string
  name_hindi?: string
  category: VegetableCategory
  created_at: string
}

export interface InventoryItem {
  id: string
  vegetable_id: string
  quantity: QuantityLevel
  expiry_date: string
  added_by?: string
  updated_by?: string
  notes?: string
  created_at: string
  updated_at: string
  // Joined
  vegetable?: Vegetable
  added_by_user?: User
  updated_by_user?: User
}

export interface Recipe {
  id: string
  name: string
  name_hindi?: string
  description?: string
  meal_types: MealType[]
  base_servings: number
  prep_time_minutes?: number
  cook_time_minutes?: number
  difficulty: Difficulty
  tags?: string[]
  image_url?: string
  created_at: string
  // Joined
  ingredients?: RecipeIngredient[]
}

export interface RecipeIngredient {
  id: string
  recipe_id: string
  vegetable_id?: string
  quantity_per_serving?: number
  unit?: string
  is_optional: boolean
  notes?: string
  // Joined
  vegetable?: Vegetable
}

export interface MealSlot {
  id: string
  slot_date: string
  meal_type: MealType
  finalized_recipe_id?: string
  finalized_at?: string
  total_attendees?: number
  created_at: string
  // Joined
  finalized_recipe?: Recipe
  options?: MealOption[]
  attendees?: number
  absent_users?: string[]
}

export interface MealOption {
  id: string
  slot_id: string
  recipe_id: string
  suggested_by_user_id?: string
  is_system_suggested: boolean
  suggestion_rank?: number
  has_expiring_ingredients: boolean
  has_missing_ingredients: boolean
  missing_ingredients?: string[]
  created_at: string
  // Joined
  recipe?: Recipe
  votes?: Vote[]
  vote_count?: number
}

export interface Vote {
  id: string
  slot_id: string
  option_id: string
  user_id: string
  voted_at: string
  updated_at: string
  // Joined
  user?: User
}

export interface Absence {
  id: string
  user_id: string
  slot_id: string
  marked_at: string
  // Joined
  user?: User
}

export interface WishlistItem {
  id: string
  user_id: string
  recipe_id: string
  priority: number
  note?: string
  is_fulfilled: boolean
  fulfilled_at?: string
  added_at: string
  // Joined
  recipe?: Recipe
  user?: User
}

export interface MealHistory {
  id: string
  slot_id?: string
  recipe_id?: string
  cooked_date: string
  meal_type: MealType
  headcount?: number
  notes?: string
  created_at: string
  // Joined
  recipe?: Recipe
}

// ============================================
// UI / App State Types
// ============================================

export interface DayCalendar {
  date: string
  slots: MealSlotWithDetails[]
}

export interface MealSlotWithDetails extends MealSlot {
  options: MealOptionWithDetails[]
  absences: Absence[]
  attending_count: number
  is_past: boolean
}

export interface MealOptionWithDetails extends MealOption {
  recipe: Recipe
  vote_count: number
  voters: User[]
  current_user_voted: boolean
}

export interface RecommendationResult {
  recipe: Recipe
  suggestion_rank: number
  score: number
  has_expiring_ingredients: boolean
  has_missing_ingredients: boolean
  missing_ingredients: string[]
  wishlist_count: number
}

export interface PortionResult {
  ingredient_name: string
  ingredient_hindi?: string
  quantity: number
  unit: string
}

// Analytics types
export interface MealFrequency {
  recipe_id: string
  recipe_name: string
  count: number
}

export interface VegetableUsage {
  vegetable_id: string
  vegetable_name: string
  count: number
}

export interface AttendanceHeatmap {
  user_id: string
  user_name: string
  breakfast: number
  lunch: number
  dinner: number
}

export interface MealCategoryBreakdown {
  category: string
  count: number
}

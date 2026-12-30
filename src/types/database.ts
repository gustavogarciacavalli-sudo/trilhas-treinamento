export type UserRole = "aluno" | "admin";

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Kit {
  id: string;
  slug: string;
  name: string;
  description: string;
  badge_label: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Trail {
  id: string;
  slug: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  order_index: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface KitTrail {
  kit_id: string;
  trail_id: string;
  created_at: string;
}

export interface Module {
  id: string;
  trail_id: string;
  title: string;
  description: string;
  thumbnail_url?: string | null;
  order_index: number;
  is_published?: boolean;
  created_at: string;
  updated_at: string;
}

export interface CourseQuiz {
  id: string;
  module_id: string;
  title: string;
  description: string;
  passing_score: number;
  is_active: boolean;
  lock_next_course: boolean;
  created_at: string;
  updated_at: string;
}

export interface QuizQuestion {
  id: string;
  quiz_id: string;
  prompt: string;
  options: string[];
  correct_option_index: number;
  order_index: number;
  created_at: string;
}

export interface StudentQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  order_index: number;
}

export interface StudentQuizData {
  id: string;
  module_id: string;
  title: string;
  description: string;
  passing_score: number;
  is_active: boolean;
  lock_next_course: boolean;
  questions: StudentQuizQuestion[];
  best_score: number | null;
  passed: boolean;
  attempts_count: number;
}

export interface QuizAttempt {
  id: string;
  user_id: string;
  quiz_id: string;
  answers: Record<string, number>;
  score_pct: number;
  correct_count: number;
  total_questions: number;
  passed: boolean;
  created_at: string;
}

export interface Lesson {
  id: string;
  module_id: string;
  title: string;
  description: string;
  youtube_id: string;
  order_index: number;
  duration_seconds: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserKit {
  id: string;
  user_id: string;
  kit_id: string;
  source: "code" | "admin" | "seed";
  activation_code_id: string | null;
  granted_by: string | null;
  granted_at: string;
}

export interface ActivationCode {
  id: string;
  code: string;
  kit_id: string;
  is_active: boolean;
  expires_at: string | null;
  redeemed_by: string | null;
  redeemed_at: string | null;
  created_by: string | null;
  created_at: string;
}

export interface LessonProgress {
  user_id: string;
  lesson_id: string;
  completed: boolean;
  completed_at: string;
  updated_at: string;
}

export interface GameScore {
  id: string;
  user_id: string;
  challenge_slug: string;
  score: number;
  time_seconds: number;
  moves_count: number;
  accuracy_pct: number;
  created_at: string;
}

export interface LeaderboardEntry {
  rank_position: number;
  user_id: string;
  display_name: string;
  best_game_score: number;
  completed_lessons: number;
  total_points: number;
}

export interface AccessAuditLog {
  id: string;
  actor_id: string | null;
  target_user_id: string | null;
  kit_id: string | null;
  action: "grant_kit" | "revoke_kit" | "code_redeem" | "role_change";
  details: Record<string, unknown>;
  created_at: string;
}

export interface LessonAttachment {
  id: string;
  lesson_id: string;
  title: string;
  file_url: string;
  file_type: string;
  created_at: string;
}

export interface LessonFeedback {
  user_id: string;
  lesson_id: string;
  helpful: boolean;
  comment: string;
  updated_at: string;
}

export interface CertificateRecord {
  id: string;
  user_id: string;
  trail_id: string;
  validation_code: string;
  student_name: string;
  trail_title: string;
  lesson_count: number;
  total_duration_seconds: number;
  issued_at: string;
}

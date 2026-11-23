export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      chapters: {
        Row: { id: string; subject: string; chapter_no: number; title: string; title_bn: string; created_at: string }
        Insert: { id?: string; subject: string; chapter_no: number; title: string; title_bn?: string; created_at?: string }
        Update: { id?: string; subject?: string; chapter_no?: number; title?: string; title_bn?: string; created_at?: string }
        Relationships: []
      }
      live_exams: {
        Row: { id: string; title: string; subject: string; duration_minutes: number; starts_at: string; ends_at: string; negative_mark: number; status: string; show_result: boolean; created_by: string; created_at: string }
        Insert: { id?: string; title: string; subject: string; duration_minutes: number; starts_at: string; ends_at: string; negative_mark?: number; status?: string; show_result?: boolean; created_by: string; created_at?: string }
        Update: { id?: string; title?: string; subject?: string; duration_minutes?: number; starts_at?: string; ends_at?: string; negative_mark?: number; status?: string; show_result?: boolean; created_by?: string; created_at?: string }
        Relationships: []
      }
      live_exam_questions: {
        Row: { id: string; exam_id: string; question_id: string; position: number; points: number }
        Insert: { id?: string; exam_id: string; question_id: string; position: number; points?: number }
        Update: { id?: string; exam_id?: string; question_id?: string; position?: number; points?: number }
        Relationships: []
      }
      live_exam_attempts: {
        Row: { id: string; exam_id: string; user_id: string; started_at: string; submitted_at: string | null; correct: number; incorrect: number; unanswered: number; score: number; total: number; details: Json }
        Insert: { id?: string; exam_id: string; user_id: string; started_at?: string; submitted_at?: string | null; correct?: number; incorrect?: number; unanswered?: number; score?: number; total?: number; details?: Json }
        Update: { id?: string; exam_id?: string; user_id?: string; started_at?: string; submitted_at?: string | null; correct?: number; incorrect?: number; unanswered?: number; score?: number; total?: number; details?: Json }
        Relationships: []
      }

      cq_questions: {
        Row: {
          created_at: string
          id: string
          parts: string[]
          stem: string
          subject: string
        }
        Insert: {
          created_at?: string
          id?: string
          parts?: string[]
          stem: string
          subject: string
        }
        Update: {
          created_at?: string
          id?: string
          parts?: string[]
          stem?: string
          subject?: string
        }
        Relationships: []
      }
      cq_submissions: {
        Row: {
          created_at: string
          file_paths: string[]
          id: string
          subject: string
          user_id: string
          status: string
          marks: number | null
          feedback: string
        }
        Insert: {
          created_at?: string
          file_paths: string[]
          id?: string
          subject: string
          user_id: string
          status?: string
          marks?: number | null
          feedback?: string
        }
        Update: {
          created_at?: string
          file_paths?: string[]
          id?: string
          subject?: string
          user_id?: string
          status?: string
          marks?: number | null
          feedback?: string
        }
        Relationships: []
      }
      exam_attempts: {
        Row: {
          correct: number
          created_at: string
          details: Json
          id: string
          incorrect: number
          subject: string
          total: number
          unanswered: number
          user_id: string
        }
        Insert: {
          correct: number
          created_at?: string
          details?: Json
          id?: string
          incorrect: number
          subject: string
          total: number
          unanswered: number
          user_id: string
        }
        Update: {
          correct?: number
          created_at?: string
          details?: Json
          id?: string
          incorrect?: number
          subject?: string
          total?: number
          unanswered?: number
          user_id?: string
        }
        Relationships: []
      }
      mcq_answers: {
        Row: {
          correct: number
          question_id: string
        }
        Insert: {
          correct: number
          question_id: string
        }
        Update: {
          correct?: number
          question_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mcq_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: true
            referencedRelation: "mcq_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      mcq_questions: {
        Row: {
          created_at: string
          id: string
          options: string[]
          question: string
          subject: string
          chapter_id: string | null
          explanation: string
          difficulty: string
        }
        Insert: {
          created_at?: string
          id?: string
          options: string[]
          question: string
          subject: string
          chapter_id?: string | null
          explanation?: string
          difficulty?: string
        }
        Update: {
          created_at?: string
          id?: string
          options?: string[]
          question?: string
          subject?: string
          chapter_id?: string | null
          explanation?: string
          difficulty?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          mobile: string
          school: string
          student_group: string
          student_id: string | null
        }
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          mobile?: string
          school?: string
          student_group?: string
          student_id?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          mobile?: string
          school?: string
          student_group?: string
          student_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_practice_answer: { Args: { _question_id: string; _picked: number }; Returns: Json }
      submit_practice_mcq: { Args: { _subject: string; _chapter_id: string | null; _question_ids: string[]; _answers: Json; _duration_seconds?: number }; Returns: string }
      save_live_exam_answers: { Args: { _attempt_id: string; _answers: Json }; Returns: string }
      start_live_exam: { Args: { _exam_id: string }; Returns: Json }
      submit_live_exam: { Args: { _attempt_id: string; _answers: Json }; Returns: string }
      get_live_exam_leaderboard: { Args: { _exam_id: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      submit_mcq: {
        Args: { _answers: Json; _subject: string }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "student"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "student"],
    },
  },
} as const

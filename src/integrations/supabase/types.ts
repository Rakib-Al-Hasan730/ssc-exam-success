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
        Row: {
          chapter_no: number
          created_at: string
          id: string
          subject: string
          title: string
          title_bn: string
        }
        Insert: {
          chapter_no: number
          created_at?: string
          id?: string
          subject: string
          title: string
          title_bn?: string
        }
        Update: {
          chapter_no?: number
          created_at?: string
          id?: string
          subject?: string
          title?: string
          title_bn?: string
        }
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
          set_name?: string
        }
        Relationships: []
      }
      cq_submissions: {
        Row: {
          created_at: string
          feedback: string
          file_paths: string[]
          id: string
          marks: number | null
          status: string
          subject: string
          user_id: string
        }
        Insert: {
          created_at?: string
          feedback?: string
          file_paths: string[]
          id?: string
          marks?: number | null
          status?: string
          subject: string
          user_id: string
        }
        Update: {
          created_at?: string
          feedback?: string
          file_paths?: string[]
          id?: string
          marks?: number | null
          status?: string
          subject?: string
          user_id?: string
        }
        Relationships: []
      }
      exam_attempts: {
        Row: {
          attempt_type: string
          chapter_id: string | null
          correct: number
          created_at: string
          details: Json
          duration_seconds: number
          id: string
          incorrect: number
          subject: string
          total: number
          unanswered: number
          user_id: string
        }
        Insert: {
          attempt_type?: string
          chapter_id?: string | null
          correct: number
          created_at?: string
          details?: Json
          duration_seconds?: number
          id?: string
          incorrect: number
          subject: string
          total: number
          unanswered: number
          user_id: string
        }
        Update: {
          attempt_type?: string
          chapter_id?: string | null
          correct?: number
          created_at?: string
          details?: Json
          duration_seconds?: number
          id?: string
          incorrect?: number
          subject?: string
          total?: number
          unanswered?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_attempts_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      live_exam_attempts: {
        Row: {
          answers: Json
          correct: number
          details: Json
          exam_id: string
          id: string
          incorrect: number
          score: number
          started_at: string
          submitted_at: string | null
          total: number
          unanswered: number
          user_id: string
        }
        Insert: {
          answers?: Json
          correct?: number
          details?: Json
          exam_id: string
          id?: string
          incorrect?: number
          score?: number
          started_at?: string
          submitted_at?: string | null
          total?: number
          unanswered?: number
          user_id: string
        }
        Update: {
          answers?: Json
          correct?: number
          details?: Json
          exam_id?: string
          id?: string
          incorrect?: number
          score?: number
          started_at?: string
          submitted_at?: string | null
          total?: number
          unanswered?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_exam_attempts_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "live_exams"
            referencedColumns: ["id"]
          },
        ]
      }
      live_exam_questions: {
        Row: {
          exam_id: string
          id: string
          points: number
          position: number
          question_id: string
        }
        Insert: {
          exam_id: string
          id?: string
          points?: number
          position: number
          question_id: string
        }
        Update: {
          exam_id?: string
          id?: string
          points?: number
          position?: number
          question_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_exam_questions_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "live_exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_exam_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "mcq_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      live_exams: {
        Row: {
          batch: string | null
          created_at: string
          created_by: string
          duration_minutes: number
          ends_at: string
          id: string
          mcq_duration_minutes: number
          negative_mark: number
          routine_event_id: string | null
          show_result: boolean
          starts_at: string
          status: string
          submission_grace_minutes: number
          subject: string
          title: string
          written_duration_minutes: number
        }
        Insert: {
          batch?: string | null
          created_at?: string
          created_by: string
          duration_minutes: number
          ends_at: string
          id?: string
          mcq_duration_minutes?: number
          negative_mark?: number
          routine_event_id?: string | null
          show_result?: boolean
          starts_at: string
          status?: string
          submission_grace_minutes?: number
          subject: string
          title: string
          written_duration_minutes?: number
        }
        Update: {
          batch?: string | null
          created_at?: string
          created_by?: string
          duration_minutes?: number
          ends_at?: string
          id?: string
          mcq_duration_minutes?: number
          negative_mark?: number
          routine_event_id?: string | null
          show_result?: boolean
          starts_at?: string
          status?: string
          submission_grace_minutes?: number
          subject?: string
          title?: string
          written_duration_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "live_exams_routine_event_id_fkey"
            columns: ["routine_event_id"]
            isOneToOne: false
            referencedRelation: "routine_events"
            referencedColumns: ["id"]
          },
        ]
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
          chapter_id: string | null
          created_at: string
          difficulty: string
          explanation: string
          id: string
          options: string[]
          question: string
          subject: string
          set_name: string
        }
        Insert: {
          chapter_id?: string | null
          created_at?: string
          difficulty?: string
          explanation?: string
          id?: string
          options: string[]
          question: string
          subject: string
          set_name?: string
        }
        Update: {
          chapter_id?: string | null
          created_at?: string
          difficulty?: string
          explanation?: string
          id?: string
          options?: string[]
          question?: string
          subject?: string
          set_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "mcq_questions_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          mobile: string
          school: string
          student_group: string
        }
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          mobile?: string
          school?: string
          student_group?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          mobile?: string
          school?: string
          student_group?: string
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
      check_practice_answer: {
        Args: { _picked: number; _question_id: string }
        Returns: Json
      }
      get_live_exam_attempt_review: { Args: { _attempt_id: string }; Returns: Json }
      get_live_exam_leaderboard: { Args: { _exam_id: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      save_live_exam_answers: {
        Args: { _answers: Json; _attempt_id: string }
        Returns: string
      }
      start_live_exam: { Args: { _exam_id: string }; Returns: Json }
      submit_live_exam: {
        Args: { _answers: Json; _attempt_id: string }
        Returns: string
      }
      submit_mcq: {
        Args: { _answers: Json; _subject: string }
        Returns: string
      }
      submit_practice_mcq: {
        Args: {
          _answers: Json
          _chapter_id: string
          _duration_seconds?: number
          _question_ids: string[]
          _subject: string
        }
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

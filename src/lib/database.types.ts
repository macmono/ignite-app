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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          actor_name: string | null
          at: string
          detail: string | null
          id: number
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_name?: string | null
          at?: string
          detail?: string | null
          id?: never
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_name?: string | null
          at?: string
          detail?: string | null
          id?: never
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      consents: {
        Row: {
          created_at: string
          id: string
          member_id: string
          received_on: string
          recorded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          member_id: string
          received_on: string
          recorded_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          member_id?: string
          received_on?: string
          recorded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consents_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consents_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      group_leaders: {
        Row: {
          group_id: string
          member_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          member_id: string
        }
        Update: {
          group_id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_leaders_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_leaders_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          archived_at: string | null
          created_at: string
          id: string
          name: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name: string
          sort?: number
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name?: string
          sort?: number
        }
        Relationships: []
      }
      join_attempts: {
        Row: {
          at: string
          id: number
          key_hash: string
          ok: boolean
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: never
          key_hash: string
          ok: boolean
        }
        Update: {
          at?: string
          id?: never
          key_hash?: string
          ok?: boolean
        }
        Relationships: []
      }
      join_codes: {
        Row: {
          code_hash: string
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          member_id: string
          purpose: Database["public"]["Enums"]["code_purpose"]
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          created_by?: string | null
          expires_at: string
          id?: string
          member_id: string
          purpose?: Database["public"]["Enums"]["code_purpose"]
          used_at?: string | null
        }
        Update: {
          code_hash?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          member_id?: string
          purpose?: Database["public"]["Enums"]["code_purpose"]
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "join_codes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "join_codes_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          age_band: Database["public"]["Enums"]["age_band"] | null
          auth_user_id: string | null
          avatar: string | null
          created_at: string
          created_by: string | null
          display_name: string | null
          first_name: string
          group_id: string | null
          id: string
          joined_at: string | null
          last_initial: string
          role: Database["public"]["Enums"]["member_role"]
          username: string | null
        }
        ComputedFields: never
        Insert: {
          age_band?: Database["public"]["Enums"]["age_band"] | null
          auth_user_id?: string | null
          avatar?: string | null
          created_at?: string
          created_by?: string | null
          display_name?: never
          first_name: string
          group_id?: string | null
          id?: string
          joined_at?: string | null
          last_initial: string
          role?: Database["public"]["Enums"]["member_role"]
          username?: string | null
        }
        Update: {
          age_band?: Database["public"]["Enums"]["age_band"] | null
          auth_user_id?: string | null
          avatar?: string | null
          created_at?: string
          created_by?: string | null
          display_name?: never
          first_name?: string
          group_id?: string | null
          id?: string
          joined_at?: string | null
          last_initial?: string
          role?: Database["public"]["Enums"]["member_role"]
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "members_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      passages: {
        Row: {
          fetched_at: string
          fums_token: string | null
          ref: string
          translation: string
          verses: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          fetched_at?: string
          fums_token?: string | null
          ref: string
          translation?: string
          verses: NonNullable<Json>
        }
        Update: {
          fetched_at?: string
          fums_token?: string | null
          ref?: string
          translation?: string
          verses?: NonNullable<Json>
        }
        Relationships: []
      }
      post_praying: {
        Row: {
          member_id: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          member_id: string
          post_id: string
        }
        Update: {
          member_id?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_praying_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_praying_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string
          body: string
          created_at: string
          group_id: string
          hidden_at: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          group_id: string
          hidden_at?: string | null
          id?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          group_id?: string
          hidden_at?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      prayer_praying: {
        Row: {
          member_id: string
          prayer_id: string
        }
        ComputedFields: never
        Insert: {
          member_id: string
          prayer_id: string
        }
        Update: {
          member_id?: string
          prayer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prayer_praying_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prayer_praying_prayer_id_fkey"
            columns: ["prayer_id"]
            isOneToOne: false
            referencedRelation: "prayer_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      prayer_replies: {
        Row: {
          author_id: string
          body: string
          created_at: string
          edited_at: string | null
          id: string
          prayer_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          edited_at?: string | null
          id?: string
          prayer_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          prayer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prayer_replies_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prayer_replies_prayer_id_fkey"
            columns: ["prayer_id"]
            isOneToOne: false
            referencedRelation: "prayer_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      prayer_requests: {
        Row: {
          audience: Database["public"]["Enums"]["prayer_audience"]
          author_id: string
          body: string
          created_at: string
          group_id: string
          hidden_at: string | null
          id: string
          status: Database["public"]["Enums"]["prayer_status"]
          status_changed_at: string
        }
        ComputedFields: never
        Insert: {
          audience?: Database["public"]["Enums"]["prayer_audience"]
          author_id: string
          body: string
          created_at?: string
          group_id: string
          hidden_at?: string | null
          id?: string
          status?: Database["public"]["Enums"]["prayer_status"]
          status_changed_at?: string
        }
        Update: {
          audience?: Database["public"]["Enums"]["prayer_audience"]
          author_id?: string
          body?: string
          created_at?: string
          group_id?: string
          hidden_at?: string | null
          id?: string
          status?: Database["public"]["Enums"]["prayer_status"]
          status_changed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prayer_requests_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prayer_requests_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      reading_days: {
        Row: {
          created_at: string
          day: string
          member_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          member_id: string
        }
        Update: {
          created_at?: string
          day?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reading_days_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      reading_plan: {
        Row: {
          challenge: string | null
          day: string
          passage_ref: string | null
          question: string | null
          talk: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          challenge?: string | null
          day: string
          passage_ref?: string | null
          question?: string | null
          talk?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          challenge?: string | null
          day?: string
          passage_ref?: string | null
          question?: string | null
          talk?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reading_plan_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      replies: {
        Row: {
          author_id: string
          body: string
          created_at: string
          hidden_at: string | null
          id: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          post_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "replies_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "replies_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision: Database["public"]["Enums"]["report_decision"] | null
          id: string
          note: string | null
          passed_at: string | null
          passed_by: string | null
          reason: Database["public"]["Enums"]["report_reason"]
          reporter_id: string | null
          reporter_name: string | null
          steps: string[] | null
          target_author_id: string | null
          target_author_name: string | null
          target_id: string
          target_snapshot: string | null
          target_type: Database["public"]["Enums"]["report_target"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision?: Database["public"]["Enums"]["report_decision"] | null
          id?: string
          note?: string | null
          passed_at?: string | null
          passed_by?: string | null
          reason: Database["public"]["Enums"]["report_reason"]
          reporter_id?: string | null
          reporter_name?: string | null
          steps?: string[] | null
          target_author_id?: string | null
          target_author_name?: string | null
          target_id: string
          target_snapshot?: string | null
          target_type: Database["public"]["Enums"]["report_target"]
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision?: Database["public"]["Enums"]["report_decision"] | null
          id?: string
          note?: string | null
          passed_at?: string | null
          passed_by?: string | null
          reason?: Database["public"]["Enums"]["report_reason"]
          reporter_id?: string | null
          reporter_name?: string | null
          steps?: string[] | null
          target_author_id?: string | null
          target_author_name?: string | null
          target_id?: string
          target_snapshot?: string | null
          target_type?: Database["public"]["Enums"]["report_target"]
        }
        Relationships: [
          {
            foreignKeyName: "reports_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_passed_by_fkey"
            columns: ["passed_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_target_author_id_fkey"
            columns: ["target_author_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      people: {
        Row: {
          avatar: string | null
          display_name: string | null
          group_id: string | null
          id: string | null
          role: Database["public"]["Enums"]["member_role"] | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      add_member: {
        Args: {
          p_age: Database["public"]["Enums"]["age_band"]
          p_consent_on: string
          p_first_name: string
          p_group: string
          p_last_initial: string
        }
        Returns: string
      }
      campfire_week: {
        Args: Record<PropertyKey, never>
        Returns: {
          group_id: string | null  // null for the Ignite row (hand-edited after gen types)
          group_name: string
          is_mine: boolean
          level: number
          sort: number
        }[]
      }
      create_group: { Args: { p_name: string }; Returns: string }
      create_member_code: {
        Args: {
          p_code_hash: string
          p_member: string
          p_purpose: Database["public"]["Enums"]["code_purpose"]
        }
        Returns: string
      }
      decide_reports: {
        Args: {
          p_decision: Database["public"]["Enums"]["report_decision"]
          p_note?: string
          p_steps?: string[]
          p_target_id: string
          p_target_type: Database["public"]["Enums"]["report_target"]
        }
        Returns: undefined
      }
      delete_my_account: { Args: Record<PropertyKey, never>; Returns: string }
      is_group_leader: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_leader: { Args: Record<PropertyKey, never>; Returns: boolean }
      join_code_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          expired: boolean
          expires_at: string
          member_id: string
        }[]
      }
      log_action: {
        Args: { p_action: string; p_detail: string }
        Returns: undefined
      }
      log_plan_change: { Args: { p_detail: string }; Returns: undefined }
      move_group: {
        Args: { p_direction: number; p_id: string }
        Returns: undefined
      }
      move_member: {
        Args: { p_group: string; p_member: string }
        Returns: undefined
      }
      my_consent_current: { Args: Record<PropertyKey, never>; Returns: boolean }
      my_group_id: { Args: Record<PropertyKey, never>; Returns: string }
      my_member_id: { Args: Record<PropertyKey, never>; Returns: string }
      peek_code: {
        Args: { p_code_hash: string }
        Returns: {
          display_name: string
          group_name: string
          member_id: string
          purpose: Database["public"]["Enums"]["code_purpose"]
          state: string
        }[]
      }
      redeem_join_code: {
        Args: { p_auth_user: string; p_code_hash: string; p_username: string }
        Returns: string
      }
      redeem_reset_code: {
        Args: { p_code_hash: string; p_username: string }
        Returns: string
      }
      rename_group: {
        Args: { p_id: string; p_name: string }
        Returns: undefined
      }
      restore_group: { Args: { p_id: string }; Returns: undefined }
      retire_group: { Args: { p_id: string }; Returns: undefined }
      review_prayer: {
        Args: { p_id: string; p_to_all: boolean }
        Returns: undefined
      }
      run_retention: { Args: Record<PropertyKey, never>; Returns: undefined }
      set_group_leaders: {
        Args: { p_group: string; p_leaders: string[] }
        Returns: undefined
      }
      set_my_avatar: { Args: { p_avatar: string }; Returns: undefined }
      today_sydney: { Args: Record<PropertyKey, never>; Returns: string }
    }
    Enums: {
      age_band: "12-14" | "15-18"
      code_purpose: "join" | "reset"
      member_role: "youth" | "leader" | "group_leader"
      prayer_audience: "group" | "leaders" | "all"
      prayer_status: "waiting" | "active" | "answered" | "archived"
      report_decision: "restored" | "removed" | "closed" | "passed"
      report_reason: "unkind" | "spam" | "worried"
      report_target: "post" | "reply" | "prayer"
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
      age_band: ["12-14", "15-18"],
      code_purpose: ["join", "reset"],
      member_role: ["youth", "leader", "group_leader"],
      prayer_audience: ["group", "leaders", "all"],
      prayer_status: ["waiting", "active", "answered", "archived"],
      report_decision: ["restored", "removed", "closed", "passed"],
      report_reason: ["unkind", "spam", "worried"],
      report_target: ["post", "reply", "prayer"],
    },
  },
} as const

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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      allowed_signups: {
        Row: {
          created_at: string
          email: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          note?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          note?: string | null
        }
        Relationships: []
      }
      bill_shares: {
        Row: {
          amount_cents: number
          bill_id: string
          created_at: string
          marked_by: string | null
          paid_at: string | null
          receipt_path: string | null
          sent_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          bill_id: string
          created_at?: string
          marked_by?: string | null
          paid_at?: string | null
          receipt_path?: string | null
          sent_at?: string | null
          user_id: string
        }
        Update: {
          amount_cents?: number
          bill_id?: string
          created_at?: string
          marked_by?: string | null
          paid_at?: string | null
          receipt_path?: string | null
          sent_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bill_shares_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bill_shares_marked_by_fkey"
            columns: ["marked_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bill_shares_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bills: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          due_date: string
          emoji: string | null
          household_id: string
          id: string
          name: string
          payer_id: string | null
          recurrence: string
          series_id: string | null
          split_mode: string
          total_cents: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          created_by?: string | null
          due_date: string
          emoji?: string | null
          household_id: string
          id?: string
          name: string
          payer_id?: string | null
          recurrence?: string
          series_id?: string | null
          split_mode?: string
          total_cents: number
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          due_date?: string
          emoji?: string | null
          household_id?: string
          id?: string
          name?: string
          payer_id?: string | null
          recurrence?: string
          series_id?: string | null
          split_mode?: string
          total_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "bills_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bills_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bills_payer_id_fkey"
            columns: ["payer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chores: {
        Row: {
          assignee_id: string | null
          created_at: string
          created_by: string | null
          done_at: string | null
          done_by: string | null
          due_date: string
          emoji: string | null
          household_id: string
          id: string
          previous_id: string | null
          recurrence: string
          title: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          created_at?: string
          created_by?: string | null
          done_at?: string | null
          done_by?: string | null
          due_date: string
          emoji?: string | null
          household_id: string
          id?: string
          previous_id?: string | null
          recurrence?: string
          title: string
        }
        Update: {
          assignee_id?: string | null
          created_at?: string
          created_by?: string | null
          done_at?: string | null
          done_by?: string | null
          due_date?: string
          emoji?: string | null
          household_id?: string
          id?: string
          previous_id?: string | null
          recurrence?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "chores_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chores_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chores_done_by_fkey"
            columns: ["done_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chores_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chores_previous_id_fkey"
            columns: ["previous_id"]
            isOneToOne: true
            referencedRelation: "chores"
            referencedColumns: ["id"]
          },
        ]
      }
      email_tokens: {
        Row: {
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          token?: string
          user_id: string
        }
        Update: {
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      household_members: {
        Row: {
          household_id: string
          joined_at: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          household_id: string
          joined_at?: string
          role?: string
          user_id: string
        }
        Update: {
          household_id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_members_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      households: {
        Row: {
          created_at: string
          created_by: string | null
          currency: string
          id: string
          name: string
          timezone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          name: string
          timezone?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          name?: string
          timezone?: string
        }
        Relationships: [
          {
            foreignKeyName: "households_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invites: {
        Row: {
          created_at: string
          created_by: string | null
          email: string | null
          expires_at: string
          household_id: string
          id: string
          kind: string
          max_uses: number
          revoked_at: string | null
          token: string
          uses: number
          invite_status: string | null
        }
        ComputedFields: "invite_status"
        Insert: {
          created_at?: string
          created_by?: string | null
          email?: string | null
          expires_at: string
          household_id: string
          id?: string
          kind: string
          max_uses: number
          revoked_at?: string | null
          token: string
          uses?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string | null
          expires_at?: string
          household_id?: string
          id?: string
          kind?: string
          max_uses?: number
          revoked_at?: string | null
          token?: string
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: "invites_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      join_requests: {
        Row: {
          acknowledged_at: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          household_id: string
          id: string
          invite_id: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          household_id: string
          id?: string
          invite_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          acknowledged_at?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          household_id?: string
          id?: string
          invite_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "join_requests_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "join_requests_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "join_requests_invite_id_fkey"
            columns: ["invite_id"]
            isOneToOne: false
            referencedRelation: "invites"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "join_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          bill_id: string | null
          chore_id: string | null
          created_at: string
          data: NonNullable<Json>
          from_user: string | null
          household_id: string
          id: string
          kind: string
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bill_id?: string | null
          chore_id?: string | null
          created_at?: string
          data?: NonNullable<Json>
          from_user?: string | null
          household_id: string
          id?: string
          kind: string
          read_at?: string | null
          user_id: string
        }
        Update: {
          bill_id?: string | null
          chore_id?: string | null
          created_at?: string
          data?: NonNullable<Json>
          from_user?: string | null
          household_id?: string
          id?: string
          kind?: string
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_chore_id_fkey"
            columns: ["chore_id"]
            isOneToOne: false
            referencedRelation: "chores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_from_user_fkey"
            columns: ["from_user"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_hue: number
          bank_name: string | null
          created_at: string
          display_name: string | null
          etransfer: string | null
          etransfer_email: string | null
          full_name: string | null
          id: string
          notify_bills: boolean
          notify_chores: boolean
          notify_enabled: boolean
          phone: string | null
          privacy_accepted_at: string | null
          theme: string
        }
        ComputedFields: never
        Insert: {
          avatar_hue?: number
          bank_name?: string | null
          created_at?: string
          display_name?: string | null
          etransfer?: string | null
          etransfer_email?: string | null
          full_name?: string | null
          id: string
          notify_bills?: boolean
          notify_chores?: boolean
          notify_enabled?: boolean
          phone?: string | null
          privacy_accepted_at?: string | null
          theme?: string
        }
        Update: {
          avatar_hue?: number
          bank_name?: string | null
          created_at?: string
          display_name?: string | null
          etransfer?: string | null
          etransfer_email?: string | null
          full_name?: string | null
          id?: string
          notify_bills?: boolean
          notify_chores?: boolean
          notify_enabled?: boolean
          phone?: string | null
          privacy_accepted_at?: string | null
          theme?: string
        }
        Relationships: []
      }
      reminders_sent: {
        Row: {
          created_at: string
          entity_id: string
          id: string
          kind: string
          sent_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id: string
          id?: string
          kind: string
          sent_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          entity_id?: string
          id?: string
          kind?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminders_sent_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      acknowledge_join_request: {
        Args: { p_request: string }
        Returns: undefined
      }
      add_due_notifications: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      attach_receipt: {
        Args: { p_bill: string; p_path: string }
        Returns: undefined
      }
      bill_people: { Args: { b: string }; Returns: string[] }
      can_listen: { Args: { p_topic: string }; Returns: boolean }
      can_read_receipt: { Args: { p_name: string }; Returns: boolean }
      can_upload_receipt: { Args: { p_name: string }; Returns: boolean }
      cancel_join_request: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      claim_due_emails: { Args: { p_limit?: number }; Returns: Json }
      complete_chore: { Args: { p_chore: string }; Returns: undefined }
      compute_shares: {
        Args: {
          p_amounts: Json
          p_mode: string
          p_people: string[]
          p_total: number
        }
        Returns: {
          amount_cents: number
          user_id: string
        }[]
      }
      create_bill: {
        Args: {
          p_amounts?: Json
          p_category: string
          p_due_date: string
          p_emoji: string
          p_household: string
          p_name: string
          p_payer: string
          p_recurrence?: string
          p_split_mode?: string
          p_total_cents: number
        }
        Returns: string
      }
      create_chore: {
        Args: {
          p_assignee: string
          p_due_date: string
          p_emoji: string
          p_household: string
          p_recurrence?: string
          p_title: string
        }
        Returns: string
      }
      create_email_invite: { Args: { p_email: string }; Returns: Json }
      create_household: {
        Args: { p_name: string; p_timezone?: string }
        Returns: string
      }
      decide_join_request: {
        Args: { p_approve: boolean; p_request: string }
        Returns: string
      }
      delete_bill: { Args: { p_bill: string }; Returns: undefined }
      delete_chore: { Args: { p_chore: string }; Returns: undefined }
      email_has_invite: { Args: { p_email: string }; Returns: boolean }
      email_worker_ok: { Args: { p_secret: string }; Returns: boolean }
      generate_invite_token: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_invite_link: { Args: { p_household: string }; Returns: string }
      hook_before_user_created: { Args: { event: Json }; Returns: Json }
      household_today: { Args: { h: string }; Returns: string }
      invite_status: {
        Args: {
          inv: Omit<
            Database["public"]["Tables"]["invites"]["Row"],
            Database["public"]["Tables"]["invites"]["ComputedFields"]
          >
        }
        Returns: string
      }
      is_member: { Args: { h: string }; Returns: boolean }
      is_owner: { Args: { h: string }; Returns: boolean }
      kick_email_worker: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      leave_household: { Args: { p_new_admin?: string }; Returns: undefined }
      list_join_requests: {
        Args: { p_household: string }
        Returns: {
          avatar_hue: number
          created_at: string
          display_name: string
          email: string
          id: string
          user_id: string
        }[]
      }
      mark_notification_read: { Args: { p_id: string }; Returns: undefined }
      mark_notifications_read: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      mark_share_sent: {
        Args: { p_bill: string; p_sent: boolean }
        Returns: undefined
      }
      member_ids: { Args: { p_household: string }; Returns: string[] }
      member_order: { Args: { h: string }; Returns: string[] }
      my_join_request: { Args: Record<PropertyKey, never>; Returns: Json }
      new_link_invite: { Args: { creator: string; h: string }; Returns: string }
      notify: {
        Args: {
          p_bill: string
          p_chore: string
          p_data: Json
          p_from: string
          p_household: string
          p_kind: string
          p_users: string[]
        }
        Returns: undefined
      }
      preview_invite: { Args: { p_token: string }; Returns: Json }
      receipt_path_parts: {
        Args: { p_name: string }
        Returns: Record<string, unknown>
      }
      release_emails: { Args: { p_ids: string[] }; Returns: undefined }
      remove_member: {
        Args: { p_household: string; p_user: string }
        Returns: undefined
      }
      reopen_chore: { Args: { p_chore: string }; Returns: undefined }
      request_to_join: { Args: { p_token: string }; Returns: string }
      reset_invite_link: { Args: { p_household: string }; Returns: string }
      roll_all_recurring_bills: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      roll_household_bills: { Args: { p_household: string }; Returns: number }
      roll_recurring_bills: { Args: { p_household: string }; Returns: number }
      send_bill_reminder: {
        Args: { p_bill: string; p_user?: string }
        Returns: number
      }
      set_share_paid: {
        Args: { p_bill: string; p_paid: boolean; p_user: string }
        Returns: undefined
      }
      shares_household: { Args: { other: string }; Returns: boolean }
      unsubscribe_email: { Args: { p_token: string }; Returns: boolean }
      update_bill_settings: {
        Args: { p_bill: string; p_payer: string; p_recurrence: string }
        Returns: undefined
      }
      update_bill_split: {
        Args: { p_amounts?: Json; p_bill: string; p_split_mode: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const

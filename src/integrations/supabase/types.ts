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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      activity_history: {
        Row: {
          action: string
          category: string
          created_at: string | null
          day: string | null
          description: string
          details: string[]
          id: string
          metadata: Json | null
          user_id: string
        }
        Insert: {
          action: string
          category: string
          created_at?: string | null
          day?: string | null
          description: string
          details?: string[]
          id?: string
          metadata?: Json | null
          user_id: string
        }
        Update: {
          action?: string
          category?: string
          created_at?: string | null
          day?: string | null
          description?: string
          details?: string[]
          id?: string
          metadata?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      bank_accounts: {
        Row: {
          account_number_last_four: string
          account_type: string
          bank_name: string
          created_at: string | null
          id: string
          is_primary: boolean | null
          is_verified: boolean | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          account_number_last_four: string
          account_type: string
          bank_name: string
          created_at?: string | null
          id?: string
          is_primary?: boolean | null
          is_verified?: boolean | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          account_number_last_four?: string
          account_type?: string
          bank_name?: string
          created_at?: string | null
          id?: string
          is_primary?: boolean | null
          is_verified?: boolean | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      alerts: {
        Row: {
          created_at: string
          data: Json
          id: string
          item: string
          kind: string
          read_at: string | null
          user_id: string
        }
        Insert: never
        Update: { read_at?: string | null }
        Relationships: []
      }
      debt_plans: {
        Row: {
          extra_payment: number
          strategy: string
          updated_at: string
          user_id: string
        }
        Insert: {
          extra_payment?: number
          strategy: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          extra_payment?: number
          strategy?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      debts: {
        Row: {
          balance: number
          created_at: string | null
          due_date: string | null
          due_day: number | null
          id: string
          interest_rate: number
          minimum_payment: number | null
          name: string
          type: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          balance: number
          created_at?: string | null
          due_date?: string | null
          due_day?: number | null
          id?: string
          interest_rate: number
          minimum_payment?: number | null
          name: string
          type: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string | null
          due_date?: string | null
          due_day?: number | null
          id?: string
          interest_rate?: number
          minimum_payment?: number | null
          name?: string
          type?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      emergency_contacts: {
        Row: {
          created_at: string | null
          email: string | null
          id: string
          is_primary: boolean | null
          name: string
          phone: string
          relationship: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string
          is_primary?: boolean | null
          name: string
          phone: string
          relationship: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string
          is_primary?: boolean | null
          name?: string
          phone?: string
          relationship?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      financial_goals: {
        Row: {
          category: string | null
          created_at: string | null
          current_amount: number | null
          id: string
          name: string
          target_amount: number
          target_date: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          current_amount?: number | null
          id?: string
          name: string
          target_amount: number
          target_date?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          category?: string | null
          created_at?: string | null
          current_amount?: number | null
          id?: string
          name?: string
          target_amount?: number
          target_date?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      goal_question_answers: {
        Row: {
          hidden_until: string | null
          question_key: string
          updated_at: string
          user_id: string
        }
        Insert: {
          hidden_until?: string | null
          question_key: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          hidden_until?: string | null
          question_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      investments: {
        Row: {
          created_at: string | null
          current_price: number
          id: string
          name: string
          purchase_date: string | null
          purchase_price: number | null
          shares: number
          symbol: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          current_price: number
          id?: string
          name: string
          purchase_date?: string | null
          purchase_price?: number | null
          shares: number
          symbol: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          current_price?: number
          id?: string
          name?: string
          purchase_date?: string | null
          purchase_price?: number | null
          shares?: number
          symbol?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      investment_plans: {
        Row: {
          amount: number
          created_at: string
          frequency: string
          id: string
          risk_profile: string
          selected_options: Json
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          frequency: string
          id?: string
          risk_profile: string
          selected_options: Json
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          frequency?: string
          id?: string
          risk_profile?: string
          selected_options?: Json
          user_id?: string
        }
        Relationships: []
      }
      login_sessions: {
        Row: {
          created_at: string | null
          device_info: string | null
          id: string
          ip_address: string | null
          is_current: boolean | null
          last_active: string | null
          location: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          device_info?: string | null
          id?: string
          ip_address?: string | null
          is_current?: boolean | null
          last_active?: string | null
          location?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          device_info?: string | null
          id?: string
          ip_address?: string | null
          is_current?: boolean | null
          last_active?: string | null
          location?: string | null
          user_id?: string
        }
        Relationships: []
      }
      market_news: {
        Row: {
          article_url: string
          fetched_at: string
          id: string
          published_at: string | null
          publisher: string | null
          source: string
          summary: string | null
          symbol: string | null
          title: string
        }
        Insert: {
          article_url: string
          fetched_at?: string
          id?: string
          published_at?: string | null
          publisher?: string | null
          source: string
          summary?: string | null
          symbol?: string | null
          title: string
        }
        Update: {
          article_url?: string
          fetched_at?: string
          id?: string
          published_at?: string | null
          publisher?: string | null
          source?: string
          summary?: string | null
          symbol?: string | null
          title?: string
        }
        Relationships: []
      }
      investment_trades: {
        Row: {
          charges: number
          created_at: string
          id: string
          investment_id: string
          note: string | null
          price: number
          side: string
          trade_date: string
          units: number
          updated_at: string
          user_id: string
        }
        Insert: {
          charges?: number
          created_at?: string
          id?: string
          investment_id: string
          note?: string | null
          price: number
          side: string
          trade_date: string
          units: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          charges?: number
          note?: string | null
          price?: number
          side?: string
          trade_date?: string
          units?: number
        }
        Relationships: []
      }
      market_news_digest: {
        Row: {
          generated_at: string
          headlines: Json
          id: number
          summary: string
        }
        Insert: {
          generated_at?: string
          headlines?: Json
          id?: number
          summary: string
        }
        Update: {
          generated_at?: string
          headlines?: Json
          id?: number
          summary?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          created_at: string | null
          debt_reminders: boolean | null
          email_frequency: string | null
          id: string
          investment_changes: boolean | null
          market_updates: boolean | null
          newsletters: boolean | null
          push_frequency: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          debt_reminders?: boolean | null
          email_frequency?: string | null
          id?: string
          investment_changes?: boolean | null
          market_updates?: boolean | null
          newsletters?: boolean | null
          push_frequency?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          debt_reminders?: boolean | null
          email_frequency?: string | null
          id?: string
          investment_changes?: boolean | null
          market_updates?: boolean | null
          newsletters?: boolean | null
          push_frequency?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      nse_snapshots: {
        Row: {
          as_of: string | null
          data: Json
          key: string
          updated_at: string
        }
        Insert: {
          as_of?: string | null
          data: Json
          key: string
          updated_at?: string
        }
        Update: {
          as_of?: string | null
          data?: Json
          key?: string
          updated_at?: string
        }
        Relationships: []
      }
      portfolio_daily_snapshots: {
        Row: {
          holdings: number
          invested_inr: number
          saved_at: string
          snapshot_date: string
          user_id: string
          value_inr: number
        }
        Insert: {
          holdings: number
          invested_inr: number
          saved_at?: string
          snapshot_date: string
          user_id: string
          value_inr: number
        }
        Update: {
          holdings?: number
          invested_inr?: number
          saved_at?: string
          snapshot_date?: string
          user_id?: string
          value_inr?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          country: string | null
          created_at: string | null
          currency: string | null
          email: string | null
          id: string
          name: string | null
          risk_profile: string | null
          subscription_status: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          country?: string | null
          created_at?: string | null
          currency?: string | null
          email?: string | null
          id?: string
          name?: string | null
          risk_profile?: string | null
          subscription_status?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          country?: string | null
          created_at?: string | null
          currency?: string | null
          email?: string | null
          id?: string
          name?: string | null
          risk_profile?: string | null
          subscription_status?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          created_at: string | null
          currency: string | null
          dashboard_show_calculator: boolean | null
          dashboard_show_debt: boolean | null
          dashboard_show_investment: boolean | null
          dashboard_show_news: boolean | null
          id: string
          language: string | null
          privacy_allow_data_collection: boolean | null
          privacy_allow_marketing: boolean | null
          privacy_show_activity_history: boolean | null
          theme: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          currency?: string | null
          dashboard_show_calculator?: boolean | null
          dashboard_show_debt?: boolean | null
          dashboard_show_investment?: boolean | null
          dashboard_show_news?: boolean | null
          id?: string
          language?: string | null
          privacy_allow_data_collection?: boolean | null
          privacy_allow_marketing?: boolean | null
          privacy_show_activity_history?: boolean | null
          theme?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          currency?: string | null
          dashboard_show_calculator?: boolean | null
          dashboard_show_debt?: boolean | null
          dashboard_show_investment?: boolean | null
          dashboard_show_news?: boolean | null
          id?: string
          language?: string | null
          privacy_allow_data_collection?: boolean | null
          privacy_allow_marketing?: boolean | null
          privacy_show_activity_history?: boolean | null
          theme?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      search_listed_stocks: {
        Args: { p_query: string }
        Returns: { quote_symbol: string; company_name: string; exchange: string; kind: string }[]
      }
      search_mutual_funds: {
        Args: { p_query: string }
        Returns: { code: string; name: string }[]
      }
      list_my_sessions: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          signed_in_at: string
          last_active: string
          user_agent: string | null
          is_current: boolean
        }[]
      }
      end_my_session: {
        Args: { p_session_id: string }
        Returns: boolean
      }
      log_activity: {
        Args: {
          p_action: string
          p_category: string
          p_description: string
          p_metadata?: Json
          p_user_id: string
        }
        Returns: string
      }
      check_rate_limit: {
        Args: {
          p_endpoint: string
          p_max_requests: number
          p_user_id: string
          p_window_seconds: number
        }
        Returns: boolean
      }
      check_system_rate_limit: {
        Args: {
          p_endpoint: string
          p_max_requests: number
          p_window_seconds: number
        }
        Returns: boolean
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          id: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      commission_rules: {
        Row: {
          category_id: string | null
          created_at: string
          id: string
          is_active: boolean
          margin_percent: number
          updated_at: string
          urgency: Database["public"]["Enums"]["urgency_level"] | null
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          margin_percent?: number
          updated_at?: string
          urgency?: Database["public"]["Enums"]["urgency_level"] | null
        }
        Update: {
          category_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          margin_percent?: number
          updated_at?: string
          urgency?: Database["public"]["Enums"]["urgency_level"] | null
        }
        Relationships: [
          {
            foreignKeyName: "commission_rules_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      device_models: {
        Row: {
          brand: string
          created_at: string
          id: string
          model_name: string
          release_year: number | null
        }
        Insert: {
          brand: string
          created_at?: string
          id?: string
          model_name: string
          release_year?: number | null
        }
        Update: {
          brand?: string
          created_at?: string
          id?: string
          model_name?: string
          release_year?: number | null
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          channel: Database["public"]["Enums"]["message_channel"]
          created_at: string
          direction: string
          from_label: string | null
          id: string
          order_id: string | null
          raw: Json | null
          request_id: string | null
          to_label: string | null
        }
        Insert: {
          body: string
          channel: Database["public"]["Enums"]["message_channel"]
          created_at?: string
          direction: string
          from_label?: string | null
          id?: string
          order_id?: string | null
          raw?: Json | null
          request_id?: string | null
          to_label?: string | null
        }
        Update: {
          body?: string
          channel?: Database["public"]["Enums"]["message_channel"]
          created_at?: string
          direction?: string
          from_label?: string | null
          id?: string
          order_id?: string | null
          raw?: Json | null
          request_id?: string | null
          to_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_events: {
        Row: {
          changed_by: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["order_status"] | null
          id: string
          note: string | null
          order_id: string
          to_status: Database["public"]["Enums"]["order_status"]
        }
        Insert: {
          changed_by?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: string
          note?: string | null
          order_id: string
          to_status: Database["public"]["Enums"]["order_status"]
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: string
          note?: string | null
          order_id?: string
          to_status?: Database["public"]["Enums"]["order_status"]
        }
        Relationships: [
          {
            foreignKeyName: "order_status_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          buyer_id: string
          buyer_price: number
          courier_info: string | null
          created_at: string
          delivered_at: string | null
          id: string
          margin_amount: number
          order_number: string
          payment_confirmed_at: string | null
          payment_method: string | null
          payment_reference: string | null
          promised_delivery_at: string | null
          quote_id: string
          request_id: string
          status: Database["public"]["Enums"]["order_status"]
          supplier_id: string
          supplier_price: number
          updated_at: string
        }
        Insert: {
          buyer_id: string
          buyer_price: number
          courier_info?: string | null
          created_at?: string
          delivered_at?: string | null
          id?: string
          margin_amount: number
          order_number: string
          payment_confirmed_at?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          promised_delivery_at?: string | null
          quote_id: string
          request_id: string
          status?: Database["public"]["Enums"]["order_status"]
          supplier_id: string
          supplier_price: number
          updated_at?: string
        }
        Update: {
          buyer_id?: string
          buyer_price?: number
          courier_info?: string | null
          created_at?: string
          delivered_at?: string | null
          id?: string
          margin_amount?: number
          order_number?: string
          payment_confirmed_at?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          promised_delivery_at?: string | null
          quote_id?: string
          request_id?: string
          status?: Database["public"]["Enums"]["order_status"]
          supplier_id?: string
          supplier_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: true
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      part_compatibility: {
        Row: {
          device_model_id: string
          id: string
          part_id: string
        }
        Insert: {
          device_model_id: string
          id?: string
          part_id: string
        }
        Update: {
          device_model_id?: string
          id?: string
          part_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "part_compatibility_device_model_id_fkey"
            columns: ["device_model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_compatibility_part_id_fkey"
            columns: ["part_id"]
            isOneToOne: false
            referencedRelation: "parts"
            referencedColumns: ["id"]
          },
        ]
      }
      parts: {
        Row: {
          category_id: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          price_max: number | null
          price_min: number | null
          quality_tier: Database["public"]["Enums"]["quality_tier"]
          updated_at: string
        }
        Insert: {
          category_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          price_max?: number | null
          price_min?: number | null
          quality_tier?: Database["public"]["Enums"]["quality_tier"]
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          price_max?: number | null
          price_min?: number | null
          quality_tier?: Database["public"]["Enums"]["quality_tier"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "parts_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          district: string | null
          id: string
          is_vip: boolean
          phone: string | null
          shop_name: string | null
          telegram_chat_id: number | null
          updated_at: string
          whatsapp_number: string | null
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          district?: string | null
          id: string
          is_vip?: boolean
          phone?: string | null
          shop_name?: string | null
          telegram_chat_id?: number | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Update: {
          created_at?: string
          display_name?: string | null
          district?: string | null
          id?: string
          is_vip?: boolean
          phone?: string | null
          shop_name?: string | null
          telegram_chat_id?: number | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      quotes: {
        Row: {
          buyer_price: number
          created_at: string
          eta_hours: number
          id: string
          margin_amount: number
          notes: string | null
          quality_tier: Database["public"]["Enums"]["quality_tier"]
          request_id: string
          status: Database["public"]["Enums"]["quote_status"]
          supplier_id: string
          supplier_price: number
          updated_at: string
        }
        Insert: {
          buyer_price: number
          created_at?: string
          eta_hours: number
          id?: string
          margin_amount?: number
          notes?: string | null
          quality_tier: Database["public"]["Enums"]["quality_tier"]
          request_id: string
          status?: Database["public"]["Enums"]["quote_status"]
          supplier_id: string
          supplier_price: number
          updated_at?: string
        }
        Update: {
          buyer_price?: number
          created_at?: string
          eta_hours?: number
          id?: string
          margin_amount?: number
          notes?: string | null
          quality_tier?: Database["public"]["Enums"]["quality_tier"]
          request_id?: string
          status?: Database["public"]["Enums"]["quote_status"]
          supplier_id?: string
          supplier_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotes_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      ratings: {
        Row: {
          buyer_id: string
          comment: string | null
          created_at: string
          id: string
          order_id: string
          stars: number
          supplier_id: string
        }
        Insert: {
          buyer_id: string
          comment?: string | null
          created_at?: string
          id?: string
          order_id: string
          stars: number
          supplier_id: string
        }
        Update: {
          buyer_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          order_id?: string
          stars?: number
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ratings_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      request_matches: {
        Row: {
          created_at: string
          id: string
          match_score: number
          notified_at: string | null
          request_id: string
          supplier_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          match_score?: number
          notified_at?: string | null
          request_id: string
          supplier_id: string
        }
        Update: {
          created_at?: string
          id?: string
          match_score?: number
          notified_at?: string | null
          request_id?: string
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_matches_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_matches_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      requests: {
        Row: {
          buyer_id: string
          category_id: string | null
          created_at: string
          device_model_id: string | null
          device_model_text: string | null
          district: string | null
          expires_at: string | null
          id: string
          notes: string | null
          part_description: string
          part_id: string | null
          photo_url: string | null
          preferred_quality: Database["public"]["Enums"]["quality_tier"] | null
          short_code: string | null
          status: Database["public"]["Enums"]["request_status"]
          updated_at: string
          urgency: Database["public"]["Enums"]["urgency_level"]
        }
        Insert: {
          buyer_id: string
          category_id?: string | null
          created_at?: string
          device_model_id?: string | null
          device_model_text?: string | null
          district?: string | null
          expires_at?: string | null
          id?: string
          notes?: string | null
          part_description: string
          part_id?: string | null
          photo_url?: string | null
          preferred_quality?: Database["public"]["Enums"]["quality_tier"] | null
          short_code?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          updated_at?: string
          urgency?: Database["public"]["Enums"]["urgency_level"]
        }
        Update: {
          buyer_id?: string
          category_id?: string | null
          created_at?: string
          device_model_id?: string | null
          device_model_text?: string | null
          district?: string | null
          expires_at?: string | null
          id?: string
          notes?: string | null
          part_description?: string
          part_id?: string | null
          photo_url?: string | null
          preferred_quality?: Database["public"]["Enums"]["quality_tier"] | null
          short_code?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          updated_at?: string
          urgency?: Database["public"]["Enums"]["urgency_level"]
        }
        Relationships: [
          {
            foreignKeyName: "requests_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_device_model_id_fkey"
            columns: ["device_model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_part_id_fkey"
            columns: ["part_id"]
            isOneToOne: false
            referencedRelation: "parts"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          approval_status: Database["public"]["Enums"]["supplier_approval_status"]
          availability_active: boolean
          avg_response_time_minutes: number
          business_name: string
          categories_supplied: string[]
          completed_orders: number
          contact_phone: string
          created_at: string
          district: string
          id: string
          is_verified: boolean
          nid_url: string | null
          on_time_orders: number
          rejection_reason: string | null
          reliability_score: number
          telegram_chat_id: number | null
          total_orders: number
          trade_license_url: string | null
          updated_at: string
          user_id: string
          whatsapp_number: string | null
        }
        Insert: {
          address?: string | null
          approval_status?: Database["public"]["Enums"]["supplier_approval_status"]
          availability_active?: boolean
          avg_response_time_minutes?: number
          business_name: string
          categories_supplied?: string[]
          completed_orders?: number
          contact_phone: string
          created_at?: string
          district: string
          id?: string
          is_verified?: boolean
          nid_url?: string | null
          on_time_orders?: number
          rejection_reason?: string | null
          reliability_score?: number
          telegram_chat_id?: number | null
          total_orders?: number
          trade_license_url?: string | null
          updated_at?: string
          user_id: string
          whatsapp_number?: string | null
        }
        Update: {
          address?: string | null
          approval_status?: Database["public"]["Enums"]["supplier_approval_status"]
          availability_active?: boolean
          avg_response_time_minutes?: number
          business_name?: string
          categories_supplied?: string[]
          completed_orders?: number
          contact_phone?: string
          created_at?: string
          district?: string
          id?: string
          is_verified?: boolean
          nid_url?: string | null
          on_time_orders?: number
          rejection_reason?: string | null
          reliability_score?: number
          telegram_chat_id?: number | null
          total_orders?: number
          trade_license_url?: string | null
          updated_at?: string
          user_id?: string
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      telegram_bot_state: {
        Row: {
          id: number
          update_offset: number
          updated_at: string
        }
        Insert: {
          id: number
          update_offset?: number
          updated_at?: string
        }
        Update: {
          id?: number
          update_offset?: number
          updated_at?: string
        }
        Relationships: []
      }
      telegram_messages: {
        Row: {
          chat_id: number
          created_at: string
          processed: boolean
          raw_update: Json
          text: string | null
          update_id: number
        }
        Insert: {
          chat_id: number
          created_at?: string
          processed?: boolean
          raw_update: Json
          text?: string | null
          update_id: number
        }
        Update: {
          chat_id?: number
          created_at?: string
          processed?: boolean
          raw_update?: Json
          text?: string | null
          update_id?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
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
      accept_quote: { Args: { _quote_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      submit_rating: {
        Args: { _comment: string; _order_id: string; _stars: number }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "supplier" | "buyer"
      message_channel: "telegram" | "whatsapp" | "in_app"
      order_status:
        | "accepted"
        | "paid"
        | "processing"
        | "dispatched"
        | "delivered"
        | "cancelled"
      quality_tier: "oem" | "high_copy" | "copy"
      quote_status: "pending" | "accepted" | "rejected" | "withdrawn"
      request_status: "open" | "quoted" | "accepted" | "closed" | "cancelled"
      supplier_approval_status:
        | "pending"
        | "approved"
        | "rejected"
        | "suspended"
      urgency_level: "normal" | "urgent" | "emergency"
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
      app_role: ["admin", "supplier", "buyer"],
      message_channel: ["telegram", "whatsapp", "in_app"],
      order_status: [
        "accepted",
        "paid",
        "processing",
        "dispatched",
        "delivered",
        "cancelled",
      ],
      quality_tier: ["oem", "high_copy", "copy"],
      quote_status: ["pending", "accepted", "rejected", "withdrawn"],
      request_status: ["open", "quoted", "accepted", "closed", "cancelled"],
      supplier_approval_status: [
        "pending",
        "approved",
        "rejected",
        "suspended",
      ],
      urgency_level: ["normal", "urgent", "emergency"],
    },
  },
} as const

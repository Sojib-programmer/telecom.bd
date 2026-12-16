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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          area: string | null
          buyer_id: string
          created_at: string
          district: string
          id: string
          is_default: boolean
          label: string
          phone: string
          recipient: string
          street: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          buyer_id: string
          created_at?: string
          district: string
          id?: string
          is_default?: boolean
          label?: string
          phone: string
          recipient: string
          street: string
          updated_at?: string
        }
        Update: {
          area?: string | null
          buyer_id?: string
          created_at?: string
          district?: string
          id?: string
          is_default?: boolean
          label?: string
          phone?: string
          recipient?: string
          street?: string
          updated_at?: string
        }
        Relationships: []
      }
      cart_items: {
        Row: {
          cart_id: string
          created_at: string
          id: string
          product_id: string
          qty: number
          unit_price_snapshot: number
        }
        ComputedFields: never
        Insert: {
          cart_id: string
          created_at?: string
          id?: string
          product_id: string
          qty: number
          unit_price_snapshot: number
        }
        Update: {
          cart_id?: string
          created_at?: string
          id?: string
          product_id?: string
          qty?: number
          unit_price_snapshot?: number
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      carts: {
        Row: {
          buyer_id: string
          created_at: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          created_at?: string
          id?: string
          updated_at?: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          category_group: string
          created_at: string
          description: string | null
          display_order: number
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          category_group?: string
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          name: string
          slug: string
        }
        Update: {
          category_group?: string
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
        ComputedFields: never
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
        ComputedFields: never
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
      eps_payments: {
        Row: {
          amount_bdt: number
          buyer_id: string
          created_at: string
          eps_txn_id: string | null
          financial_entity: string | null
          gateway_payload: Json | null
          gateway_status: string | null
          id: string
          merchant_txn_id: string
          order_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_bdt: number
          buyer_id: string
          created_at?: string
          eps_txn_id?: string | null
          financial_entity?: string | null
          gateway_payload?: Json | null
          gateway_status?: string | null
          id?: string
          merchant_txn_id: string
          order_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount_bdt?: number
          buyer_id?: string
          created_at?: string
          eps_txn_id?: string | null
          financial_entity?: string | null
          gateway_payload?: Json | null
          gateway_status?: string | null
          id?: string
          merchant_txn_id?: string
          order_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "eps_payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "marketplace_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_order_items: {
        Row: {
          cancel_reason: string | null
          commission_amount_bdt: number
          commission_percent: number
          courier: string | null
          created_at: string
          delivered_at: string | null
          fulfilment_status: Database["public"]["Enums"]["fulfilment_status"]
          id: string
          line_total_bdt: number
          order_id: string
          product_id: string
          qty: number
          seller_id: string
          seller_payout_bdt: number
          shipped_at: string | null
          title_snapshot: string
          tracking_code: string | null
          unit_price_bdt: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancel_reason?: string | null
          commission_amount_bdt?: number
          commission_percent?: number
          courier?: string | null
          created_at?: string
          delivered_at?: string | null
          fulfilment_status?: Database["public"]["Enums"]["fulfilment_status"]
          id?: string
          line_total_bdt: number
          order_id: string
          product_id: string
          qty: number
          seller_id: string
          seller_payout_bdt?: number
          shipped_at?: string | null
          title_snapshot: string
          tracking_code?: string | null
          unit_price_bdt: number
          updated_at?: string
        }
        Update: {
          cancel_reason?: string | null
          commission_amount_bdt?: number
          commission_percent?: number
          courier?: string | null
          created_at?: string
          delivered_at?: string | null
          fulfilment_status?: Database["public"]["Enums"]["fulfilment_status"]
          id?: string
          line_total_bdt?: number
          order_id?: string
          product_id?: string
          qty?: number
          seller_id?: string
          seller_payout_bdt?: number
          shipped_at?: string | null
          title_snapshot?: string
          tracking_code?: string | null
          unit_price_bdt?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "marketplace_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_order_items_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_orders: {
        Row: {
          buyer_id: string | null
          buyer_phone: string
          created_at: string
          id: string
          notes: string | null
          order_number: string | null
          paid_at: string | null
          payment_channel: string | null
          payment_method: Database["public"]["Enums"]["mkt_payment_method"]
          payment_reference: string | null
          payment_status: Database["public"]["Enums"]["mkt_payment_status"]
          placed_at: string
          shipping_address: NonNullable<Json>
          shipping_fee_bdt: number
          subtotal_bdt: number
          total_bdt: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyer_id?: string | null
          buyer_phone: string
          created_at?: string
          id?: string
          notes?: string | null
          order_number?: string | null
          paid_at?: string | null
          payment_channel?: string | null
          payment_method: Database["public"]["Enums"]["mkt_payment_method"]
          payment_reference?: string | null
          payment_status?: Database["public"]["Enums"]["mkt_payment_status"]
          placed_at?: string
          shipping_address: NonNullable<Json>
          shipping_fee_bdt?: number
          subtotal_bdt: number
          total_bdt: number
          updated_at?: string
        }
        Update: {
          buyer_id?: string | null
          buyer_phone?: string
          created_at?: string
          id?: string
          notes?: string | null
          order_number?: string | null
          paid_at?: string | null
          payment_channel?: string | null
          payment_method?: Database["public"]["Enums"]["mkt_payment_method"]
          payment_reference?: string | null
          payment_status?: Database["public"]["Enums"]["mkt_payment_status"]
          placed_at?: string
          shipping_address?: NonNullable<Json>
          shipping_fee_bdt?: number
          subtotal_bdt?: number
          total_bdt?: number
          updated_at?: string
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
        ComputedFields: never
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
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      platform_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      product_compatibility: {
        Row: {
          created_at: string
          device_model_id: string
          id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_model_id: string
          id?: string
          product_id: string
        }
        Update: {
          created_at?: string
          device_model_id?: string
          id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_compatibility_device_model_id_fkey"
            columns: ["device_model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_compatibility_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          approved_at: string | null
          brand: string | null
          category_id: string | null
          compare_at_price_bdt: number | null
          created_at: string
          description: string | null
          device_model_id: string | null
          id: string
          images: string[]
          min_order_qty: number
          moderated_at: string | null
          price_bdt: number
          quality_tier: string | null
          rejection_reason: string | null
          seller_id: string
          sku: string | null
          slug: string | null
          status: Database["public"]["Enums"]["product_status"]
          stock_qty: number
          title: string
          updated_at: string
          weight_g: number | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          brand?: string | null
          category_id?: string | null
          compare_at_price_bdt?: number | null
          created_at?: string
          description?: string | null
          device_model_id?: string | null
          id?: string
          images?: string[]
          min_order_qty?: number
          moderated_at?: string | null
          price_bdt: number
          quality_tier?: string | null
          rejection_reason?: string | null
          seller_id: string
          sku?: string | null
          slug?: string | null
          status?: Database["public"]["Enums"]["product_status"]
          stock_qty?: number
          title: string
          updated_at?: string
          weight_g?: number | null
        }
        Update: {
          approved_at?: string | null
          brand?: string | null
          category_id?: string | null
          compare_at_price_bdt?: number | null
          created_at?: string
          description?: string | null
          device_model_id?: string | null
          id?: string
          images?: string[]
          min_order_qty?: number
          moderated_at?: string | null
          price_bdt?: number
          quality_tier?: string | null
          rejection_reason?: string | null
          seller_id?: string
          sku?: string | null
          slug?: string | null
          status?: Database["public"]["Enums"]["product_status"]
          stock_qty?: number
          title?: string
          updated_at?: string
          weight_g?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_device_model_id_fkey"
            columns: ["device_model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
          quantity: number
          short_code: string | null
          status: Database["public"]["Enums"]["request_status"]
          updated_at: string
          urgency: Database["public"]["Enums"]["urgency_level"]
        }
        ComputedFields: never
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
          quantity?: number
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
          quantity?: number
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
      saved_items: {
        Row: {
          buyer_id: string
          created_at: string
          id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          created_at?: string
          id?: string
          product_id: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_commission_ledger: {
        Row: {
          amount_bdt: number
          created_at: string
          entry_type: Database["public"]["Enums"]["ledger_entry_type"]
          id: string
          invoice_id: string | null
          order_item_id: string
          period_month: string | null
          seller_id: string
          status: Database["public"]["Enums"]["ledger_status"]
        }
        ComputedFields: never
        Insert: {
          amount_bdt: number
          created_at?: string
          entry_type: Database["public"]["Enums"]["ledger_entry_type"]
          id?: string
          invoice_id?: string | null
          order_item_id: string
          period_month?: string | null
          seller_id: string
          status?: Database["public"]["Enums"]["ledger_status"]
        }
        Update: {
          amount_bdt?: number
          created_at?: string
          entry_type?: Database["public"]["Enums"]["ledger_entry_type"]
          id?: string
          invoice_id?: string | null
          order_item_id?: string
          period_month?: string | null
          seller_id?: string
          status?: Database["public"]["Enums"]["ledger_status"]
        }
        Relationships: [
          {
            foreignKeyName: "seller_commission_ledger_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "marketplace_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_commission_ledger_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_invoices: {
        Row: {
          created_at: string
          due_date: string | null
          id: string
          paid_at: string | null
          period_month: string
          seller_id: string
          status: Database["public"]["Enums"]["invoice_status"]
          total_owed_bdt: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_date?: string | null
          id?: string
          paid_at?: string | null
          period_month: string
          seller_id: string
          status?: Database["public"]["Enums"]["invoice_status"]
          total_owed_bdt: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          due_date?: string | null
          id?: string
          paid_at?: string | null
          period_month?: string
          seller_id?: string
          status?: Database["public"]["Enums"]["invoice_status"]
          total_owed_bdt?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_invoices_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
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
          banner_url: string | null
          business_name: string
          categories_supplied: string[]
          cod_enabled: boolean
          commission_percent_override: number | null
          completed_orders: number
          contact_phone: string
          created_at: string
          description: string | null
          district: string
          id: string
          is_verified: boolean
          logo_url: string | null
          nid_back_url: string | null
          nid_url: string | null
          on_time_orders: number
          online_enabled: boolean
          payout_details: Json | null
          payout_method: string | null
          rejection_reason: string | null
          reliability_score: number
          slug: string | null
          telegram_chat_id: number | null
          total_orders: number
          trade_license_url: string | null
          updated_at: string
          user_id: string
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          approval_status?: Database["public"]["Enums"]["supplier_approval_status"]
          availability_active?: boolean
          avg_response_time_minutes?: number
          banner_url?: string | null
          business_name: string
          categories_supplied?: string[]
          cod_enabled?: boolean
          commission_percent_override?: number | null
          completed_orders?: number
          contact_phone: string
          created_at?: string
          description?: string | null
          district: string
          id?: string
          is_verified?: boolean
          logo_url?: string | null
          nid_back_url?: string | null
          nid_url?: string | null
          on_time_orders?: number
          online_enabled?: boolean
          payout_details?: Json | null
          payout_method?: string | null
          rejection_reason?: string | null
          reliability_score?: number
          slug?: string | null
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
          banner_url?: string | null
          business_name?: string
          categories_supplied?: string[]
          cod_enabled?: boolean
          commission_percent_override?: number | null
          completed_orders?: number
          contact_phone?: string
          created_at?: string
          description?: string | null
          district?: string
          id?: string
          is_verified?: boolean
          logo_url?: string | null
          nid_back_url?: string | null
          nid_url?: string | null
          on_time_orders?: number
          online_enabled?: boolean
          payout_details?: Json | null
          payout_method?: string | null
          rejection_reason?: string | null
          reliability_score?: number
          slug?: string | null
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
        ComputedFields: never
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
          raw_update: NonNullable<Json>
          text: string | null
          update_id: number
        }
        ComputedFields: never
        Insert: {
          chat_id: number
          created_at?: string
          processed?: boolean
          raw_update: NonNullable<Json>
          text?: string | null
          update_id: number
        }
        Update: {
          chat_id?: number
          created_at?: string
          processed?: boolean
          raw_update?: NonNullable<Json>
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
        ComputedFields: never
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
      add_to_cart: {
        Args: { _product_id: string; _qty: number }
        Returns: string
      }
      admin_dashboard: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_delete_supplier: {
        Args: { _supplier_id: string }
        Returns: undefined
      }
      admin_find_user: {
        Args: { _email: string }
        Returns: {
          email: string
          user_id: string
        }[]
      }
      admin_list_suppliers: {
        Args: Record<PropertyKey, never>
        Returns: {
          address: string | null
          approval_status: Database["public"]["Enums"]["supplier_approval_status"]
          availability_active: boolean
          avg_response_time_minutes: number
          banner_url: string | null
          business_name: string
          categories_supplied: string[]
          cod_enabled: boolean
          commission_percent_override: number | null
          completed_orders: number
          contact_phone: string
          created_at: string
          description: string | null
          district: string
          id: string
          is_verified: boolean
          logo_url: string | null
          nid_back_url: string | null
          nid_url: string | null
          on_time_orders: number
          online_enabled: boolean
          payout_details: Json | null
          payout_method: string | null
          rejection_reason: string | null
          reliability_score: number
          slug: string | null
          telegram_chat_id: number | null
          total_orders: number
          trade_license_url: string | null
          updated_at: string
          user_id: string
          whatsapp_number: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "suppliers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_set_payment_status: {
        Args: {
          _order_id: string
          _status: Database["public"]["Enums"]["mkt_payment_status"]
        }
        Returns: undefined
      }
      admin_set_role: {
        Args: {
          _grant: boolean
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      buyer_cancel_order: {
        Args: { _order_id: string; _reason?: string }
        Returns: undefined
      }
      buyer_dashboard: { Args: Record<PropertyKey, never>; Returns: Json }
      buyer_dealt_with_supplier: {
        Args: { _supplier_id: string }
        Returns: boolean
      }
      checkout_cart: {
        Args: {
          _buyer_phone: string
          _notes?: string
          _payment_channel?: string
          _payment_method: Database["public"]["Enums"]["mkt_payment_method"]
          _payment_reference?: string
          _shipping_address: Json
        }
        Returns: string
      }
      create_supplier_application: {
        Args: {
          _address: string
          _banner_url: string
          _business_name: string
          _categories: string[]
          _contact_phone: string
          _description: string
          _district: string
          _logo_url: string
          _nid_url: string
          _slug: string
          _trade_license_url: string
          _whatsapp: string
        }
        Returns: string
      }
      eps_settle_payment: {
        Args: {
          _eps_txn: string
          _financial_entity: string
          _gateway_amount: number
          _gateway_status: string
          _merchant_txn: string
          _payload: Json
          _success: boolean
        }
        Returns: Json
      }
      generate_monthly_invoices: {
        Args: { _period_month: string }
        Returns: number
      }
      guest_checkout_cart: {
        Args: {
          _address: string
          _buyer_phone: string
          _district: string
          _full_name: string
          _items: Json
          _notes?: string
        }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_marketplace_order_buyer: {
        Args: { _order_id: string }
        Returns: boolean
      }
      is_marketplace_order_seller: {
        Args: { _order_id: string }
        Returns: boolean
      }
      is_my_supplier: { Args: { _supplier_id: string }; Returns: boolean }
      mark_item_delivered: { Args: { _item_id: string }; Returns: undefined }
      mark_item_packed: { Args: { _item_id: string }; Returns: undefined }
      mark_item_shipped: {
        Args: { _courier: string; _item_id: string; _tracking: string }
        Returns: undefined
      }
      mkt_commission_percent: {
        Args: { _category: string; _seller: string }
        Returns: number
      }
      my_supplier_profile: {
        Args: Record<PropertyKey, never>
        Returns: {
          address: string | null
          approval_status: Database["public"]["Enums"]["supplier_approval_status"]
          availability_active: boolean
          avg_response_time_minutes: number
          banner_url: string | null
          business_name: string
          categories_supplied: string[]
          cod_enabled: boolean
          commission_percent_override: number | null
          completed_orders: number
          contact_phone: string
          created_at: string
          description: string | null
          district: string
          id: string
          is_verified: boolean
          logo_url: string | null
          nid_back_url: string | null
          nid_url: string | null
          on_time_orders: number
          online_enabled: boolean
          payout_details: Json | null
          payout_method: string | null
          rejection_reason: string | null
          reliability_score: number
          slug: string | null
          telegram_chat_id: number | null
          total_orders: number
          trade_license_url: string | null
          updated_at: string
          user_id: string
          whatsapp_number: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "suppliers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      notify_user: {
        Args: {
          _body: string
          _link: string
          _title: string
          _type: string
          _user_id: string
        }
        Returns: undefined
      }
      order_advance_status: { Args: { p_order_id: string }; Returns: string }
      order_record_payment: {
        Args: { p_method: string; p_order_id: string; p_reference: string }
        Returns: undefined
      }
      public_seller_card: {
        Args: { _seller_id: string }
        Returns: {
          business_name: string
          district: string
          id: string
          is_verified: boolean
          reliability_score: number
          slug: string
        }[]
      }
      public_shop: {
        Args: { _slug: string }
        Returns: {
          banner_url: string
          business_name: string
          created_at: string
          description: string
          district: string
          id: string
          is_verified: boolean
          live_listings: number
          logo_url: string
          reliability_score: number
          slug: string
        }[]
      }
      public_shops: {
        Args: Record<PropertyKey, never>
        Returns: {
          banner_url: string
          business_name: string
          description: string
          district: string
          id: string
          is_verified: boolean
          live_listings: number
          logo_url: string
          reliability_score: number
          slug: string
        }[]
      }
      seller_cancel_item: {
        Args: { _item_id: string; _reason: string }
        Returns: undefined
      }
      seller_dashboard: { Args: Record<PropertyKey, never>; Returns: Json }
      shop_slug_available: { Args: { _slug: string }; Returns: boolean }
      submit_rating: {
        Args: { _comment: string; _order_id: string; _stars: number }
        Returns: undefined
      }
      supplier_matched_request: {
        Args: { _request_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "supplier" | "buyer"
      fulfilment_status:
        | "pending"
        | "packed"
        | "shipped"
        | "delivered"
        | "cancelled"
        | "returned"
      invoice_status: "open" | "paid" | "overdue" | "void"
      ledger_entry_type: "online_split" | "cod_owed"
      ledger_status: "accrued" | "invoiced" | "paid" | "void"
      message_channel: "telegram" | "whatsapp" | "in_app"
      mkt_payment_method: "online" | "cod"
      mkt_payment_status:
        | "pending"
        | "paid"
        | "cod_pending"
        | "refunded"
        | "failed"
      order_status:
        | "accepted"
        | "paid"
        | "processing"
        | "dispatched"
        | "delivered"
        | "cancelled"
      product_status:
        | "draft"
        | "active"
        | "archived"
        | "pending_review"
        | "rejected"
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
      fulfilment_status: [
        "pending",
        "packed",
        "shipped",
        "delivered",
        "cancelled",
        "returned",
      ],
      invoice_status: ["open", "paid", "overdue", "void"],
      ledger_entry_type: ["online_split", "cod_owed"],
      ledger_status: ["accrued", "invoiced", "paid", "void"],
      message_channel: ["telegram", "whatsapp", "in_app"],
      mkt_payment_method: ["online", "cod"],
      mkt_payment_status: [
        "pending",
        "paid",
        "cod_pending",
        "refunded",
        "failed",
      ],
      order_status: [
        "accepted",
        "paid",
        "processing",
        "dispatched",
        "delivered",
        "cancelled",
      ],
      product_status: [
        "draft",
        "active",
        "archived",
        "pending_review",
        "rejected",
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

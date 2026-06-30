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
      archived_orders: {
        Row: {
          branch_id: string | null
          cashier_id: string
          completed_at: string | null
          created_at: string | null
          customer_id: string | null
          customer_name: string | null
          discount_amount: number | null
          id: string
          kds_started_at: string | null
          order_number: number
          order_type: Database["public"]["Enums"]["order_type"]
          promotion_id: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal_before_discount: number | null
          table_id: string | null
          tax_amount: number
          total_amount: number
        }
        Insert: {
          branch_id?: string | null
          cashier_id: string
          completed_at?: string | null
          created_at?: string | null
          customer_id?: string | null
          customer_name?: string | null
          discount_amount?: number | null
          id?: string
          kds_started_at?: string | null
          order_number?: number
          order_type?: Database["public"]["Enums"]["order_type"]
          promotion_id?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_before_discount?: number | null
          table_id?: string | null
          tax_amount?: number
          total_amount?: number
        }
        Update: {
          branch_id?: string | null
          cashier_id?: string
          completed_at?: string | null
          created_at?: string | null
          customer_id?: string | null
          customer_name?: string | null
          discount_amount?: number | null
          id?: string
          kds_started_at?: string | null
          order_number?: number
          order_type?: Database["public"]["Enums"]["order_type"]
          promotion_id?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_before_discount?: number | null
          table_id?: string | null
          tax_amount?: number
          total_amount?: number
        }
        Relationships: []
      }
      branches: {
        Row: {
          active: boolean | null
          address: string
          branch_code: string
          branch_name: string
          created_at: string | null
          email: string | null
          id: string
          manager_id: string | null
          phone: string | null
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          address: string
          branch_code: string
          branch_name: string
          created_at?: string | null
          email?: string | null
          id?: string
          manager_id?: string | null
          phone?: string | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          address?: string
          branch_code?: string
          branch_name?: string
          created_at?: string | null
          email?: string | null
          id?: string
          manager_id?: string | null
          phone?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      blogs: {
        Row: {
          id: string
          title: string
          content: string
          topic: string
          created_at: string | null
          published: boolean
        }
        Insert: {
          id?: string
          title: string
          content: string
          topic: string
          created_at?: string | null
          published: boolean
        }
        Update: {
          id?: string
          title?: string
          content?: string
          topic?: string
          created_at?: string | null
          published?: boolean
        }
        Relationships: []
      }
      bulk_order_items: {
        Row: {
          bulk_order_id: string | null
          created_at: string | null
          id: string
          inventory_component_id: string | null
          quantity_approved: number | null
          quantity_requested: number
          subtotal: number
          unit_cost: number
        }
        Insert: {
          bulk_order_id?: string | null
          created_at?: string | null
          id?: string
          inventory_component_id?: string | null
          quantity_approved?: number | null
          quantity_requested: number
          subtotal: number
          unit_cost: number
        }
        Update: {
          bulk_order_id?: string | null
          created_at?: string | null
          id?: string
          inventory_component_id?: string | null
          quantity_approved?: number | null
          quantity_requested?: number
          subtotal?: number
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "bulk_order_items_bulk_order_id_fkey"
            columns: ["bulk_order_id"]
            isOneToOne: false
            referencedRelation: "bulk_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bulk_order_items_inventory_component_id_fkey"
            columns: ["inventory_component_id"]
            isOneToOne: false
            referencedRelation: "inventory_components"
            referencedColumns: ["id"]
          },
        ]
      }
      bulk_orders: {
        Row: {
          approved_by: string | null
          created_at: string | null
          delivery_date: string | null
          id: string
          notes: string | null
          order_number: string
          requested_by: string | null
          requested_date: string | null
          requesting_branch_id: string
          status: string | null
          supplying_branch_id: string | null
          total_amount: number | null
        }
        Insert: {
          approved_by?: string | null
          created_at?: string | null
          delivery_date?: string | null
          id?: string
          notes?: string | null
          order_number: string
          requested_by?: string | null
          requested_date?: string | null
          requesting_branch_id: string
          status?: string | null
          supplying_branch_id?: string | null
          total_amount?: number | null
        }
        Update: {
          approved_by?: string | null
          created_at?: string | null
          delivery_date?: string | null
          id?: string
          notes?: string | null
          order_number?: string
          requested_by?: string | null
          requested_date?: string | null
          requesting_branch_id?: string
          status?: string | null
          supplying_branch_id?: string | null
          total_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "bulk_orders_requesting_branch_id_fkey"
            columns: ["requesting_branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bulk_orders_supplying_branch_id_fkey"
            columns: ["supplying_branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          active: boolean | null
          color: string
          created_at: string | null
          display_order: number
          id: string
          name: string
        }
        Insert: {
          active?: boolean | null
          color?: string
          created_at?: string | null
          display_order?: number
          id?: string
          name: string
        }
        Update: {
          active?: boolean | null
          color?: string
          created_at?: string | null
          display_order?: number
          id?: string
          name?: string
        }
        Relationships: []
      }
      chat_conversations: {
        Row: {
          branch_id: string | null
          created_at: string | null
          customer_id: string | null
          id: string
          order_id: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          branch_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          order_id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          branch_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          order_id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_conversations_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          conversation_id: string
          created_at: string | null
          id: string
          message: string
          sender_id: string | null
          sender_type: string
        }
        Insert: {
          conversation_id: string
          created_at?: string | null
          id?: string
          message: string
          sender_id?: string | null
          sender_type: string
        }
        Update: {
          conversation_id?: string
          created_at?: string | null
          id?: string
          message?: string
          sender_id?: string | null
          sender_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      combo_items: {
        Row: {
          combo_id: string
          created_at: string | null
          default_modifier_option_id: string | null
          id: string
          menu_item_id: string
          modifiable: boolean | null
          quantity: number
        }
        Insert: {
          combo_id: string
          created_at?: string | null
          default_modifier_option_id?: string | null
          id?: string
          menu_item_id: string
          modifiable?: boolean | null
          quantity?: number
        }
        Update: {
          combo_id?: string
          created_at?: string | null
          default_modifier_option_id?: string | null
          id?: string
          menu_item_id?: string
          modifiable?: boolean | null
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "combo_items_combo_id_fkey"
            columns: ["combo_id"]
            isOneToOne: false
            referencedRelation: "combos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combo_items_default_modifier_option_id_fkey"
            columns: ["default_modifier_option_id"]
            isOneToOne: false
            referencedRelation: "modifier_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combo_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      combos: {
        Row: {
          active: boolean | null
          combo_price: number
          created_at: string | null
          id: string
          image_url: string | null
          name: string
        }
        Insert: {
          active?: boolean | null
          combo_price: number
          created_at?: string | null
          id?: string
          image_url?: string | null
          name: string
        }
        Update: {
          active?: boolean | null
          combo_price?: number
          created_at?: string | null
          id?: string
          image_url?: string | null
          name?: string
        }
        Relationships: []
      }
      currency_settings: {
        Row: {
          branch_id: string | null
          currency_code: string
          currency_symbol: string
          exchange_rate: number
          id: string
          is_default: boolean | null
          updated_at: string | null
        }
        Insert: {
          branch_id?: string | null
          currency_code?: string
          currency_symbol?: string
          exchange_rate?: number
          id?: string
          is_default?: boolean | null
          updated_at?: string | null
        }
        Update: {
          branch_id?: string | null
          currency_code?: string
          currency_symbol?: string
          exchange_rate?: number
          id?: string
          is_default?: boolean | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "currency_settings_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: true
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_feedback: {
        Row: {
          ambiance_rating: number | null
          comment: string | null
          created_at: string | null
          customer_id: string | null
          food_rating: number | null
          id: string
          order_id: string | null
          rating: number
          service_rating: number | null
        }
        Insert: {
          ambiance_rating?: number | null
          comment?: string | null
          created_at?: string | null
          customer_id?: string | null
          food_rating?: number | null
          id?: string
          order_id?: string | null
          rating: number
          service_rating?: number | null
        }
        Update: {
          ambiance_rating?: number | null
          comment?: string | null
          created_at?: string | null
          customer_id?: string | null
          food_rating?: number | null
          id?: string
          order_id?: string | null
          rating?: number
          service_rating?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_feedback_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_feedback_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          created_at: string | null
          email: string | null
          id: string
          loyalty_points: number | null
          loyalty_tier: string | null
          name: string
          phone: string
          total_spent: number | null
          updated_at: string | null
          visit_count: number | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string
          loyalty_points?: number | null
          loyalty_tier?: string | null
          name: string
          phone: string
          total_spent?: number | null
          updated_at?: string | null
          visit_count?: number | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string
          loyalty_points?: number | null
          loyalty_tier?: string | null
          name?: string
          phone?: string
          total_spent?: number | null
          updated_at?: string | null
          visit_count?: number | null
        }
        Relationships: []
      }
      data_retention_logs: {
        Row: {
          executed_at: string | null
          executed_by: string | null
          id: string
          records_affected: number | null
          task_name: string
        }
        Insert: {
          executed_at?: string | null
          executed_by?: string | null
          id?: string
          records_affected?: number | null
          task_name: string
        }
        Update: {
          executed_at?: string | null
          executed_by?: string | null
          id?: string
          records_affected?: number | null
          task_name?: string
        }
        Relationships: []
      }
      deliveries: {
        Row: {
          assigned_at: string | null
          created_at: string | null
          customer_address: string
          customer_phone: string
          delivered_at: string | null
          delivery_notes: string | null
          driver_id: string | null
          estimated_delivery_time: string | null
          id: string
          order_id: string
          picked_up_at: string | null
          status: string | null
        }
        Insert: {
          assigned_at?: string | null
          created_at?: string | null
          customer_address: string
          customer_phone: string
          delivered_at?: string | null
          delivery_notes?: string | null
          driver_id?: string | null
          estimated_delivery_time?: string | null
          id?: string
          order_id: string
          picked_up_at?: string | null
          status?: string | null
        }
        Update: {
          assigned_at?: string | null
          created_at?: string | null
          customer_address?: string
          customer_phone?: string
          delivered_at?: string | null
          delivery_notes?: string | null
          driver_id?: string | null
          estimated_delivery_time?: string | null
          id?: string
          order_id?: string
          picked_up_at?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deliveries_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "delivery_drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliveries_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_drivers: {
        Row: {
          active: boolean | null
          branch_id: string | null
          created_at: string | null
          current_location: Json | null
          full_name: string
          id: string
          phone: string
          status: string | null
          vehicle_type: string | null
        }
        Insert: {
          active?: boolean | null
          branch_id?: string | null
          created_at?: string | null
          current_location?: Json | null
          full_name: string
          id?: string
          phone: string
          status?: string | null
          vehicle_type?: string | null
        }
        Update: {
          active?: boolean | null
          branch_id?: string | null
          created_at?: string | null
          current_location?: Json | null
          full_name?: string
          id?: string
          phone?: string
          status?: string | null
          vehicle_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_drivers_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      email_report_settings: {
        Row: {
          branch_id: string | null
          created_at: string | null
          email: string
          enabled: boolean | null
          frequency: string
          id: string
          last_sent_at: string | null
          report_type: string
          user_id: string
        }
        Insert: {
          branch_id?: string | null
          created_at?: string | null
          email: string
          enabled?: boolean | null
          frequency: string
          id?: string
          last_sent_at?: string | null
          report_type: string
          user_id: string
        }
        Update: {
          branch_id?: string | null
          created_at?: string | null
          email?: string
          enabled?: boolean | null
          frequency?: string
          id?: string
          last_sent_at?: string | null
          report_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_report_settings_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_attendance: {
        Row: {
          branch_id: string | null
          clock_in: string
          clock_out: string | null
          created_at: string | null
          device_ip: string | null
          employee_id: string
          id: string
          notes: string | null
          photo_url: string | null
          total_hours: number | null
        }
        Insert: {
          branch_id?: string | null
          clock_in?: string
          clock_out?: string | null
          created_at?: string | null
          device_ip?: string | null
          employee_id: string
          id?: string
          notes?: string | null
          photo_url?: string | null
          total_hours?: number | null
        }
        Update: {
          branch_id?: string | null
          clock_in?: string
          clock_out?: string | null
          created_at?: string | null
          device_ip?: string | null
          employee_id?: string
          id?: string
          notes?: string | null
          photo_url?: string | null
          total_hours?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_attendance_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_attendance_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_shifts: {
        Row: {
          branch_id: string | null
          break_minutes: number | null
          clock_in: string
          clock_out: string | null
          created_at: string | null
          employee_id: string
          id: string
        }
        Insert: {
          branch_id?: string | null
          break_minutes?: number | null
          clock_in?: string
          clock_out?: string | null
          created_at?: string | null
          employee_id: string
          id?: string
        }
        Update: {
          branch_id?: string | null
          break_minutes?: number | null
          clock_in?: string
          clock_out?: string | null
          created_at?: string | null
          employee_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_shifts_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_shifts_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_transactions: {
        Row: {
          amount: number
          branch_id: string | null
          category: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          order_id: string | null
          payment_method: Database["public"]["Enums"]["payment_method"] | null
          reference_number: string | null
          transaction_date: string | null
          transaction_type: string
        }
        Insert: {
          amount: number
          branch_id?: string | null
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          order_id?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          reference_number?: string | null
          transaction_date?: string | null
          transaction_type: string
        }
        Update: {
          amount?: number
          branch_id?: string | null
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          order_id?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          reference_number?: string | null
          transaction_date?: string | null
          transaction_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_transactions_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_components: {
        Row: {
          barcode: string | null
          branch_id: string | null
          cost_per_unit: number
          created_at: string | null
          current_stock: number
          id: string
          last_restocked_at: string | null
          min_stock_alert: number
          name: string
          unit: string
        }
        Insert: {
          barcode?: string | null
          branch_id?: string | null
          cost_per_unit?: number
          created_at?: string | null
          current_stock?: number
          id?: string
          last_restocked_at?: string | null
          min_stock_alert?: number
          name: string
          unit: string
        }
        Update: {
          barcode?: string | null
          branch_id?: string | null
          cost_per_unit?: number
          created_at?: string | null
          current_stock?: number
          id?: string
          last_restocked_at?: string | null
          min_stock_alert?: number
          name?: string
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_components_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      item_modifiers: {
        Row: {
          menu_item_id: string
          modifier_id: string
        }
        Insert: {
          menu_item_id: string
          modifier_id: string
        }
        Update: {
          menu_item_id?: string
          modifier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "item_modifiers_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_modifiers_modifier_id_fkey"
            columns: ["modifier_id"]
            isOneToOne: false
            referencedRelation: "modifiers"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_transactions: {
        Row: {
          created_at: string | null
          customer_id: string
          description: string | null
          id: string
          order_id: string | null
          points_change: number
          transaction_type: string
        }
        Insert: {
          created_at?: string | null
          customer_id: string
          description?: string | null
          id?: string
          order_id?: string | null
          points_change: number
          transaction_type: string
        }
        Update: {
          created_at?: string | null
          customer_id?: string
          description?: string | null
          id?: string
          order_id?: string | null
          points_change?: number
          transaction_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_transactions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items: {
        Row: {
          active: boolean | null
          base_price: number
          category_id: string
          created_at: string | null
          display_order: number
          id: string
          image_url: string | null
          name: string
          prep_time_seconds: number | null
        }
        Insert: {
          active?: boolean | null
          base_price: number
          category_id: string
          created_at?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          name: string
          prep_time_seconds?: number | null
        }
        Update: {
          active?: boolean | null
          base_price?: number
          category_id?: string
          created_at?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          name?: string
          prep_time_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      modifier_options: {
        Row: {
          created_at: string | null
          display_order: number
          id: string
          modifier_id: string
          name: string
          price_adjustment: number | null
        }
        Insert: {
          created_at?: string | null
          display_order?: number
          id?: string
          modifier_id: string
          name: string
          price_adjustment?: number | null
        }
        Update: {
          created_at?: string | null
          display_order?: number
          id?: string
          modifier_id?: string
          name?: string
          price_adjustment?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "modifier_options_modifier_id_fkey"
            columns: ["modifier_id"]
            isOneToOne: false
            referencedRelation: "modifiers"
            referencedColumns: ["id"]
          },
        ]
      }
      modifiers: {
        Row: {
          created_at: string | null
          id: string
          multiple_select: boolean | null
          name: string
          required: boolean | null
          type: Database["public"]["Enums"]["modifier_type"]
        }
        Insert: {
          created_at?: string | null
          id?: string
          multiple_select?: boolean | null
          name: string
          required?: boolean | null
          type: Database["public"]["Enums"]["modifier_type"]
        }
        Update: {
          created_at?: string | null
          id?: string
          multiple_select?: boolean | null
          name?: string
          required?: boolean | null
          type?: Database["public"]["Enums"]["modifier_type"]
        }
        Relationships: []
      }
      notifications: {
        Row: {
          branch_id: string | null
          created_at: string | null
          data: Json | null
          id: string
          message: string
          notification_type: string
          read: boolean | null
          title: string
          user_id: string | null
        }
        Insert: {
          branch_id?: string | null
          created_at?: string | null
          data?: Json | null
          id?: string
          message: string
          notification_type: string
          read?: boolean | null
          title: string
          user_id?: string | null
        }
        Update: {
          branch_id?: string | null
          created_at?: string | null
          data?: Json | null
          id?: string
          message?: string
          notification_type?: string
          read?: boolean | null
          title?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      order_item_modifiers: {
        Row: {
          created_at: string | null
          id: string
          modifier_option_id: string
          order_item_id: string
          price_adjustment: number | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          modifier_option_id: string
          order_item_id: string
          price_adjustment?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          modifier_option_id?: string
          order_item_id?: string
          price_adjustment?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "order_item_modifiers_modifier_option_id_fkey"
            columns: ["modifier_option_id"]
            isOneToOne: false
            referencedRelation: "modifier_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_item_modifiers_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          combo_id: string | null
          created_at: string | null
          id: string
          kds_status: Database["public"]["Enums"]["kds_status"] | null
          menu_item_id: string | null
          order_id: string
          quantity: number
          special_instructions: string | null
          subtotal: number
          unit_price: number
        }
        Insert: {
          combo_id?: string | null
          created_at?: string | null
          id?: string
          kds_status?: Database["public"]["Enums"]["kds_status"] | null
          menu_item_id?: string | null
          order_id: string
          quantity?: number
          special_instructions?: string | null
          subtotal: number
          unit_price: number
        }
        Update: {
          combo_id?: string | null
          created_at?: string | null
          id?: string
          kds_status?: Database["public"]["Enums"]["kds_status"] | null
          menu_item_id?: string | null
          order_id?: string
          quantity?: number
          special_instructions?: string | null
          subtotal?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_combo_id_fkey"
            columns: ["combo_id"]
            isOneToOne: false
            referencedRelation: "combos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          branch_id: string | null
          cashier_id: string
          completed_at: string | null
          created_at: string | null
          customer_id: string | null
          customer_name: string | null
          discount_amount: number | null
          id: string
          kds_started_at: string | null
          order_number: number
          order_type: Database["public"]["Enums"]["order_type"]
          promotion_id: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal_before_discount: number | null
          table_id: string | null
          tax_amount: number
          total_amount: number
        }
        Insert: {
          branch_id?: string | null
          cashier_id: string
          completed_at?: string | null
          created_at?: string | null
          customer_id?: string | null
          customer_name?: string | null
          discount_amount?: number | null
          id?: string
          kds_started_at?: string | null
          order_number?: number
          order_type?: Database["public"]["Enums"]["order_type"]
          promotion_id?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_before_discount?: number | null
          table_id?: string | null
          tax_amount?: number
          total_amount?: number
        }
        Update: {
          branch_id?: string | null
          cashier_id?: string
          completed_at?: string | null
          created_at?: string | null
          customer_id?: string | null
          customer_name?: string | null
          discount_amount?: number | null
          id?: string
          kds_started_at?: string | null
          order_number?: number
          order_type?: Database["public"]["Enums"]["order_type"]
          promotion_id?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_before_discount?: number | null
          table_id?: string | null
          tax_amount?: number
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "promotions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "restaurant_tables"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_splits: {
        Row: {
          amount: number
          created_at: string | null
          id: string
          order_id: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          status: Database["public"]["Enums"]["payment_status"] | null
          transaction_id: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          id?: string
          order_id?: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          status?: Database["public"]["Enums"]["payment_status"] | null
          transaction_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          id?: string
          order_id?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"]
          status?: Database["public"]["Enums"]["payment_status"] | null
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_splits_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string | null
          id: string
          order_id: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          status: Database["public"]["Enums"]["payment_status"] | null
          transaction_id: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          id?: string
          order_id: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          status?: Database["public"]["Enums"]["payment_status"] | null
          transaction_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          id?: string
          order_id?: string
          payment_method?: Database["public"]["Enums"]["payment_method"]
          status?: Database["public"]["Enums"]["payment_status"] | null
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      payrolls: {
        Row: {
          base_pay: number | null
          bonuses: number | null
          branch_id: string | null
          created_at: string | null
          created_by: string | null
          deductions: number | null
          employee_id: string
          hourly_rate: number | null
          id: string
          net_pay: number | null
          notes: string | null
          overtime_hours: number | null
          overtime_pay: number | null
          payment_date: string | null
          payment_method: string | null
          period_end: string
          period_start: string
          status: string | null
          tax_amount: number | null
          total_hours: number | null
          updated_at: string | null
        }
        Insert: {
          base_pay?: number | null
          bonuses?: number | null
          branch_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deductions?: number | null
          employee_id: string
          hourly_rate?: number | null
          id?: string
          net_pay?: number | null
          notes?: string | null
          overtime_hours?: number | null
          overtime_pay?: number | null
          payment_date?: string | null
          payment_method?: string | null
          period_end: string
          period_start: string
          status?: string | null
          tax_amount?: number | null
          total_hours?: number | null
          updated_at?: string | null
        }
        Update: {
          base_pay?: number | null
          bonuses?: number | null
          branch_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deductions?: number | null
          employee_id?: string
          hourly_rate?: number | null
          id?: string
          net_pay?: number | null
          notes?: string | null
          overtime_hours?: number | null
          overtime_pay?: number | null
          payment_date?: string | null
          payment_method?: string | null
          period_end?: string
          period_start?: string
          status?: string | null
          tax_amount?: number | null
          total_hours?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payrolls_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payrolls_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          active: boolean | null
          clock_in_time: string | null
          created_at: string | null
          employee_id: string
          full_name: string
          id: string
        }
        Insert: {
          active?: boolean | null
          clock_in_time?: string | null
          created_at?: string | null
          employee_id: string
          full_name: string
          id: string
        }
        Update: {
          active?: boolean | null
          clock_in_time?: string | null
          created_at?: string | null
          employee_id?: string
          full_name?: string
          id?: string
        }
        Relationships: []
      }
      promotion_items: {
        Row: {
          category_id: string | null
          created_at: string | null
          id: string
          menu_item_id: string | null
          promotion_id: string | null
        }
        Insert: {
          category_id?: string | null
          created_at?: string | null
          id?: string
          menu_item_id?: string | null
          promotion_id?: string | null
        }
        Update: {
          category_id?: string | null
          created_at?: string | null
          id?: string
          menu_item_id?: string | null
          promotion_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "promotion_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotion_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotion_items_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "promotions"
            referencedColumns: ["id"]
          },
        ]
      }
      promotions: {
        Row: {
          active: boolean | null
          branch_id: string | null
          created_at: string | null
          description: string | null
          discount_value: number
          end_date: string
          id: string
          max_discount_amount: number | null
          min_order_amount: number | null
          name: string
          promotion_type: string
          start_date: string
        }
        Insert: {
          active?: boolean | null
          branch_id?: string | null
          created_at?: string | null
          description?: string | null
          discount_value?: number
          end_date: string
          id?: string
          max_discount_amount?: number | null
          min_order_amount?: number | null
          name: string
          promotion_type: string
          start_date: string
        }
        Update: {
          active?: boolean | null
          branch_id?: string | null
          created_at?: string | null
          description?: string | null
          discount_value?: number
          end_date?: string
          id?: string
          max_discount_amount?: number | null
          min_order_amount?: number | null
          name?: string
          promotion_type?: string
          start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotions_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_order_items: {
        Row: {
          created_at: string | null
          id: string
          inventory_component_id: string | null
          purchase_order_id: string | null
          quantity: number
          subtotal: number
          unit_price: number
        }
        Insert: {
          created_at?: string | null
          id?: string
          inventory_component_id?: string | null
          purchase_order_id?: string | null
          quantity: number
          subtotal: number
          unit_price: number
        }
        Update: {
          created_at?: string | null
          id?: string
          inventory_component_id?: string | null
          purchase_order_id?: string | null
          quantity?: number
          subtotal?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_order_items_inventory_component_id_fkey"
            columns: ["inventory_component_id"]
            isOneToOne: false
            referencedRelation: "inventory_components"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_items_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_orders: {
        Row: {
          branch_id: string | null
          created_at: string | null
          created_by: string | null
          expected_delivery: string | null
          id: string
          notes: string | null
          order_date: string | null
          order_number: string
          status: string | null
          supplier_id: string | null
          total_amount: number | null
        }
        Insert: {
          branch_id?: string | null
          created_at?: string | null
          created_by?: string | null
          expected_delivery?: string | null
          id?: string
          notes?: string | null
          order_date?: string | null
          order_number: string
          status?: string | null
          supplier_id?: string | null
          total_amount?: number | null
        }
        Update: {
          branch_id?: string | null
          created_at?: string | null
          created_by?: string | null
          expected_delivery?: string | null
          id?: string
          notes?: string | null
          order_date?: string | null
          order_number?: string
          status?: string | null
          supplier_id?: string | null
          total_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      recipes: {
        Row: {
          created_at: string | null
          id: string
          inventory_component_id: string
          menu_item_id: string
          modifier_option_id: string | null
          quantity_used: number
        }
        Insert: {
          created_at?: string | null
          id?: string
          inventory_component_id: string
          menu_item_id: string
          modifier_option_id?: string | null
          quantity_used: number
        }
        Update: {
          created_at?: string | null
          id?: string
          inventory_component_id?: string
          menu_item_id?: string
          modifier_option_id?: string | null
          quantity_used?: number
        }
        Relationships: [
          {
            foreignKeyName: "recipes_inventory_component_id_fkey"
            columns: ["inventory_component_id"]
            isOneToOne: false
            referencedRelation: "inventory_components"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipes_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipes_modifier_option_id_fkey"
            columns: ["modifier_option_id"]
            isOneToOne: false
            referencedRelation: "modifier_options"
            referencedColumns: ["id"]
          },
        ]
      }
      reservations: {
        Row: {
          branch_id: string | null
          created_at: string | null
          customer_id: string | null
          id: string
          party_size: number
          reservation_date: string
          special_requests: string | null
          status: string | null
          table_id: string | null
          updated_at: string | null
        }
        Insert: {
          branch_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          party_size: number
          reservation_date: string
          special_requests?: string | null
          status?: string | null
          table_id?: string | null
          updated_at?: string | null
        }
        Update: {
          branch_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          party_size?: number
          reservation_date?: string
          special_requests?: string | null
          status?: string | null
          table_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reservations_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "restaurant_tables"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_tables: {
        Row: {
          branch_id: string | null
          created_at: string | null
          current_order_id: string | null
          id: string
          seats: number
          status: string
          table_number: number
        }
        Insert: {
          branch_id?: string | null
          created_at?: string | null
          current_order_id?: string | null
          id?: string
          seats?: number
          status?: string
          table_number: number
        }
        Update: {
          branch_id?: string | null
          created_at?: string | null
          current_order_id?: string | null
          id?: string
          seats?: number
          status?: string
          table_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_tables_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_tables_current_order_id_fkey"
            columns: ["current_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      role_change_audit: {
        Row: {
          action: string
          changed_at: string
          changed_by: string
          id: string
          notes: string | null
          role: Database["public"]["Enums"]["app_role"]
          target_user_id: string
          user_id: string
        }
        Insert: {
          action: string
          changed_at?: string
          changed_by: string
          id?: string
          notes?: string | null
          role: Database["public"]["Enums"]["app_role"]
          target_user_id: string
          user_id: string
        }
        Update: {
          action?: string
          changed_at?: string
          changed_by?: string
          id?: string
          notes?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          target_user_id?: string
          user_id?: string
        }
        Relationships: []
      }
      shift_schedules: {
        Row: {
          branch_id: string | null
          created_at: string | null
          employee_id: string | null
          end_time: string
          id: string
          notes: string | null
          role: string | null
          shift_date: string
          start_time: string
          status: string | null
        }
        Insert: {
          branch_id?: string | null
          created_at?: string | null
          employee_id?: string | null
          end_time: string
          id?: string
          notes?: string | null
          role?: string | null
          shift_date: string
          start_time: string
          status?: string | null
        }
        Update: {
          branch_id?: string | null
          created_at?: string | null
          employee_id?: string | null
          end_time?: string
          id?: string
          notes?: string | null
          role?: string | null
          shift_date?: string
          start_time?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shift_schedules_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_schedules_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          active: boolean | null
          address: string | null
          contact_name: string | null
          created_at: string | null
          email: string | null
          id: string
          name: string
          phone: string
        }
        Insert: {
          active?: boolean | null
          address?: string | null
          contact_name?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          name: string
          phone: string
        }
        Update: {
          active?: boolean | null
          address?: string | null
          contact_name?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          name?: string
          phone?: string
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          attachments: Json | null
          created_at: string | null
          id: string
          is_internal: boolean | null
          message: string
          sender_id: string | null
          sender_type: string
          ticket_id: string
        }
        Insert: {
          attachments?: Json | null
          created_at?: string | null
          id?: string
          is_internal?: boolean | null
          message: string
          sender_id?: string | null
          sender_type: string
          ticket_id: string
        }
        Update: {
          attachments?: Json | null
          created_at?: string | null
          id?: string
          is_internal?: boolean | null
          message?: string
          sender_id?: string | null
          sender_type?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          ai_summary: string | null
          assigned_agent_id: string | null
          branch_id: string | null
          channel: string | null
          created_at: string | null
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          description: string
          id: string
          order_id: string | null
          priority: string | null
          resolved_at: string | null
          status: string | null
          subject: string
          tags: string[] | null
          ticket_number: string
          updated_at: string | null
        }
        Insert: {
          ai_summary?: string | null
          assigned_agent_id?: string | null
          branch_id?: string | null
          channel?: string | null
          created_at?: string | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          description: string
          id?: string
          order_id?: string | null
          priority?: string | null
          resolved_at?: string | null
          status?: string | null
          subject: string
          tags?: string[] | null
          ticket_number: string
          updated_at?: string | null
        }
        Update: {
          ai_summary?: string | null
          assigned_agent_id?: string | null
          branch_id?: string | null
          channel?: string | null
          created_at?: string | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          description?: string
          id?: string
          order_id?: string | null
          priority?: string | null
          resolved_at?: string | null
          status?: string | null
          subject?: string
          tags?: string[] | null
          ticket_number?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      user_2fa_secrets: {
        Row: {
          backup_codes: string[] | null
          created_at: string | null
          enabled: boolean | null
          id: string
          secret: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          backup_codes?: string[] | null
          created_at?: string | null
          enabled?: boolean | null
          id?: string
          secret: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          backup_codes?: string[] | null
          created_at?: string | null
          enabled?: boolean | null
          id?: string
          secret?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      daily_sales_report: {
        Row: {
          branch_id: string | null
          branch_name: string | null
          net_sales: number | null
          sale_date: string | null
          total_discounts: number | null
          total_orders: number | null
          total_sales: number | null
          total_tax: number | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      item_sales_report: {
        Row: {
          branch_id: string | null
          branch_name: string | null
          category_name: string | null
          item_name: string | null
          menu_item_id: string | null
          times_ordered: number | null
          total_quantity: number | null
          total_revenue: number | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      archive_old_orders: { Args: never; Returns: number }
      cleanup_old_audit_logs: { Args: never; Returns: undefined }
      cleanup_old_rate_limits: { Args: never; Returns: undefined }
      generate_ticket_number: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      promote_to_admin: { Args: { _user_id: string }; Returns: undefined }
      promote_to_manager: { Args: { _user_id: string }; Returns: undefined }
      run_data_retention_cleanup: { Args: never; Returns: Json }
    }
    Enums: {
      app_role: "manager" | "cashier" | "admin"
      kds_status: "pending" | "preparing" | "ready"
      modifier_type: "size" | "addon" | "remove"
      order_status:
        | "pending"
        | "preparing"
        | "ready"
        | "completed"
        | "cancelled"
      order_type: "dine_in" | "takeaway" | "drive_thru" | "delivery"
      payment_method: "cash" | "easypaisa" | "card"
      payment_status: "pending" | "completed" | "failed"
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
    Enums: {
      app_role: ["manager", "cashier", "admin"],
      kds_status: ["pending", "preparing", "ready"],
      modifier_type: ["size", "addon", "remove"],
      order_status: ["pending", "preparing", "ready", "completed", "cancelled"],
      order_type: ["dine_in", "takeaway", "drive_thru", "delivery"],
      payment_method: ["cash", "easypaisa", "card"],
      payment_status: ["pending", "completed", "failed"],
    },
  },
} as const
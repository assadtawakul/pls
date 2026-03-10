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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      account_closing_checklist_items: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          order_index: number | null
          organization_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          order_index?: number | null
          organization_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          order_index?: number | null
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_closing_checklist_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_feed: {
        Row: {
          activity_type: string
          created_at: string
          description: string
          employee_id: string | null
          id: string
          metadata: Json | null
          organization_id: string
          user_id: string | null
        }
        Insert: {
          activity_type: string
          created_at?: string
          description: string
          employee_id?: string | null
          id?: string
          metadata?: Json | null
          organization_id: string
          user_id?: string | null
        }
        Update: {
          activity_type?: string
          created_at?: string
          description?: string
          employee_id?: string | null
          id?: string
          metadata?: Json | null
          organization_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_feed_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_feed_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      announcement_acknowledgments: {
        Row: {
          acknowledged_at: string
          announcement_id: string
          employee_id: string
          id: string
          organization_id: string
        }
        Insert: {
          acknowledged_at?: string
          announcement_id: string
          employee_id: string
          id?: string
          organization_id: string
        }
        Update: {
          acknowledged_at?: string
          announcement_id?: string
          employee_id?: string
          id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcement_acknowledgments_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "announcements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcement_acknowledgments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcement_acknowledgments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          department: string | null
          expiry_date: string | null
          id: string
          is_active: boolean
          organization_id: string
          priority: string
          publish_date: string
          title: string
          updated_at: string
        }
        Insert: {
          content: string
          created_at?: string
          created_by?: string | null
          department?: string | null
          expiry_date?: string | null
          id?: string
          is_active?: boolean
          organization_id: string
          priority?: string
          publish_date?: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          department?: string | null
          expiry_date?: string | null
          id?: string
          is_active?: boolean
          organization_id?: string
          priority?: string
          publish_date?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_events: {
        Row: {
          asset_id: string
          created_at: string
          event_type: Database["public"]["Enums"]["asset_event_type"]
          id: string
          new_value: Json | null
          notes: string | null
          performed_by: string | null
          previous_value: Json | null
        }
        Insert: {
          asset_id: string
          created_at?: string
          event_type: Database["public"]["Enums"]["asset_event_type"]
          id?: string
          new_value?: Json | null
          notes?: string | null
          performed_by?: string | null
          previous_value?: Json | null
        }
        Update: {
          asset_id?: string
          created_at?: string
          event_type?: Database["public"]["Enums"]["asset_event_type"]
          id?: string
          new_value?: Json | null
          notes?: string | null
          performed_by?: string | null
          previous_value?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_events_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_events_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_inventory: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          location_id: string | null
          min_quantity: number | null
          name: string
          organization_id: string
          quantity: number
          sku: string | null
          unit_cost: number | null
          updated_at: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          location_id?: string | null
          min_quantity?: number | null
          name: string
          organization_id: string
          quantity?: number
          sku?: string | null
          unit_cost?: number | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          location_id?: string | null
          min_quantity?: number | null
          name?: string
          organization_id?: string
          quantity?: number
          sku?: string | null
          unit_cost?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_inventory_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "asset_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_inventory_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_locations: {
        Row: {
          address: string | null
          city: string | null
          country: string | null
          created_at: string
          id: string
          is_active: boolean | null
          latitude: number | null
          longitude: number | null
          name: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_locations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_reservations: {
        Row: {
          asset_id: string
          created_at: string
          end_date: string
          id: string
          notes: string | null
          reserved_by: string
          start_date: string
          status: string
          updated_at: string
        }
        Insert: {
          asset_id: string
          created_at?: string
          end_date: string
          id?: string
          notes?: string | null
          reserved_by: string
          start_date: string
          status?: string
          updated_at?: string
        }
        Update: {
          asset_id?: string
          created_at?: string
          end_date?: string
          id?: string
          notes?: string | null
          reserved_by?: string
          start_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_reservations_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_reservations_reserved_by_fkey"
            columns: ["reserved_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_services: {
        Row: {
          asset_id: string
          cost: number | null
          created_at: string
          description: string | null
          id: string
          next_service_date: string | null
          notes: string | null
          performed_by: string | null
          performed_by_employee_id: string | null
          service_date: string
          service_type: Database["public"]["Enums"]["asset_service_type"]
        }
        Insert: {
          asset_id: string
          cost?: number | null
          created_at?: string
          description?: string | null
          id?: string
          next_service_date?: string | null
          notes?: string | null
          performed_by?: string | null
          performed_by_employee_id?: string | null
          service_date: string
          service_type: Database["public"]["Enums"]["asset_service_type"]
        }
        Update: {
          asset_id?: string
          cost?: number | null
          created_at?: string
          description?: string | null
          id?: string
          next_service_date?: string | null
          notes?: string | null
          performed_by?: string | null
          performed_by_employee_id?: string | null
          service_date?: string
          service_type?: Database["public"]["Enums"]["asset_service_type"]
        }
        Relationships: [
          {
            foreignKeyName: "asset_services_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_services_performed_by_employee_id_fkey"
            columns: ["performed_by_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          asset_number: string
          asset_type: string | null
          assigned_mobile_number: string | null
          assigned_to: string | null
          brand: string | null
          checkin_due_date: string | null
          checkout_date: string | null
          condition: Database["public"]["Enums"]["asset_condition"] | null
          created_at: string
          custom_fields: Json | null
          description: string | null
          device_generation: string | null
          group_name: string | null
          hard_disk: string | null
          id: string
          imei_1: string | null
          imei_2: string | null
          install_os: string | null
          known_issues: string | null
          last_service_date: string | null
          location_id: string | null
          name: string
          organization_id: string
          product_model: string | null
          purchase_date: string | null
          purchase_price: number | null
          ram: string | null
          serial_number: string | null
          status: Database["public"]["Enums"]["asset_status"]
          storage: string | null
          subgroup: string | null
          upcoming_service_date: string | null
          updated_at: string
          warranty_expiry: string | null
          wifi_mac_address: string | null
        }
        Insert: {
          asset_number: string
          asset_type?: string | null
          assigned_mobile_number?: string | null
          assigned_to?: string | null
          brand?: string | null
          checkin_due_date?: string | null
          checkout_date?: string | null
          condition?: Database["public"]["Enums"]["asset_condition"] | null
          created_at?: string
          custom_fields?: Json | null
          description?: string | null
          device_generation?: string | null
          group_name?: string | null
          hard_disk?: string | null
          id?: string
          imei_1?: string | null
          imei_2?: string | null
          install_os?: string | null
          known_issues?: string | null
          last_service_date?: string | null
          location_id?: string | null
          name: string
          organization_id: string
          product_model?: string | null
          purchase_date?: string | null
          purchase_price?: number | null
          ram?: string | null
          serial_number?: string | null
          status?: Database["public"]["Enums"]["asset_status"]
          storage?: string | null
          subgroup?: string | null
          upcoming_service_date?: string | null
          updated_at?: string
          warranty_expiry?: string | null
          wifi_mac_address?: string | null
        }
        Update: {
          asset_number?: string
          asset_type?: string | null
          assigned_mobile_number?: string | null
          assigned_to?: string | null
          brand?: string | null
          checkin_due_date?: string | null
          checkout_date?: string | null
          condition?: Database["public"]["Enums"]["asset_condition"] | null
          created_at?: string
          custom_fields?: Json | null
          description?: string | null
          device_generation?: string | null
          group_name?: string | null
          hard_disk?: string | null
          id?: string
          imei_1?: string | null
          imei_2?: string | null
          install_os?: string | null
          known_issues?: string | null
          last_service_date?: string | null
          location_id?: string | null
          name?: string
          organization_id?: string
          product_model?: string | null
          purchase_date?: string | null
          purchase_price?: number | null
          ram?: string | null
          serial_number?: string | null
          status?: Database["public"]["Enums"]["asset_status"]
          storage?: string | null
          subgroup?: string | null
          upcoming_service_date?: string | null
          updated_at?: string
          warranty_expiry?: string | null
          wifi_mac_address?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assets_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "asset_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          biometric_raw_log_id: string | null
          break_duration: number | null
          check_in: string | null
          check_out: string | null
          created_at: string
          date: string
          employee_id: string
          id: string
          is_locked: boolean | null
          notes: string | null
          organization_id: string
          round: number
          source: string | null
          status: Database["public"]["Enums"]["attendance_status"]
        }
        Insert: {
          biometric_raw_log_id?: string | null
          break_duration?: number | null
          check_in?: string | null
          check_out?: string | null
          created_at?: string
          date?: string
          employee_id: string
          id?: string
          is_locked?: boolean | null
          notes?: string | null
          organization_id: string
          round?: number
          source?: string | null
          status?: Database["public"]["Enums"]["attendance_status"]
        }
        Update: {
          biometric_raw_log_id?: string | null
          break_duration?: number | null
          check_in?: string | null
          check_out?: string | null
          created_at?: string
          date?: string
          employee_id?: string
          id?: string
          is_locked?: boolean | null
          notes?: string | null
          organization_id?: string
          round?: number
          source?: string | null
          status?: Database["public"]["Enums"]["attendance_status"]
        }
        Relationships: [
          {
            foreignKeyName: "attendance_biometric_raw_log_id_fkey"
            columns: ["biometric_raw_log_id"]
            isOneToOne: false
            referencedRelation: "biometric_raw_logs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      biometric_devices: {
        Row: {
          connection_mode: Database["public"]["Enums"]["biometric_connection_mode"]
          created_at: string
          credentials_encrypted: string | null
          device_brand: string
          device_name: string
          id: string
          ip_address: string
          is_active: boolean
          last_connected_at: string | null
          organization_id: string
          port: number
          serial_number: string | null
          status: Database["public"]["Enums"]["biometric_device_status"]
          updated_at: string
        }
        Insert: {
          connection_mode?: Database["public"]["Enums"]["biometric_connection_mode"]
          created_at?: string
          credentials_encrypted?: string | null
          device_brand?: string
          device_name: string
          id?: string
          ip_address: string
          is_active?: boolean
          last_connected_at?: string | null
          organization_id: string
          port?: number
          serial_number?: string | null
          status?: Database["public"]["Enums"]["biometric_device_status"]
          updated_at?: string
        }
        Update: {
          connection_mode?: Database["public"]["Enums"]["biometric_connection_mode"]
          created_at?: string
          credentials_encrypted?: string | null
          device_brand?: string
          device_name?: string
          id?: string
          ip_address?: string
          is_active?: boolean
          last_connected_at?: string | null
          organization_id?: string
          port?: number
          serial_number?: string | null
          status?: Database["public"]["Enums"]["biometric_device_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "biometric_devices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      biometric_raw_logs: {
        Row: {
          attendance_id: string | null
          biometric_id: string
          created_at: string
          device_id: string
          employee_id: string | null
          id: string
          organization_id: string
          processed: boolean
          punch_timestamp: string
          punch_type: Database["public"]["Enums"]["biometric_punch_type"] | null
          raw_data: Json | null
        }
        Insert: {
          attendance_id?: string | null
          biometric_id: string
          created_at?: string
          device_id: string
          employee_id?: string | null
          id?: string
          organization_id: string
          processed?: boolean
          punch_timestamp: string
          punch_type?:
            | Database["public"]["Enums"]["biometric_punch_type"]
            | null
          raw_data?: Json | null
        }
        Update: {
          attendance_id?: string | null
          biometric_id?: string
          created_at?: string
          device_id?: string
          employee_id?: string | null
          id?: string
          organization_id?: string
          processed?: boolean
          punch_timestamp?: string
          punch_type?:
            | Database["public"]["Enums"]["biometric_punch_type"]
            | null
          raw_data?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "biometric_raw_logs_attendance_id_fkey"
            columns: ["attendance_id"]
            isOneToOne: false
            referencedRelation: "attendance"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "biometric_raw_logs_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "biometric_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "biometric_raw_logs_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "biometric_raw_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      biometric_sync_logs: {
        Row: {
          created_at: string
          date_range_end: string | null
          date_range_start: string | null
          device_id: string | null
          device_name: string | null
          error_details: Json | null
          error_message: string | null
          id: string
          organization_id: string
          records_failed: number | null
          records_fetched: number | null
          records_processed: number | null
          status: Database["public"]["Enums"]["biometric_sync_status"]
          sync_ended_at: string | null
          sync_started_at: string
          sync_type: string | null
        }
        Insert: {
          created_at?: string
          date_range_end?: string | null
          date_range_start?: string | null
          device_id?: string | null
          device_name?: string | null
          error_details?: Json | null
          error_message?: string | null
          id?: string
          organization_id: string
          records_failed?: number | null
          records_fetched?: number | null
          records_processed?: number | null
          status?: Database["public"]["Enums"]["biometric_sync_status"]
          sync_ended_at?: string | null
          sync_started_at?: string
          sync_type?: string | null
        }
        Update: {
          created_at?: string
          date_range_end?: string | null
          date_range_start?: string | null
          device_id?: string | null
          device_name?: string | null
          error_details?: Json | null
          error_message?: string | null
          id?: string
          organization_id?: string
          records_failed?: number | null
          records_fetched?: number | null
          records_processed?: number | null
          status?: Database["public"]["Enums"]["biometric_sync_status"]
          sync_ended_at?: string | null
          sync_started_at?: string
          sync_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "biometric_sync_logs_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "biometric_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "biometric_sync_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      biometric_sync_settings: {
        Row: {
          auto_sync_enabled: boolean
          created_at: string
          id: string
          last_sync_at: string | null
          organization_id: string
          sync_frequency_minutes: number
          updated_at: string
        }
        Insert: {
          auto_sync_enabled?: boolean
          created_at?: string
          id?: string
          last_sync_at?: string | null
          organization_id: string
          sync_frequency_minutes?: number
          updated_at?: string
        }
        Update: {
          auto_sync_enabled?: boolean
          created_at?: string
          id?: string
          last_sync_at?: string | null
          organization_id?: string
          sync_frequency_minutes?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "biometric_sync_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          address1: string | null
          address1_encrypted: string | null
          address2: string | null
          city: string | null
          company: string | null
          company_id: string | null
          country: string | null
          created_at: string
          description: string | null
          email: string | null
          email_encrypted: string | null
          id: string
          industry: string | null
          name: string
          notes: string | null
          notes_encrypted: string | null
          organization_id: string
          phone: string | null
          phone_encrypted: string | null
          status: Database["public"]["Enums"]["client_status"]
          timezone: string | null
          type: string | null
          updated_at: string
          zip_code: string | null
        }
        Insert: {
          address1?: string | null
          address1_encrypted?: string | null
          address2?: string | null
          city?: string | null
          company?: string | null
          company_id?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          email_encrypted?: string | null
          id?: string
          industry?: string | null
          name: string
          notes?: string | null
          notes_encrypted?: string | null
          organization_id: string
          phone?: string | null
          phone_encrypted?: string | null
          status?: Database["public"]["Enums"]["client_status"]
          timezone?: string | null
          type?: string | null
          updated_at?: string
          zip_code?: string | null
        }
        Update: {
          address1?: string | null
          address1_encrypted?: string | null
          address2?: string | null
          city?: string | null
          company?: string | null
          company_id?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          email_encrypted?: string | null
          id?: string
          industry?: string | null
          name?: string
          notes?: string | null
          notes_encrypted?: string | null
          organization_id?: string
          phone?: string | null
          phone_encrypted?: string | null
          status?: Database["public"]["Enums"]["client_status"]
          timezone?: string | null
          type?: string | null
          updated_at?: string
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clients_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          address: string | null
          city: string | null
          country: string | null
          created_at: string | null
          description: string | null
          email: string | null
          id: string
          industry: string | null
          name: string
          organization_id: string
          phone: string | null
          status: string | null
          updated_at: string | null
          website: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          description?: string | null
          email?: string | null
          id?: string
          industry?: string | null
          name: string
          organization_id: string
          phone?: string | null
          status?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          description?: string | null
          email?: string | null
          id?: string
          industry?: string | null
          name?: string
          organization_id?: string
          phone?: string | null
          status?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "companies_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      credential_requests: {
        Row: {
          assigned_credentials: Json | null
          created_at: string | null
          credential_type: string
          employee_id: string
          id: string
          organization_id: string
          project_id: string | null
          reason: string | null
          rejection_reason: string | null
          requested_by: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          assigned_credentials?: Json | null
          created_at?: string | null
          credential_type: string
          employee_id: string
          id?: string
          organization_id: string
          project_id?: string | null
          reason?: string | null
          rejection_reason?: string | null
          requested_by: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          assigned_credentials?: Json | null
          created_at?: string | null
          credential_type?: string
          employee_id?: string
          id?: string
          organization_id?: string
          project_id?: string | null
          reason?: string | null
          rejection_reason?: string | null
          requested_by?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credential_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credential_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credential_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credential_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credential_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_report_items: {
        Row: {
          created_at: string | null
          description: string | null
          hours: number
          id: string
          is_productive: boolean | null
          project_id: string | null
          project_name: string
          report_id: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          hours: number
          id?: string
          is_productive?: boolean | null
          project_id?: string | null
          project_name: string
          report_id: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          hours?: number
          id?: string
          is_productive?: boolean | null
          project_id?: string | null
          project_name?: string
          report_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_report_items_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_report_items_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "daily_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_reports: {
        Row: {
          break_minutes: number | null
          created_at: string | null
          employee_id: string
          id: string
          net_work_hours: number
          notes: string | null
          organization_id: string
          report_date: string
          status: string | null
          title: string
          total_work_hours: number
          updated_at: string | null
        }
        Insert: {
          break_minutes?: number | null
          created_at?: string | null
          employee_id: string
          id?: string
          net_work_hours?: number
          notes?: string | null
          organization_id: string
          report_date?: string
          status?: string | null
          title: string
          total_work_hours?: number
          updated_at?: string | null
        }
        Update: {
          break_minutes?: number | null
          created_at?: string | null
          employee_id?: string
          id?: string
          net_work_hours?: number
          notes?: string | null
          organization_id?: string
          report_date?: string
          status?: string | null
          title?: string
          total_work_hours?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_reports_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_reports_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      department_leaders: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          created_at: string
          department: Database["public"]["Enums"]["department_type"]
          id: string
          organization_id: string
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          created_at?: string
          department: Database["public"]["Enums"]["department_type"]
          id?: string
          organization_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          created_at?: string
          department?: Database["public"]["Enums"]["department_type"]
          id?: string
          organization_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "department_leaders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          head_employee_id: string | null
          id: string
          is_active: boolean | null
          name: string
          organization_id: string
          parent_department_id: string | null
          updated_at: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          head_employee_id?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          organization_id: string
          parent_department_id?: string | null
          updated_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          head_employee_id?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          organization_id?: string
          parent_department_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "departments_head_employee_id_fkey"
            columns: ["head_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departments_parent_department_id_fkey"
            columns: ["parent_department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      designation_kpis: {
        Row: {
          created_at: string
          designation_id: string
          display_order: number
          id: string
          kpi_name: string
          organization_id: string
          weight: number
        }
        Insert: {
          created_at?: string
          designation_id: string
          display_order?: number
          id?: string
          kpi_name: string
          organization_id: string
          weight: number
        }
        Update: {
          created_at?: string
          designation_id?: string
          display_order?: number
          id?: string
          kpi_name?: string
          organization_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "designation_kpis_designation_id_fkey"
            columns: ["designation_id"]
            isOneToOne: false
            referencedRelation: "designations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "designation_kpis_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      designations: {
        Row: {
          created_at: string
          department: string | null
          id: string
          is_active: boolean | null
          name: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          department?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          department?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "designations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      device_api_keys: {
        Row: {
          created_at: string
          created_by: string | null
          device_identifier: string | null
          device_name: string
          id: string
          is_active: boolean
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          organization_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          device_identifier?: string | null
          device_name: string
          id?: string
          is_active?: boolean
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          organization_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          device_identifier?: string | null
          device_name?: string
          id?: string
          is_active?: boolean
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_api_keys_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_api_keys_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      device_sync_logs: {
        Row: {
          api_key_id: string | null
          created_at: string
          device_identifier: string | null
          entries_processed: number
          entries_received: number
          entries_skipped: number
          id: string
          ip_address: string | null
          organization_id: string
          request_payload: Json | null
          response_payload: Json | null
        }
        Insert: {
          api_key_id?: string | null
          created_at?: string
          device_identifier?: string | null
          entries_processed?: number
          entries_received?: number
          entries_skipped?: number
          id?: string
          ip_address?: string | null
          organization_id: string
          request_payload?: Json | null
          response_payload?: Json | null
        }
        Update: {
          api_key_id?: string | null
          created_at?: string
          device_identifier?: string | null
          entries_processed?: number
          entries_received?: number
          entries_skipped?: number
          id?: string
          ip_address?: string | null
          organization_id?: string
          request_payload?: Json | null
          response_payload?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "device_sync_logs_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "device_api_keys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_sync_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      email_action_tokens: {
        Row: {
          action_type: string
          created_at: string | null
          created_by: string | null
          entity_id: string
          entity_type: string
          expires_at: string
          id: string
          processed_action: string | null
          processed_at: string | null
          token: string
          used_at: string | null
        }
        Insert: {
          action_type: string
          created_at?: string | null
          created_by?: string | null
          entity_id: string
          entity_type: string
          expires_at: string
          id?: string
          processed_action?: string | null
          processed_at?: string | null
          token: string
          used_at?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string | null
          created_by?: string | null
          entity_id?: string
          entity_type?: string
          expires_at?: string
          id?: string
          processed_action?: string | null
          processed_at?: string | null
          token?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_action_tokens_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      email_configurations: {
        Row: {
          available_placeholders: Json | null
          body_template: string | null
          created_at: string | null
          description: string | null
          has_action_buttons: boolean | null
          id: string
          is_enabled: boolean | null
          name: string
          notification_type: string
          organization_id: string
          subject_template: string
          updated_at: string | null
        }
        Insert: {
          available_placeholders?: Json | null
          body_template?: string | null
          created_at?: string | null
          description?: string | null
          has_action_buttons?: boolean | null
          id?: string
          is_enabled?: boolean | null
          name: string
          notification_type: string
          organization_id: string
          subject_template: string
          updated_at?: string | null
        }
        Update: {
          available_placeholders?: Json | null
          body_template?: string | null
          created_at?: string | null
          description?: string | null
          has_action_buttons?: boolean | null
          id?: string
          is_enabled?: boolean | null
          name?: string
          notification_type?: string
          organization_id?: string
          subject_template?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_configurations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      email_distribution_lists: {
        Row: {
          created_at: string
          department: Database["public"]["Enums"]["department_type"]
          emails: string[]
          id: string
          name: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          department: Database["public"]["Enums"]["department_type"]
          emails?: string[]
          id?: string
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          department?: Database["public"]["Enums"]["department_type"]
          emails?: string[]
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_distribution_lists_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      email_notification_preferences: {
        Row: {
          created_at: string | null
          employee_id: string
          enabled: boolean | null
          id: string
          notification_type: string
          organization_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          employee_id: string
          enabled?: boolean | null
          id?: string
          notification_type: string
          organization_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          employee_id?: string
          enabled?: boolean | null
          id?: string
          notification_type?: string
          organization_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_notification_preferences_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_notification_preferences_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      email_notifications_log: {
        Row: {
          created_at: string | null
          error_message: string | null
          id: string
          metadata: Json | null
          notification_type: string
          organization_id: string
          recipient_email: string
          recipient_id: string | null
          sent_at: string | null
          status: string | null
          subject: string
        }
        Insert: {
          created_at?: string | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          notification_type: string
          organization_id: string
          recipient_email: string
          recipient_id?: string | null
          sent_at?: string | null
          status?: string | null
          subject: string
        }
        Update: {
          created_at?: string | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          notification_type?: string
          organization_id?: string
          recipient_email?: string
          recipient_id?: string | null
          sent_at?: string | null
          status?: string | null
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_notifications_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_notifications_log_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_account_closing: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          checklist: Json | null
          created_at: string | null
          employee_id: string
          id: string
          organization_id: string
          status: string | null
          updated_at: string | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          checklist?: Json | null
          created_at?: string | null
          employee_id: string
          id?: string
          organization_id: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          checklist?: Json | null
          created_at?: string | null
          employee_id?: string
          id?: string
          organization_id?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_account_closing_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_account_closing_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_account_closing_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_assets: {
        Row: {
          asset_name: string
          asset_type: string
          assigned_date: string | null
          condition: string | null
          created_at: string | null
          employee_id: string
          id: string
          notes: string | null
          organization_id: string
          return_date: string | null
          serial_number: string | null
          updated_at: string | null
        }
        Insert: {
          asset_name: string
          asset_type: string
          assigned_date?: string | null
          condition?: string | null
          created_at?: string | null
          employee_id: string
          id?: string
          notes?: string | null
          organization_id: string
          return_date?: string | null
          serial_number?: string | null
          updated_at?: string | null
        }
        Update: {
          asset_name?: string
          asset_type?: string
          assigned_date?: string | null
          condition?: string | null
          created_at?: string | null
          employee_id?: string
          id?: string
          notes?: string | null
          organization_id?: string
          return_date?: string | null
          serial_number?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_assets_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_assets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_career_history: {
        Row: {
          created_at: string
          department: string | null
          employee_id: string
          end_date: string | null
          id: string
          is_current: boolean | null
          location: string | null
          role_title: string
          start_date: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          department?: string | null
          employee_id: string
          end_date?: string | null
          id?: string
          is_current?: boolean | null
          location?: string | null
          role_title: string
          start_date: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          department?: string | null
          employee_id?: string
          end_date?: string | null
          id?: string
          is_current?: boolean | null
          location?: string | null
          role_title?: string
          start_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_career_history_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_change_requests: {
        Row: {
          created_at: string
          current_value: string | null
          employee_id: string
          field_name: string
          id: string
          reason: string | null
          requested_by: string
          requested_value: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          current_value?: string | null
          employee_id: string
          field_name: string
          id?: string
          reason?: string | null
          requested_by: string
          requested_value: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_value?: string | null
          employee_id?: string
          field_name?: string
          id?: string
          reason?: string | null
          requested_by?: string
          requested_value?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_change_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_daily_tags: {
        Row: {
          created_at: string
          created_by: string | null
          employee_id: string
          id: string
          notes: string | null
          organization_id: string
          tag_date: string
          tag_type: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          employee_id: string
          id?: string
          notes?: string | null
          organization_id: string
          tag_date: string
          tag_type: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          employee_id?: string
          id?: string
          notes?: string | null
          organization_id?: string
          tag_date?: string
          tag_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_daily_tags_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_daily_tags_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_daily_tags_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_documents: {
        Row: {
          created_at: string
          document_type: string
          employee_id: string
          file_name: string
          file_url: string
          id: string
          organization_id: string
          uploaded_at: string
          verified: boolean | null
          verified_by: string | null
        }
        Insert: {
          created_at?: string
          document_type: string
          employee_id: string
          file_name: string
          file_url: string
          id?: string
          organization_id: string
          uploaded_at?: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          document_type?: string
          employee_id?: string
          file_name?: string
          file_url?: string
          id?: string
          organization_id?: string
          uploaded_at?: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_documents_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_documents_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_education: {
        Row: {
          cgpa: number | null
          completion_year: number | null
          created_at: string
          degree: string
          employee_id: string
          field_of_study: string | null
          id: string
          university: string
          updated_at: string
        }
        Insert: {
          cgpa?: number | null
          completion_year?: number | null
          created_at?: string
          degree: string
          employee_id: string
          field_of_study?: string | null
          id?: string
          university: string
          updated_at?: string
        }
        Update: {
          cgpa?: number | null
          completion_year?: number | null
          created_at?: string
          degree?: string
          employee_id?: string
          field_of_study?: string | null
          id?: string
          university?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_education_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_feedback_kpi_ratings: {
        Row: {
          created_at: string
          feedback_id: string
          id: string
          kpi_id: string
          star_rating: number
        }
        Insert: {
          created_at?: string
          feedback_id: string
          id?: string
          kpi_id: string
          star_rating: number
        }
        Update: {
          created_at?: string
          feedback_id?: string
          id?: string
          kpi_id?: string
          star_rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "employee_feedback_kpi_ratings_feedback_id_fkey"
            columns: ["feedback_id"]
            isOneToOne: false
            referencedRelation: "employee_monthly_feedback"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_feedback_kpi_ratings_kpi_id_fkey"
            columns: ["kpi_id"]
            isOneToOne: false
            referencedRelation: "designation_kpis"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_feedback_requests: {
        Row: {
          created_at: string | null
          employee_id: string
          feedback_text: string | null
          id: string
          manager_id: string
          organization_id: string
          rating: number | null
          requested_at: string | null
          responded_at: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          employee_id: string
          feedback_text?: string | null
          id?: string
          manager_id: string
          organization_id: string
          rating?: number | null
          requested_at?: string | null
          responded_at?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          employee_id?: string
          feedback_text?: string | null
          id?: string
          manager_id?: string
          organization_id?: string
          rating?: number | null
          requested_at?: string | null
          responded_at?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_feedback_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_feedback_requests_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_feedback_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_monthly_feedback: {
        Row: {
          comment: string | null
          created_at: string
          cycle_id: string
          designation_id: string | null
          designation_snapshot: string | null
          employee_id: string
          id: string
          manager_id: string
          status: string
          submitted_at: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string
          cycle_id: string
          designation_id?: string | null
          designation_snapshot?: string | null
          employee_id: string
          id?: string
          manager_id: string
          status?: string
          submitted_at?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          cycle_id?: string
          designation_id?: string | null
          designation_snapshot?: string | null
          employee_id?: string
          id?: string
          manager_id?: string
          status?: string
          submitted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_monthly_feedback_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "monthly_feedback_cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_monthly_feedback_designation_id_fkey"
            columns: ["designation_id"]
            isOneToOne: false
            referencedRelation: "designations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_monthly_feedback_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_monthly_feedback_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_notification_log: {
        Row: {
          created_at: string
          employee_id: string
          id: string
          metadata: Json
          notification_type: string
          organization_id: string
          target_date: string | null
        }
        Insert: {
          created_at?: string
          employee_id: string
          id?: string
          metadata?: Json
          notification_type: string
          organization_id: string
          target_date?: string | null
        }
        Update: {
          created_at?: string
          employee_id?: string
          id?: string
          metadata?: Json
          notification_type?: string
          organization_id?: string
          target_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_notification_log_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_notification_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_onboarding: {
        Row: {
          completed_at: string | null
          created_at: string
          employee_id: string
          id: string
          is_completed: boolean | null
          notes: string | null
          task_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          employee_id: string
          id?: string
          is_completed?: boolean | null
          notes?: string | null
          task_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          employee_id?: string
          id?: string
          is_completed?: boolean | null
          notes?: string | null
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_onboarding_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_onboarding_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "onboarding_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_perks: {
        Row: {
          created_at: string
          employee_id: string
          id: string
          insurance_eligible: boolean | null
          late_sitting_compensation_eligible: boolean | null
          leave_encashment_eligible: boolean | null
          marriage_bonus_eligible: boolean | null
          provident_fund_eligible: boolean | null
          star_of_month_eligible: boolean | null
          updated_at: string
          weekend_compensation_eligible: boolean | null
        }
        Insert: {
          created_at?: string
          employee_id: string
          id?: string
          insurance_eligible?: boolean | null
          late_sitting_compensation_eligible?: boolean | null
          leave_encashment_eligible?: boolean | null
          marriage_bonus_eligible?: boolean | null
          provident_fund_eligible?: boolean | null
          star_of_month_eligible?: boolean | null
          updated_at?: string
          weekend_compensation_eligible?: boolean | null
        }
        Update: {
          created_at?: string
          employee_id?: string
          id?: string
          insurance_eligible?: boolean | null
          late_sitting_compensation_eligible?: boolean | null
          leave_encashment_eligible?: boolean | null
          marriage_bonus_eligible?: boolean | null
          provident_fund_eligible?: boolean | null
          star_of_month_eligible?: boolean | null
          updated_at?: string
          weekend_compensation_eligible?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_perks_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: true
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_personal_info: {
        Row: {
          address_verified: boolean | null
          bank_account_number: string | null
          blood_group: string | null
          city: string | null
          cnic_expiry_date: string | null
          cnic_number: string | null
          created_at: string
          current_address: string | null
          date_of_birth: string | null
          emergency_contact_name: string | null
          emergency_contact_number: string | null
          emergency_contact_relationship: string | null
          employee_id: string
          father_name: string | null
          gender: string | null
          home_number: string | null
          id: string
          marital_status: string | null
          marriage_date: string | null
          mobile_verified: boolean | null
          name_on_cnic: string | null
          ntn: string | null
          permanent_address: string | null
          personal_email: string | null
          primary_mobile: string | null
          secondary_mobile: string | null
          updated_at: string
          vehicle_number: string | null
          vehicle_type: string | null
        }
        Insert: {
          address_verified?: boolean | null
          bank_account_number?: string | null
          blood_group?: string | null
          city?: string | null
          cnic_expiry_date?: string | null
          cnic_number?: string | null
          created_at?: string
          current_address?: string | null
          date_of_birth?: string | null
          emergency_contact_name?: string | null
          emergency_contact_number?: string | null
          emergency_contact_relationship?: string | null
          employee_id: string
          father_name?: string | null
          gender?: string | null
          home_number?: string | null
          id?: string
          marital_status?: string | null
          marriage_date?: string | null
          mobile_verified?: boolean | null
          name_on_cnic?: string | null
          ntn?: string | null
          permanent_address?: string | null
          personal_email?: string | null
          primary_mobile?: string | null
          secondary_mobile?: string | null
          updated_at?: string
          vehicle_number?: string | null
          vehicle_type?: string | null
        }
        Update: {
          address_verified?: boolean | null
          bank_account_number?: string | null
          blood_group?: string | null
          city?: string | null
          cnic_expiry_date?: string | null
          cnic_number?: string | null
          created_at?: string
          current_address?: string | null
          date_of_birth?: string | null
          emergency_contact_name?: string | null
          emergency_contact_number?: string | null
          emergency_contact_relationship?: string | null
          employee_id?: string
          father_name?: string | null
          gender?: string | null
          home_number?: string | null
          id?: string
          marital_status?: string | null
          marriage_date?: string | null
          mobile_verified?: boolean | null
          name_on_cnic?: string | null
          ntn?: string | null
          permanent_address?: string | null
          personal_email?: string | null
          primary_mobile?: string | null
          secondary_mobile?: string | null
          updated_at?: string
          vehicle_number?: string | null
          vehicle_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_personal_info_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: true
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_professional_info: {
        Row: {
          created_at: string
          employee_id: string
          employment_status: string | null
          experience_at_pl: number | null
          experience_before_pl: number | null
          id: string
          line_director_id: string | null
          line_engagement_manager_id: string | null
          line_project_manager_id: string | null
          office_start_time: string | null
          permanent_date: string | null
          reporting_office: string | null
          reporting_office_location: string | null
          required_working_hours: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          employee_id: string
          employment_status?: string | null
          experience_at_pl?: number | null
          experience_before_pl?: number | null
          id?: string
          line_director_id?: string | null
          line_engagement_manager_id?: string | null
          line_project_manager_id?: string | null
          office_start_time?: string | null
          permanent_date?: string | null
          reporting_office?: string | null
          reporting_office_location?: string | null
          required_working_hours?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          employee_id?: string
          employment_status?: string | null
          experience_at_pl?: number | null
          experience_before_pl?: number | null
          id?: string
          line_director_id?: string | null
          line_engagement_manager_id?: string | null
          line_project_manager_id?: string | null
          office_start_time?: string | null
          permanent_date?: string | null
          reporting_office?: string | null
          reporting_office_location?: string | null
          required_working_hours?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_professional_info_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: true
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_professional_info_line_director_id_fkey"
            columns: ["line_director_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_professional_info_line_engagement_manager_id_fkey"
            columns: ["line_engagement_manager_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_professional_info_line_project_manager_id_fkey"
            columns: ["line_project_manager_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_skills: {
        Row: {
          created_at: string
          employee_id: string
          id: string
          is_primary: boolean | null
          proficiency: string | null
          skill_id: string
          years_experience: number | null
        }
        Insert: {
          created_at?: string
          employee_id: string
          id?: string
          is_primary?: boolean | null
          proficiency?: string | null
          skill_id: string
          years_experience?: number | null
        }
        Update: {
          created_at?: string
          employee_id?: string
          id?: string
          is_primary?: boolean | null
          proficiency?: string | null
          skill_id?: string
          years_experience?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_skills_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_skills_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_tech_stack: {
        Row: {
          category: string
          created_at: string
          employee_id: string
          id: string
          proficiency_level: string | null
          technologies: string[]
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          employee_id: string
          id?: string
          proficiency_level?: string | null
          technologies?: string[]
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          employee_id?: string
          id?: string
          proficiency_level?: string | null
          technologies?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_tech_stack_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          avatar_url: string | null
          biometric_id: string | null
          biometric_registered: boolean | null
          created_at: string
          department: Database["public"]["Enums"]["department_type"]
          designation: string | null
          designation_id: string | null
          email: string
          employee_code: string
          employee_role: Database["public"]["Enums"]["employee_role"] | null
          exit_date: string | null
          first_name: string
          hire_date: string | null
          id: string
          last_name: string
          onboarding_status:
            | Database["public"]["Enums"]["onboarding_status"]
            | null
          onboarding_tour_completed: boolean | null
          organization_id: string
          reports_to: string | null
          status: Database["public"]["Enums"]["employee_status"]
          td_report_enabled: boolean | null
          temp_password: string | null
          termination_date: string | null
          termination_reason: string | null
          termination_type: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          avatar_url?: string | null
          biometric_id?: string | null
          biometric_registered?: boolean | null
          created_at?: string
          department: Database["public"]["Enums"]["department_type"]
          designation?: string | null
          designation_id?: string | null
          email: string
          employee_code: string
          employee_role?: Database["public"]["Enums"]["employee_role"] | null
          exit_date?: string | null
          first_name: string
          hire_date?: string | null
          id?: string
          last_name: string
          onboarding_status?:
            | Database["public"]["Enums"]["onboarding_status"]
            | null
          onboarding_tour_completed?: boolean | null
          organization_id: string
          reports_to?: string | null
          status?: Database["public"]["Enums"]["employee_status"]
          td_report_enabled?: boolean | null
          temp_password?: string | null
          termination_date?: string | null
          termination_reason?: string | null
          termination_type?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          biometric_id?: string | null
          biometric_registered?: boolean | null
          created_at?: string
          department?: Database["public"]["Enums"]["department_type"]
          designation?: string | null
          designation_id?: string | null
          email?: string
          employee_code?: string
          employee_role?: Database["public"]["Enums"]["employee_role"] | null
          exit_date?: string | null
          first_name?: string
          hire_date?: string | null
          id?: string
          last_name?: string
          onboarding_status?:
            | Database["public"]["Enums"]["onboarding_status"]
            | null
          onboarding_tour_completed?: boolean | null
          organization_id?: string
          reports_to?: string | null
          status?: Database["public"]["Enums"]["employee_status"]
          td_report_enabled?: boolean | null
          temp_password?: string | null
          termination_date?: string | null
          termination_reason?: string | null
          termination_type?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_designation_id_fkey"
            columns: ["designation_id"]
            isOneToOne: false
            referencedRelation: "designations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_reports_to_fkey"
            columns: ["reports_to"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      general_feedback: {
        Row: {
          created_at: string | null
          employee_id: string
          id: string
          message: string
          organization_id: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
          type: string
        }
        Insert: {
          created_at?: string | null
          employee_id: string
          id?: string
          message: string
          organization_id: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          type: string
        }
        Update: {
          created_at?: string | null
          employee_id?: string
          id?: string
          message?: string
          organization_id?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "general_feedback_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "general_feedback_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "general_feedback_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      helpdesk_categories: {
        Row: {
          created_at: string | null
          description: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          name: string
          order_index: number | null
          organization_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          order_index?: number | null
          organization_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          order_index?: number | null
          organization_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "helpdesk_categories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      helpdesk_responses: {
        Row: {
          created_at: string | null
          id: string
          is_internal: boolean | null
          message: string
          responder_id: string | null
          ticket_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_internal?: boolean | null
          message: string
          responder_id?: string | null
          ticket_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_internal?: boolean | null
          message?: string
          responder_id?: string | null
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "helpdesk_responses_responder_id_fkey"
            columns: ["responder_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "helpdesk_responses_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "helpdesk_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      helpdesk_tickets: {
        Row: {
          assigned_to: string | null
          category_id: string | null
          created_at: string | null
          description: string
          id: string
          organization_id: string
          priority: string | null
          resolution_notes: string | null
          resolved_at: string | null
          status: string | null
          subject: string
          submitted_by: string
          target_department: string | null
          ticket_number: string
          transfer_notes: string | null
          transferred_at: string | null
          transferred_by: string | null
          transferred_from_department: string | null
          updated_at: string | null
        }
        Insert: {
          assigned_to?: string | null
          category_id?: string | null
          created_at?: string | null
          description: string
          id?: string
          organization_id: string
          priority?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          status?: string | null
          subject: string
          submitted_by: string
          target_department?: string | null
          ticket_number: string
          transfer_notes?: string | null
          transferred_at?: string | null
          transferred_by?: string | null
          transferred_from_department?: string | null
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          category_id?: string | null
          created_at?: string | null
          description?: string
          id?: string
          organization_id?: string
          priority?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          status?: string | null
          subject?: string
          submitted_by?: string
          target_department?: string | null
          ticket_number?: string
          transfer_notes?: string | null
          transferred_at?: string | null
          transferred_by?: string | null
          transferred_from_department?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "helpdesk_tickets_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "helpdesk_tickets_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "helpdesk_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "helpdesk_tickets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "helpdesk_tickets_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "helpdesk_tickets_transferred_by_fkey"
            columns: ["transferred_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_credential_requests: {
        Row: {
          completed_at: string | null
          created_at: string | null
          credentials: Json | null
          designation: string
          employee_name: string
          id: string
          id_card_url: string | null
          manager_name: string
          notes: string | null
          organization_id: string
          provided_email: string | null
          provided_password: string | null
          requested_at: string | null
          requested_by: string | null
          responded_at: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          credentials?: Json | null
          designation: string
          employee_name: string
          id?: string
          id_card_url?: string | null
          manager_name: string
          notes?: string | null
          organization_id: string
          provided_email?: string | null
          provided_password?: string | null
          requested_at?: string | null
          requested_by?: string | null
          responded_at?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          credentials?: Json | null
          designation?: string
          employee_name?: string
          id?: string
          id_card_url?: string | null
          manager_name?: string
          notes?: string | null
          organization_id?: string
          provided_email?: string | null
          provided_password?: string | null
          requested_at?: string | null
          requested_by?: string | null
          responded_at?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hr_credential_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_credential_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      incidents: {
        Row: {
          created_at: string
          description: string | null
          id: string
          organization_id: string
          reported_by: string | null
          resolved_at: string | null
          severity: Database["public"]["Enums"]["incident_severity"]
          status: Database["public"]["Enums"]["incident_status"]
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          organization_id: string
          reported_by?: string | null
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["incident_severity"]
          status?: Database["public"]["Enums"]["incident_status"]
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          organization_id?: string
          reported_by?: string | null
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["incident_severity"]
          status?: Database["public"]["Enums"]["incident_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "incidents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      internal_projects: {
        Row: {
          auto_assign_new_employees: boolean | null
          created_at: string
          id: string
          organization_id: string
          project_id: string
        }
        Insert: {
          auto_assign_new_employees?: boolean | null
          created_at?: string
          id?: string
          organization_id: string
          project_id: string
        }
        Update: {
          auto_assign_new_employees?: boolean | null
          created_at?: string
          id?: string
          organization_id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "internal_projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_projects_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount: number
          billing_period_end: string | null
          billing_period_start: string | null
          client_id: string
          created_at: string
          hours_billed: number | null
          id: string
          invoice_number: string
          notes: string | null
          organization_id: string
          paid_at: string | null
          project_id: string
          reviewed_by: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["invoice_status"] | null
          updated_at: string
        }
        Insert: {
          amount: number
          billing_period_end?: string | null
          billing_period_start?: string | null
          client_id: string
          created_at?: string
          hours_billed?: number | null
          id?: string
          invoice_number: string
          notes?: string | null
          organization_id: string
          paid_at?: string | null
          project_id: string
          reviewed_by?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["invoice_status"] | null
          updated_at?: string
        }
        Update: {
          amount?: number
          billing_period_end?: string | null
          billing_period_start?: string | null
          client_id?: string
          created_at?: string
          hours_billed?: number | null
          id?: string
          invoice_number?: string
          notes?: string | null
          organization_id?: string
          paid_at?: string | null
          project_id?: string
          reviewed_by?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["invoice_status"] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_quota: {
        Row: {
          annual_leaves: number | null
          carry_forward: number | null
          casual_leaves: number | null
          created_at: string | null
          employee_id: string
          id: string
          organization_id: string
          sick_leaves: number | null
          updated_at: string | null
          used_annual: number | null
          used_casual: number | null
          used_sick: number | null
          year: number
        }
        Insert: {
          annual_leaves?: number | null
          carry_forward?: number | null
          casual_leaves?: number | null
          created_at?: string | null
          employee_id: string
          id?: string
          organization_id: string
          sick_leaves?: number | null
          updated_at?: string | null
          used_annual?: number | null
          used_casual?: number | null
          used_sick?: number | null
          year?: number
        }
        Update: {
          annual_leaves?: number | null
          carry_forward?: number | null
          casual_leaves?: number | null
          created_at?: string | null
          employee_id?: string
          id?: string
          organization_id?: string
          sick_leaves?: number | null
          updated_at?: string | null
          used_annual?: number | null
          used_casual?: number | null
          used_sick?: number | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "leave_quota_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_quota_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_types: {
        Row: {
          created_at: string | null
          default_days: number | null
          description: string | null
          id: string
          is_active: boolean | null
          is_paid: boolean | null
          name: string
          organization_id: string
          requires_approval: boolean | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          default_days?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_paid?: boolean | null
          name: string
          organization_id: string
          requires_approval?: boolean | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          default_days?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_paid?: boolean | null
          name?: string
          organization_id?: string
          requires_approval?: boolean | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leave_types_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      marriage_bonuses: {
        Row: {
          approved_by: string | null
          bonus_amount: number
          claim_date: string | null
          created_at: string | null
          employee_id: string
          id: string
          marriage_date: string
          notes: string | null
          organization_id: string
          payment_date: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          approved_by?: string | null
          bonus_amount?: number
          claim_date?: string | null
          created_at?: string | null
          employee_id: string
          id?: string
          marriage_date: string
          notes?: string | null
          organization_id: string
          payment_date?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          approved_by?: string | null
          bonus_amount?: number
          claim_date?: string | null
          created_at?: string | null
          employee_id?: string
          id?: string
          marriage_date?: string
          notes?: string | null
          organization_id?: string
          payment_date?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marriage_bonuses_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marriage_bonuses_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marriage_bonuses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_feedback_cycles: {
        Row: {
          created_at: string
          id: string
          month: string
          organization_id: string
          rolled_out_at: string | null
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          month: string
          organization_id: string
          rolled_out_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          month?: string
          organization_id?: string
          rolled_out_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "monthly_feedback_cycles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          action_label: string | null
          action_payload: Json
          action_type: string | null
          action_url: string | null
          archived_at: string | null
          category: string
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          is_actionable: boolean
          message: string
          organization_id: string
          priority: string
          read_at: string | null
          recipient_employee_id: string
          target_route: string | null
          title: string
          type: string
          updated_at: string
        }
        Insert: {
          action_label?: string | null
          action_payload?: Json
          action_type?: string | null
          action_url?: string | null
          archived_at?: string | null
          category?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          is_actionable?: boolean
          message: string
          organization_id: string
          priority?: string
          read_at?: string | null
          recipient_employee_id: string
          target_route?: string | null
          title: string
          type: string
          updated_at?: string
        }
        Update: {
          action_label?: string | null
          action_payload?: Json
          action_type?: string | null
          action_url?: string | null
          archived_at?: string | null
          category?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          is_actionable?: boolean
          message?: string
          organization_id?: string
          priority?: string
          read_at?: string | null
          recipient_employee_id?: string
          target_route?: string | null
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_recipient_employee_id_fkey"
            columns: ["recipient_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      offboarding_requests: {
        Row: {
          access_revoked: boolean | null
          accounts_completed_at: string | null
          accounts_completed_by: string | null
          accounts_notes: string | null
          assets_returned: boolean | null
          created_at: string | null
          current_stage: string | null
          employee_id: string
          exit_interview_completed: boolean | null
          final_settlement_cleared: boolean | null
          hr_completed_at: string | null
          hr_completed_by: string | null
          hr_notes: string | null
          id: string
          initiated_by: string | null
          it_admin_completed_at: string | null
          it_admin_completed_by: string | null
          it_admin_notes: string | null
          last_working_day: string | null
          manager_completed_at: string | null
          manager_completed_by: string | null
          manager_notes: string | null
          notes: string | null
          organization_id: string
          reason: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          access_revoked?: boolean | null
          accounts_completed_at?: string | null
          accounts_completed_by?: string | null
          accounts_notes?: string | null
          assets_returned?: boolean | null
          created_at?: string | null
          current_stage?: string | null
          employee_id: string
          exit_interview_completed?: boolean | null
          final_settlement_cleared?: boolean | null
          hr_completed_at?: string | null
          hr_completed_by?: string | null
          hr_notes?: string | null
          id?: string
          initiated_by?: string | null
          it_admin_completed_at?: string | null
          it_admin_completed_by?: string | null
          it_admin_notes?: string | null
          last_working_day?: string | null
          manager_completed_at?: string | null
          manager_completed_by?: string | null
          manager_notes?: string | null
          notes?: string | null
          organization_id: string
          reason?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          access_revoked?: boolean | null
          accounts_completed_at?: string | null
          accounts_completed_by?: string | null
          accounts_notes?: string | null
          assets_returned?: boolean | null
          created_at?: string | null
          current_stage?: string | null
          employee_id?: string
          exit_interview_completed?: boolean | null
          final_settlement_cleared?: boolean | null
          hr_completed_at?: string | null
          hr_completed_by?: string | null
          hr_notes?: string | null
          id?: string
          initiated_by?: string | null
          it_admin_completed_at?: string | null
          it_admin_completed_by?: string | null
          it_admin_notes?: string | null
          last_working_day?: string | null
          manager_completed_at?: string | null
          manager_completed_by?: string | null
          manager_notes?: string | null
          notes?: string | null
          organization_id?: string
          reason?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "offboarding_requests_accounts_completed_by_fkey"
            columns: ["accounts_completed_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offboarding_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offboarding_requests_hr_completed_by_fkey"
            columns: ["hr_completed_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offboarding_requests_initiated_by_fkey"
            columns: ["initiated_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offboarding_requests_it_admin_completed_by_fkey"
            columns: ["it_admin_completed_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offboarding_requests_manager_completed_by_fkey"
            columns: ["manager_completed_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offboarding_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_tasks: {
        Row: {
          created_at: string
          department: Database["public"]["Enums"]["department_type"] | null
          description: string | null
          id: string
          is_required: boolean | null
          order_index: number | null
          organization_id: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          department?: Database["public"]["Enums"]["department_type"] | null
          description?: string | null
          id?: string
          is_required?: boolean | null
          order_index?: number | null
          organization_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          department?: Database["public"]["Enums"]["department_type"] | null
          description?: string | null
          id?: string
          is_required?: boolean | null
          order_index?: number | null
          organization_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_tasks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          address: string | null
          break_duration: number | null
          company_size: string | null
          country: string | null
          created_at: string
          flexible_hours: boolean | null
          id: string
          industry: string | null
          logo_url: string | null
          name: string
          overtime_enabled: boolean | null
          primary_color: string | null
          timezone: string | null
          updated_at: string
          week_start_day: string | null
          working_hours_end: string | null
          working_hours_start: string | null
        }
        Insert: {
          address?: string | null
          break_duration?: number | null
          company_size?: string | null
          country?: string | null
          created_at?: string
          flexible_hours?: boolean | null
          id?: string
          industry?: string | null
          logo_url?: string | null
          name: string
          overtime_enabled?: boolean | null
          primary_color?: string | null
          timezone?: string | null
          updated_at?: string
          week_start_day?: string | null
          working_hours_end?: string | null
          working_hours_start?: string | null
        }
        Update: {
          address?: string | null
          break_duration?: number | null
          company_size?: string | null
          country?: string | null
          created_at?: string
          flexible_hours?: boolean | null
          id?: string
          industry?: string | null
          logo_url?: string | null
          name?: string
          overtime_enabled?: boolean | null
          primary_color?: string | null
          timezone?: string | null
          updated_at?: string
          week_start_day?: string | null
          working_hours_end?: string | null
          working_hours_start?: string | null
        }
        Relationships: []
      }
      playbooks: {
        Row: {
          category: string | null
          content: string
          created_at: string
          created_by: string | null
          id: string
          is_published: boolean | null
          organization_id: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          category?: string | null
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_published?: boolean | null
          organization_id: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          category?: string | null
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_published?: boolean | null
          organization_id?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "playbooks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbooks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbooks_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_audit_months: {
        Row: {
          created_at: string
          id: string
          month: number
          organization_id: string
          status: string
          updated_at: string
          year: number
        }
        Insert: {
          created_at?: string
          id?: string
          month: number
          organization_id: string
          status?: string
          updated_at?: string
          year: number
        }
        Update: {
          created_at?: string
          id?: string
          month?: number
          organization_id?: string
          status?: string
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "pmo_audit_months_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_pm_answers: {
        Row: {
          applicable: boolean
          attained_score: number | null
          audit_session_id: string
          comments: string | null
          created_at: string
          id: string
          notes: string | null
          question_id: string
          resolution: string | null
          updated_at: string
          weight: number
        }
        Insert: {
          applicable?: boolean
          attained_score?: number | null
          audit_session_id: string
          comments?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          question_id: string
          resolution?: string | null
          updated_at?: string
          weight?: number
        }
        Update: {
          applicable?: boolean
          attained_score?: number | null
          audit_session_id?: string
          comments?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          question_id?: string
          resolution?: string | null
          updated_at?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "pmo_pm_answers_audit_session_id_fkey"
            columns: ["audit_session_id"]
            isOneToOne: false
            referencedRelation: "pmo_pm_audit_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pmo_pm_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "pmo_pm_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_pm_audit_sessions: {
        Row: {
          audit_by: string | null
          audit_date: string | null
          audit_month_id: string
          client_related_issues: string | null
          created_at: string
          current_phase: string | null
          final_score: number | null
          health_score: number | null
          id: string
          meeting_attendees: string | null
          next_audit_date: string | null
          organization_id: string
          planned_completion_date: string | null
          pm_employee_id: string | null
          process_eval_score: number | null
          project_id: string | null
          project_related_issues: string | null
          project_start_date: string | null
          remarks: string | null
          report_eval_score: number | null
          resource_related_issues: string | null
          status: string
          timeline_issues: string | null
          updated_at: string
          violation_penalty: number | null
        }
        Insert: {
          audit_by?: string | null
          audit_date?: string | null
          audit_month_id: string
          client_related_issues?: string | null
          created_at?: string
          current_phase?: string | null
          final_score?: number | null
          health_score?: number | null
          id?: string
          meeting_attendees?: string | null
          next_audit_date?: string | null
          organization_id: string
          planned_completion_date?: string | null
          pm_employee_id?: string | null
          process_eval_score?: number | null
          project_id?: string | null
          project_related_issues?: string | null
          project_start_date?: string | null
          remarks?: string | null
          report_eval_score?: number | null
          resource_related_issues?: string | null
          status?: string
          timeline_issues?: string | null
          updated_at?: string
          violation_penalty?: number | null
        }
        Update: {
          audit_by?: string | null
          audit_date?: string | null
          audit_month_id?: string
          client_related_issues?: string | null
          created_at?: string
          current_phase?: string | null
          final_score?: number | null
          health_score?: number | null
          id?: string
          meeting_attendees?: string | null
          next_audit_date?: string | null
          organization_id?: string
          planned_completion_date?: string | null
          pm_employee_id?: string | null
          process_eval_score?: number | null
          project_id?: string | null
          project_related_issues?: string | null
          project_start_date?: string | null
          remarks?: string | null
          report_eval_score?: number | null
          resource_related_issues?: string | null
          status?: string
          timeline_issues?: string | null
          updated_at?: string
          violation_penalty?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pmo_pm_audit_sessions_audit_month_id_fkey"
            columns: ["audit_month_id"]
            isOneToOne: false
            referencedRelation: "pmo_audit_months"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pmo_pm_audit_sessions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pmo_pm_audit_sessions_pm_employee_id_fkey"
            columns: ["pm_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pmo_pm_audit_sessions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_pm_critical_violation_defs: {
        Row: {
          created_at: string
          display_order: number
          id: string
          milestone_id: string
          organization_id: string
          threshold_percentage: number
          violation_description: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          milestone_id: string
          organization_id: string
          threshold_percentage?: number
          violation_description: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          milestone_id?: string
          organization_id?: string
          threshold_percentage?: number
          violation_description?: string
        }
        Relationships: [
          {
            foreignKeyName: "pmo_pm_critical_violation_defs_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "pmo_pm_milestones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pmo_pm_critical_violation_defs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_pm_critical_violations: {
        Row: {
          audit_session_id: string
          created_at: string
          id: string
          is_triggered: boolean
          violation_def_id: string
        }
        Insert: {
          audit_session_id: string
          created_at?: string
          id?: string
          is_triggered?: boolean
          violation_def_id: string
        }
        Update: {
          audit_session_id?: string
          created_at?: string
          id?: string
          is_triggered?: boolean
          violation_def_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pmo_pm_critical_violations_audit_session_id_fkey"
            columns: ["audit_session_id"]
            isOneToOne: false
            referencedRelation: "pmo_pm_audit_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pmo_pm_critical_violations_violation_def_id_fkey"
            columns: ["violation_def_id"]
            isOneToOne: false
            referencedRelation: "pmo_pm_critical_violation_defs"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_pm_health_answers: {
        Row: {
          audit_session_id: string
          created_at: string | null
          id: string
          question_id: string
          score: number | null
        }
        Insert: {
          audit_session_id: string
          created_at?: string | null
          id?: string
          question_id: string
          score?: number | null
        }
        Update: {
          audit_session_id?: string
          created_at?: string | null
          id?: string
          question_id?: string
          score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pmo_pm_health_answers_audit_session_id_fkey"
            columns: ["audit_session_id"]
            isOneToOne: false
            referencedRelation: "pmo_pm_audit_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pmo_pm_health_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "pmo_pm_project_health_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_pm_milestones: {
        Row: {
          created_at: string
          display_order: number
          id: string
          name: string
          organization_id: string
          weight: number
        }
        Insert: {
          created_at?: string
          display_order: number
          id?: string
          name: string
          organization_id: string
          weight: number
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          name?: string
          organization_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "pmo_pm_milestones_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_pm_project_health_answers: {
        Row: {
          audit_session_id: string
          comments: string | null
          created_at: string
          id: string
          question_id: string
          score: number | null
          updated_at: string
        }
        Insert: {
          audit_session_id: string
          comments?: string | null
          created_at?: string
          id?: string
          question_id: string
          score?: number | null
          updated_at?: string
        }
        Update: {
          audit_session_id?: string
          comments?: string | null
          created_at?: string
          id?: string
          question_id?: string
          score?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pmo_pm_project_health_answers_audit_session_id_fkey"
            columns: ["audit_session_id"]
            isOneToOne: false
            referencedRelation: "pmo_pm_audit_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pmo_pm_project_health_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "pmo_pm_project_health_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_pm_project_health_areas: {
        Row: {
          area_name: string
          created_at: string
          display_order: number
          evidence_description: string | null
          id: string
          organization_id: string
          weight: number
        }
        Insert: {
          area_name: string
          created_at?: string
          display_order?: number
          evidence_description?: string | null
          id?: string
          organization_id: string
          weight: number
        }
        Update: {
          area_name?: string
          created_at?: string
          display_order?: number
          evidence_description?: string | null
          id?: string
          organization_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "pmo_pm_project_health_areas_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_pm_project_health_questions: {
        Row: {
          area_id: string
          created_at: string
          default_weight: number
          display_order: number
          id: string
          question_text: string
        }
        Insert: {
          area_id: string
          created_at?: string
          default_weight?: number
          display_order?: number
          id?: string
          question_text: string
        }
        Update: {
          area_id?: string
          created_at?: string
          default_weight?: number
          display_order?: number
          id?: string
          question_text?: string
        }
        Relationships: [
          {
            foreignKeyName: "pmo_pm_project_health_questions_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "pmo_pm_project_health_areas"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_pm_questions: {
        Row: {
          created_at: string
          default_weight: number
          display_order: number
          id: string
          milestone_id: string
          organization_id: string
          policy_reference: string | null
          question_text: string
          reference_doc: string | null
        }
        Insert: {
          created_at?: string
          default_weight?: number
          display_order?: number
          id?: string
          milestone_id: string
          organization_id: string
          policy_reference?: string | null
          question_text: string
          reference_doc?: string | null
        }
        Update: {
          created_at?: string
          default_weight?: number
          display_order?: number
          id?: string
          milestone_id?: string
          organization_id?: string
          policy_reference?: string | null
          question_text?: string
          reference_doc?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pmo_pm_questions_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "pmo_pm_milestones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pmo_pm_questions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_pm_report_evaluations: {
        Row: {
          attained_score: number | null
          audit_session_id: string
          created_at: string
          display_order: number
          document_name: string
          id: string
          max_score: number
          remarks: string | null
          updated_at: string
          weight: number
        }
        Insert: {
          attained_score?: number | null
          audit_session_id: string
          created_at?: string
          display_order?: number
          document_name: string
          id?: string
          max_score?: number
          remarks?: string | null
          updated_at?: string
          weight: number
        }
        Update: {
          attained_score?: number | null
          audit_session_id?: string
          created_at?: string
          display_order?: number
          document_name?: string
          id?: string
          max_score?: number
          remarks?: string | null
          updated_at?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "pmo_pm_report_evaluations_audit_session_id_fkey"
            columns: ["audit_session_id"]
            isOneToOne: false
            referencedRelation: "pmo_pm_audit_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_pm_violations: {
        Row: {
          audit_session_id: string
          created_at: string | null
          id: string
          is_triggered: boolean | null
          violation_def_id: string
        }
        Insert: {
          audit_session_id: string
          created_at?: string | null
          id?: string
          is_triggered?: boolean | null
          violation_def_id: string
        }
        Update: {
          audit_session_id?: string
          created_at?: string | null
          id?: string
          is_triggered?: boolean | null
          violation_def_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pmo_pm_violations_audit_session_id_fkey"
            columns: ["audit_session_id"]
            isOneToOne: false
            referencedRelation: "pmo_pm_audit_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pmo_pm_violations_violation_def_id_fkey"
            columns: ["violation_def_id"]
            isOneToOne: false
            referencedRelation: "pmo_pm_critical_violation_defs"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_qa_answers: {
        Row: {
          applicable: boolean
          audit_session_id: string
          comments: string | null
          created_at: string
          id: string
          question_id: string
          resolution: string | null
          score: number | null
          updated_at: string
          weight: number
        }
        Insert: {
          applicable?: boolean
          audit_session_id: string
          comments?: string | null
          created_at?: string
          id?: string
          question_id: string
          resolution?: string | null
          score?: number | null
          updated_at?: string
          weight?: number
        }
        Update: {
          applicable?: boolean
          audit_session_id?: string
          comments?: string | null
          created_at?: string
          id?: string
          question_id?: string
          resolution?: string | null
          score?: number | null
          updated_at?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "pmo_qa_answers_audit_session_id_fkey"
            columns: ["audit_session_id"]
            isOneToOne: false
            referencedRelation: "pmo_qa_audit_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pmo_qa_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "pmo_qa_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_qa_audit_sessions: {
        Row: {
          audit_by: string | null
          audit_date: string | null
          audit_month_id: string
          created_at: string
          current_phase: string | null
          final_score: number | null
          id: string
          issues_feedback: string | null
          meeting_attendees: string | null
          next_audit_date: string | null
          organization_id: string
          planned_completion_date: string | null
          project_id: string | null
          project_start_date: string | null
          qa_employee_id: string | null
          remarks: string | null
          status: string
          updated_at: string
        }
        Insert: {
          audit_by?: string | null
          audit_date?: string | null
          audit_month_id: string
          created_at?: string
          current_phase?: string | null
          final_score?: number | null
          id?: string
          issues_feedback?: string | null
          meeting_attendees?: string | null
          next_audit_date?: string | null
          organization_id: string
          planned_completion_date?: string | null
          project_id?: string | null
          project_start_date?: string | null
          qa_employee_id?: string | null
          remarks?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          audit_by?: string | null
          audit_date?: string | null
          audit_month_id?: string
          created_at?: string
          current_phase?: string | null
          final_score?: number | null
          id?: string
          issues_feedback?: string | null
          meeting_attendees?: string | null
          next_audit_date?: string | null
          organization_id?: string
          planned_completion_date?: string | null
          project_id?: string | null
          project_start_date?: string | null
          qa_employee_id?: string | null
          remarks?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pmo_qa_audit_sessions_audit_month_id_fkey"
            columns: ["audit_month_id"]
            isOneToOne: false
            referencedRelation: "pmo_audit_months"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pmo_qa_audit_sessions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pmo_qa_audit_sessions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pmo_qa_audit_sessions_qa_employee_id_fkey"
            columns: ["qa_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      pmo_qa_questions: {
        Row: {
          created_at: string
          display_order: number
          id: string
          max_weight: number
          organization_id: string
          policy_reference: string | null
          question_text: string
          reference_doc: string | null
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          max_weight: number
          organization_id: string
          policy_reference?: string | null
          question_text: string
          reference_doc?: string | null
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          max_weight?: number
          organization_id?: string
          policy_reference?: string | null
          question_text?: string
          reference_doc?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pmo_qa_questions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          first_name: string | null
          id: string
          last_name: string | null
          phone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          first_name?: string | null
          id: string
          last_name?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      project_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          committed_hours: number | null
          created_at: string
          current_hours: number | null
          employee_id: string
          id: string
          project_id: string
          role: Database["public"]["Enums"]["employee_role"]
          role_description: string | null
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          committed_hours?: number | null
          created_at?: string
          current_hours?: number | null
          employee_id: string
          id?: string
          project_id: string
          role?: Database["public"]["Enums"]["employee_role"]
          role_description?: string | null
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          committed_hours?: number | null
          created_at?: string
          current_hours?: number | null
          employee_id?: string
          id?: string
          project_id?: string
          role?: Database["public"]["Enums"]["employee_role"]
          role_description?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_assignments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_assignments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_billing_terms: {
        Row: {
          billing_type: string | null
          created_at: string | null
          currency: string | null
          fixed_amount: number | null
          hourly_rate: number | null
          id: string
          payment_terms: string | null
          project_id: string
          updated_at: string | null
        }
        Insert: {
          billing_type?: string | null
          created_at?: string | null
          currency?: string | null
          fixed_amount?: number | null
          hourly_rate?: number | null
          id?: string
          payment_terms?: string | null
          project_id: string
          updated_at?: string | null
        }
        Update: {
          billing_type?: string | null
          created_at?: string | null
          currency?: string | null
          fixed_amount?: number | null
          hourly_rate?: number | null
          id?: string
          payment_terms?: string | null
          project_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_billing_terms_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_creation_requests: {
        Row: {
          client_id: string | null
          created_at: string
          created_project_id: string | null
          end_date: string | null
          id: string
          organization_id: string
          project_description: string | null
          project_name: string
          rejection_reason: string | null
          requested_by: string
          reviewed_at: string | null
          reviewed_by: string | null
          start_date: string | null
          status: string
          updated_at: string
        }
        Insert: {
          client_id?: string | null
          created_at?: string
          created_project_id?: string | null
          end_date?: string | null
          id?: string
          organization_id: string
          project_description?: string | null
          project_name: string
          rejection_reason?: string | null
          requested_by: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          created_project_id?: string | null
          end_date?: string | null
          id?: string
          organization_id?: string
          project_description?: string | null
          project_name?: string
          rejection_reason?: string | null
          requested_by?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_creation_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_creation_requests_created_project_id_fkey"
            columns: ["created_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_creation_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_creation_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_creation_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      project_tech_stack: {
        Row: {
          category: string | null
          created_at: string | null
          id: string
          project_id: string
          technology_name: string
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          id?: string
          project_id: string
          technology_name: string
        }
        Update: {
          category?: string | null
          created_at?: string | null
          id?: string
          project_id?: string
          technology_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_tech_stack_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          allocated_employees: number | null
          capacity_required: number | null
          client_id: string | null
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          name: string
          organization_id: string
          progress: number | null
          start_date: string | null
          status: Database["public"]["Enums"]["project_status"]
          updated_at: string
        }
        Insert: {
          allocated_employees?: number | null
          capacity_required?: number | null
          client_id?: string | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          name: string
          organization_id: string
          progress?: number | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          updated_at?: string
        }
        Update: {
          allocated_employees?: number | null
          capacity_required?: number | null
          client_id?: string | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          name?: string
          organization_id?: string
          progress?: number | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      public_holidays: {
        Row: {
          created_at: string
          created_by: string | null
          date: string
          description: string | null
          id: string
          is_recurring: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          date: string
          description?: string | null
          id?: string
          is_recurring?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          date?: string
          description?: string | null
          id?: string
          is_recurring?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "public_holidays_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      qa_skills: {
        Row: {
          additional_skills: string[]
          core_skills: string[]
          created_at: string
          employee_id: string
          id: string
          updated_at: string
        }
        Insert: {
          additional_skills?: string[]
          core_skills?: string[]
          created_at?: string
          employee_id: string
          id?: string
          updated_at?: string
        }
        Update: {
          additional_skills?: string[]
          core_skills?: string[]
          created_at?: string
          employee_id?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "qa_skills_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: true
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_bonuses: {
        Row: {
          bonus_amount: number
          created_at: string | null
          id: string
          notes: string | null
          organization_id: string
          payment_date: string | null
          referral_date: string | null
          referred_email: string | null
          referred_employee_id: string | null
          referred_name: string
          referrer_id: string
          status: string | null
          updated_at: string | null
        }
        Insert: {
          bonus_amount: number
          created_at?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          payment_date?: string | null
          referral_date?: string | null
          referred_email?: string | null
          referred_employee_id?: string | null
          referred_name: string
          referrer_id: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          bonus_amount?: number
          created_at?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          payment_date?: string | null
          referral_date?: string | null
          referred_email?: string | null
          referred_employee_id?: string | null
          referred_name?: string
          referrer_id?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referral_bonuses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_bonuses_referred_employee_id_fkey"
            columns: ["referred_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_bonuses_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      requests: {
        Row: {
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          organization_id: string
          requested_by: string
          reviewed_by: string | null
          start_date: string | null
          status: string
          target_department: string | null
          target_employee_id: string | null
          title: string
          type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          organization_id: string
          requested_by: string
          reviewed_by?: string | null
          start_date?: string | null
          status?: string
          target_department?: string | null
          target_employee_id?: string | null
          title: string
          type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          organization_id?: string
          requested_by?: string
          reviewed_by?: string | null
          start_date?: string | null
          status?: string
          target_department?: string | null
          target_employee_id?: string | null
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_target_employee_id_fkey"
            columns: ["target_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      resource_requests: {
        Row: {
          assigned_at: string | null
          assigned_by: string | null
          assigned_employee_id: string | null
          client_id: string | null
          client_name_manual: string | null
          created_at: string
          date_required: string
          duration_weeks: number | null
          id: string
          is_replacement: boolean
          notes: string | null
          organization_id: string
          priority: string
          project_id: string | null
          project_name_manual: string | null
          replacement_employee_id: string | null
          requested_by: string
          status: string
          technologies: string[]
          technology_category: string
          updated_at: string
        }
        Insert: {
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_employee_id?: string | null
          client_id?: string | null
          client_name_manual?: string | null
          created_at?: string
          date_required: string
          duration_weeks?: number | null
          id?: string
          is_replacement?: boolean
          notes?: string | null
          organization_id: string
          priority?: string
          project_id?: string | null
          project_name_manual?: string | null
          replacement_employee_id?: string | null
          requested_by: string
          status?: string
          technologies?: string[]
          technology_category: string
          updated_at?: string
        }
        Update: {
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_employee_id?: string | null
          client_id?: string | null
          client_name_manual?: string | null
          created_at?: string
          date_required?: string
          duration_weeks?: number | null
          id?: string
          is_replacement?: boolean
          notes?: string | null
          organization_id?: string
          priority?: string
          project_id?: string | null
          project_name_manual?: string | null
          replacement_employee_id?: string | null
          requested_by?: string
          status?: string
          technologies?: string[]
          technology_category?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "resource_requests_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_requests_assigned_employee_id_fkey"
            columns: ["assigned_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_requests_replacement_employee_id_fkey"
            columns: ["replacement_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      resource_shift_requests: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          committed_hours: number | null
          created_at: string | null
          employee_id: string
          from_manager_id: string | null
          from_project_id: string | null
          id: string
          organization_id: string
          reason: string | null
          requested_by: string
          status: string | null
          to_manager_id: string | null
          to_project_id: string | null
          updated_at: string | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          committed_hours?: number | null
          created_at?: string | null
          employee_id: string
          from_manager_id?: string | null
          from_project_id?: string | null
          id?: string
          organization_id: string
          reason?: string | null
          requested_by: string
          status?: string | null
          to_manager_id?: string | null
          to_project_id?: string | null
          updated_at?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          committed_hours?: number | null
          created_at?: string | null
          employee_id?: string
          from_manager_id?: string | null
          from_project_id?: string | null
          id?: string
          organization_id?: string
          reason?: string | null
          requested_by?: string
          status?: string | null
          to_manager_id?: string | null
          to_project_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "resource_shift_requests_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_shift_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_shift_requests_from_manager_id_fkey"
            columns: ["from_manager_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_shift_requests_from_project_id_fkey"
            columns: ["from_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_shift_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_shift_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_shift_requests_to_manager_id_fkey"
            columns: ["to_manager_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_shift_requests_to_project_id_fkey"
            columns: ["to_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      skills: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "skills_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      star_of_month_acknowledgments: {
        Row: {
          acknowledged_at: string
          employee_id: string
          id: string
          organization_id: string
          star_id: string
        }
        Insert: {
          acknowledged_at?: string
          employee_id: string
          id?: string
          organization_id: string
          star_id: string
        }
        Update: {
          acknowledged_at?: string
          employee_id?: string
          id?: string
          organization_id?: string
          star_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "star_of_month_acknowledgments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "star_of_month_acknowledgments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "star_of_month_acknowledgments_star_id_fkey"
            columns: ["star_id"]
            isOneToOne: false
            referencedRelation: "stars_of_month"
            referencedColumns: ["id"]
          },
        ]
      }
      stars_of_month: {
        Row: {
          awarded_by: string | null
          created_at: string
          employee_id: string
          id: string
          month: string
          organization_id: string
          reason: string | null
        }
        Insert: {
          awarded_by?: string | null
          created_at?: string
          employee_id: string
          id?: string
          month: string
          organization_id: string
          reason?: string | null
        }
        Update: {
          awarded_by?: string | null
          created_at?: string
          employee_id?: string
          id?: string
          month?: string
          organization_id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stars_of_month_awarded_by_fkey"
            columns: ["awarded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stars_of_month_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stars_of_month_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      team_feedback: {
        Row: {
          content: string
          created_at: string
          feedback_month: string
          from_employee_id: string
          id: string
          organization_id: string
          panel_type: string | null
          ratings: Json | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
          to_employee_id: string
          updated_at: string
        }
        Insert: {
          content: string
          created_at?: string
          feedback_month: string
          from_employee_id: string
          id?: string
          organization_id: string
          panel_type?: string | null
          ratings?: Json | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          to_employee_id: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          feedback_month?: string
          from_employee_id?: string
          id?: string
          organization_id?: string
          panel_type?: string | null
          ratings?: Json | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          to_employee_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_feedback_from_employee_id_fkey"
            columns: ["from_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_feedback_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_feedback_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_feedback_to_employee_id_fkey"
            columns: ["to_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          employee_id: string
          estimated_hours: number | null
          id: string
          joined_at: string
          team_id: string
          utilized_hours: number | null
        }
        Insert: {
          employee_id: string
          estimated_hours?: number | null
          id?: string
          joined_at?: string
          team_id: string
          utilized_hours?: number | null
        }
        Update: {
          employee_id?: string
          estimated_hours?: number | null
          id?: string
          joined_at?: string
          team_id?: string
          utilized_hours?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "team_members_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          department: string | null
          description: string | null
          id: string
          lead_id: string | null
          name: string
          organization_id: string
          team_lead_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          department?: string | null
          description?: string | null
          id?: string
          lead_id?: string | null
          name: string
          organization_id: string
          team_lead_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          department?: string | null
          description?: string | null
          id?: string
          lead_id?: string | null
          name?: string
          organization_id?: string
          team_lead_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_team_lead_id_fkey"
            columns: ["team_lead_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      time_entries: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          date: string
          description: string | null
          employee_id: string
          hours_logged: number
          id: string
          organization_id: string
          project_id: string
          status: Database["public"]["Enums"]["time_entry_status"] | null
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          date?: string
          description?: string | null
          employee_id: string
          hours_logged: number
          id?: string
          organization_id: string
          project_id: string
          status?: Database["public"]["Enums"]["time_entry_status"] | null
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          date?: string
          description?: string | null
          employee_id?: string
          hours_logged?: number
          id?: string
          organization_id?: string
          project_id?: string
          status?: Database["public"]["Enums"]["time_entry_status"] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_entries_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      upsells: {
        Row: {
          client_id: string
          comments: string | null
          created_at: string
          created_by: string | null
          engagement_type: string
          estimated_hours: number
          id: string
          organization_id: string
          project_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          client_id: string
          comments?: string | null
          created_at?: string
          created_by?: string | null
          engagement_type: string
          estimated_hours: number
          id?: string
          organization_id: string
          project_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          client_id?: string
          comments?: string | null
          created_at?: string
          created_by?: string | null
          engagement_type?: string
          estimated_hours?: number
          id?: string
          organization_id?: string
          project_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "upsells_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "upsells_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "upsells_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "upsells_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "upsells_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_device_api_key: {
        Args: {
          _created_by: string
          _device_identifier: string
          _device_name: string
          _org_id: string
        }
        Returns: string
      }
      is_department_leader: { Args: { _user_id: string }; Returns: boolean }
      is_hr_member: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      is_hr_or_ops_member: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      is_ops_member: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      is_org_admin: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      is_org_member: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      is_pmo_member: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      asset_condition: "excellent" | "good" | "fair" | "poor"
      asset_event_type:
        | "check_in"
        | "check_out"
        | "service"
        | "field_change"
        | "reservation"
        | "created"
        | "updated"
      asset_service_type: "repair" | "maintenance" | "upgrade" | "inspection"
      asset_status:
        | "available"
        | "checked_out"
        | "maintenance"
        | "retired"
        | "reserved"
      attendance_status:
        | "checked_in"
        | "on_break"
        | "late"
        | "idle"
        | "checked_out"
        | "absent"
        | "early"
        | "informed_leave"
        | "wfh"
        | "half_day"
        | "not_arrived"
      biometric_connection_mode: "direct_lan" | "middleware"
      biometric_device_status: "connected" | "disconnected" | "error"
      biometric_punch_type:
        | "check_in"
        | "check_out"
        | "break_start"
        | "break_end"
      biometric_sync_status: "success" | "partial" | "failed"
      client_status: "active" | "inactive" | "prospect"
      department_type:
        | "ops"
        | "hr"
        | "accounts"
        | "finance"
        | "admin"
        | "front_desk"
        | "pmo"
      employee_role:
        | "professional"
        | "team_lead"
        | "project_manager"
        | "engagement_manager"
        | "trainee_project_manager"
      employee_status:
        | "active"
        | "inactive"
        | "on_leave"
        | "terminated"
        | "resigned"
        | "on_notice_period"
        | "pending_biometric"
      incident_severity: "low" | "medium" | "high" | "critical"
      incident_status: "open" | "in_progress" | "resolved" | "closed"
      invoice_status:
        | "draft"
        | "pending_pm_review"
        | "approved"
        | "sent"
        | "paid"
      onboarding_status: "pending" | "in_progress" | "completed"
      project_status:
        | "planning"
        | "active"
        | "on_hold"
        | "completed"
        | "cancelled"
        | "support"
        | "inactive"
      time_entry_status: "pending" | "approved" | "rejected"
      user_role: "owner" | "admin" | "member"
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
      asset_condition: ["excellent", "good", "fair", "poor"],
      asset_event_type: [
        "check_in",
        "check_out",
        "service",
        "field_change",
        "reservation",
        "created",
        "updated",
      ],
      asset_service_type: ["repair", "maintenance", "upgrade", "inspection"],
      asset_status: [
        "available",
        "checked_out",
        "maintenance",
        "retired",
        "reserved",
      ],
      attendance_status: [
        "checked_in",
        "on_break",
        "late",
        "idle",
        "checked_out",
        "absent",
        "early",
        "informed_leave",
        "wfh",
        "half_day",
        "not_arrived",
      ],
      biometric_connection_mode: ["direct_lan", "middleware"],
      biometric_device_status: ["connected", "disconnected", "error"],
      biometric_punch_type: [
        "check_in",
        "check_out",
        "break_start",
        "break_end",
      ],
      biometric_sync_status: ["success", "partial", "failed"],
      client_status: ["active", "inactive", "prospect"],
      department_type: [
        "ops",
        "hr",
        "accounts",
        "finance",
        "admin",
        "front_desk",
        "pmo",
      ],
      employee_role: [
        "professional",
        "team_lead",
        "project_manager",
        "engagement_manager",
        "trainee_project_manager",
      ],
      employee_status: [
        "active",
        "inactive",
        "on_leave",
        "terminated",
        "resigned",
        "on_notice_period",
        "pending_biometric",
      ],
      incident_severity: ["low", "medium", "high", "critical"],
      incident_status: ["open", "in_progress", "resolved", "closed"],
      invoice_status: [
        "draft",
        "pending_pm_review",
        "approved",
        "sent",
        "paid",
      ],
      onboarding_status: ["pending", "in_progress", "completed"],
      project_status: [
        "planning",
        "active",
        "on_hold",
        "completed",
        "cancelled",
        "support",
        "inactive",
      ],
      time_entry_status: ["pending", "approved", "rejected"],
      user_role: ["owner", "admin", "member"],
    },
  },
} as const

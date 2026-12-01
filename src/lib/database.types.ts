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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      account_roles: {
        Row: {
          account_id: string
          granted_at: string
          role: string
        }
        Insert: {
          account_id: string
          granted_at?: string
          role: string
        }
        Update: {
          account_id?: string
          granted_at?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_roles_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          adult_attestation_method: string
          adult_attested_at: string
          created_at: string
          id: string
        }
        Insert: {
          adult_attestation_method: string
          adult_attested_at: string
          created_at?: string
          id: string
        }
        Update: {
          adult_attestation_method?: string
          adult_attested_at?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      action_cooldowns: {
        Row: {
          action_key: string
          available_at: string
          character_id: string
        }
        Insert: {
          action_key: string
          available_at: string
          character_id: string
        }
        Update: {
          action_key?: string
          available_at?: string
          character_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "action_cooldowns_action_key_fkey"
            columns: ["action_key"]
            isOneToOne: false
            referencedRelation: "need_actions"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "action_cooldowns_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      character_needs: {
        Row: {
          character_id: string
          need_key: string
          updated_at: string
          value: number
        }
        Insert: {
          character_id: string
          need_key: string
          updated_at?: string
          value: number
        }
        Update: {
          character_id?: string
          need_key?: string
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "character_needs_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "character_needs_need_key_fkey"
            columns: ["need_key"]
            isOneToOne: false
            referencedRelation: "need_types"
            referencedColumns: ["key"]
          },
        ]
      }
      character_work: {
        Row: {
          available_until: string | null
          changed_at: string
          character_id: string
          job_key: string
          salary_paid_through: string
        }
        Insert: {
          available_until?: string | null
          changed_at?: string
          character_id: string
          job_key: string
          salary_paid_through: string
        }
        Update: {
          available_until?: string | null
          changed_at?: string
          character_id?: string
          job_key?: string
          salary_paid_through?: string
        }
        Relationships: [
          {
            foreignKeyName: "character_work_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: true
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "character_work_job_key_fkey"
            columns: ["job_key"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["key"]
          },
        ]
      }
      characters: {
        Row: {
          account_id: string | null
          avatar: Json
          birth_game_year: number
          created_at: string
          first_name: string
          id: string
          kind: string
          last_name: string
          status: string
        }
        Insert: {
          account_id?: string | null
          avatar: Json
          birth_game_year: number
          created_at?: string
          first_name: string
          id: string
          kind: string
          last_name: string
          status?: string
        }
        Update: {
          account_id?: string | null
          avatar?: Json
          birth_game_year?: number
          created_at?: string
          first_name?: string
          id?: string
          kind?: string
          last_name?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "characters_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "characters_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
        ]
      }
      content_reports: {
        Row: {
          created_at: string
          id: number
          reason: string
          reporter_id: string | null
          status: string
          target_character_id: string
        }
        Insert: {
          created_at?: string
          id?: never
          reason: string
          reporter_id?: string | null
          status?: string
          target_character_id: string
        }
        Update: {
          created_at?: string
          id?: never
          reason?: string
          reporter_id?: string | null
          status?: string
          target_character_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_target_character_id_fkey"
            columns: ["target_character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      game_config: {
        Row: {
          created_at: string
          description: string
          key: string
          value: Json
          version: number
        }
        Insert: {
          created_at?: string
          description: string
          key: string
          value: Json
          version: number
        }
        Update: {
          created_at?: string
          description?: string
          key?: string
          value?: Json
          version?: number
        }
        Relationships: []
      }
      hidden_characters: {
        Row: {
          character_id: string
          hidden_at: string
        }
        Insert: {
          character_id: string
          hidden_at?: string
        }
        Update: {
          character_id?: string
          hidden_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hidden_characters_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: true
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      home_rests: {
        Row: {
          available_at: string
          character_id: string
        }
        Insert: {
          available_at: string
          character_id: string
        }
        Update: {
          available_at?: string
          character_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "home_rests_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: true
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      housing_effects: {
        Row: {
          delta: number
          housing_key: string
          need_key: string
        }
        Insert: {
          delta: number
          housing_key: string
          need_key: string
        }
        Update: {
          delta?: number
          housing_key?: string
          need_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "housing_effects_housing_key_fkey"
            columns: ["housing_key"]
            isOneToOne: false
            referencedRelation: "housing_types"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "housing_effects_need_key_fkey"
            columns: ["need_key"]
            isOneToOne: false
            referencedRelation: "need_types"
            referencedColumns: ["key"]
          },
        ]
      }
      housing_types: {
        Row: {
          daily_rent_cents: number
          key: string
          rest_cooldown_minutes: number
          sort_order: number
        }
        Insert: {
          daily_rent_cents: number
          key: string
          rest_cooldown_minutes: number
          sort_order: number
        }
        Update: {
          daily_rent_cents?: number
          key?: string
          rest_cooldown_minutes?: number
          sort_order?: number
        }
        Relationships: []
      }
      inventories: {
        Row: {
          character_id: string
          item_key: string
          quantity: number
        }
        Insert: {
          character_id: string
          item_key: string
          quantity: number
        }
        Update: {
          character_id?: string
          item_key?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "inventories_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventories_item_key_fkey"
            columns: ["item_key"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["key"]
          },
        ]
      }
      item_effects: {
        Row: {
          delta: number
          item_key: string
          need_key: string
        }
        Insert: {
          delta: number
          item_key: string
          need_key: string
        }
        Update: {
          delta?: number
          item_key?: string
          need_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "item_effects_item_key_fkey"
            columns: ["item_key"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "item_effects_need_key_fkey"
            columns: ["need_key"]
            isOneToOne: false
            referencedRelation: "need_types"
            referencedColumns: ["key"]
          },
        ]
      }
      items: {
        Row: {
          key: string
          max_owned: number
          on_sale: boolean
          price_cents: number
          sort_order: number
        }
        Insert: {
          key: string
          max_owned: number
          on_sale?: boolean
          price_cents: number
          sort_order: number
        }
        Update: {
          key?: string
          max_owned?: number
          on_sale?: boolean
          price_cents?: number
          sort_order?: number
        }
        Relationships: []
      }
      job_effects: {
        Row: {
          delta: number
          job_key: string
          need_key: string
          target: string
        }
        Insert: {
          delta: number
          job_key: string
          need_key: string
          target: string
        }
        Update: {
          delta?: number
          job_key?: string
          need_key?: string
          target?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_effects_job_key_fkey"
            columns: ["job_key"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "job_effects_need_key_fkey"
            columns: ["need_key"]
            isOneToOne: false
            referencedRelation: "need_types"
            referencedColumns: ["key"]
          },
        ]
      }
      jobs: {
        Row: {
          buyer_cooldown_minutes: number
          daily_salary_cents: number
          key: string
          min_energy: number
          offer_hours: number
          service_price_cents: number
          sort_order: number
        }
        Insert: {
          buyer_cooldown_minutes: number
          daily_salary_cents: number
          key: string
          min_energy: number
          offer_hours: number
          service_price_cents: number
          sort_order: number
        }
        Update: {
          buyer_cooldown_minutes?: number
          daily_salary_cents?: number
          key?: string
          min_energy?: number
          offer_hours?: number
          service_price_cents?: number
          sort_order?: number
        }
        Relationships: []
      }
      leases: {
        Row: {
          character_id: string
          housing_key: string
          paid_through: string
          unpaid_days: number
        }
        Insert: {
          character_id: string
          housing_key: string
          paid_through: string
          unpaid_days?: number
        }
        Update: {
          character_id?: string
          housing_key?: string
          paid_through?: string
          unpaid_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "leases_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: true
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leases_housing_key_fkey"
            columns: ["housing_key"]
            isOneToOne: false
            referencedRelation: "housing_types"
            referencedColumns: ["key"]
          },
        ]
      }
      ledger_accounts: {
        Row: {
          id: string
          kind: string
          party_id: string | null
        }
        Insert: {
          id?: string
          kind: string
          party_id?: string | null
        }
        Update: {
          id?: string
          kind?: string
          party_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ledger_accounts_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: true
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
        ]
      }
      ledger_entries: {
        Row: {
          account_id: string
          amount_cents: number
          transaction_id: number
        }
        Insert: {
          account_id: string
          amount_cents: number
          transaction_id: number
        }
        Update: {
          account_id?: string
          amount_cents?: number
          transaction_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "ledger_entries_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "ledger_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_entries_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "ledger_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      ledger_transactions: {
        Row: {
          created_at: string
          id: number
          kind: string
        }
        Insert: {
          created_at?: string
          id?: never
          kind: string
        }
        Update: {
          created_at?: string
          id?: never
          kind?: string
        }
        Relationships: []
      }
      need_action_effects: {
        Row: {
          action_key: string
          delta: number
          need_key: string
        }
        Insert: {
          action_key: string
          delta: number
          need_key: string
        }
        Update: {
          action_key?: string
          delta?: number
          need_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "need_action_effects_action_key_fkey"
            columns: ["action_key"]
            isOneToOne: false
            referencedRelation: "need_actions"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "need_action_effects_need_key_fkey"
            columns: ["need_key"]
            isOneToOne: false
            referencedRelation: "need_types"
            referencedColumns: ["key"]
          },
        ]
      }
      need_actions: {
        Row: {
          cooldown_minutes: number
          key: string
          required_min: number | null
          required_need: string | null
          sort_order: number
        }
        Insert: {
          cooldown_minutes: number
          key: string
          required_min?: number | null
          required_need?: string | null
          sort_order: number
        }
        Update: {
          cooldown_minutes?: number
          key?: string
          required_min?: number | null
          required_need?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "need_actions_required_need_fkey"
            columns: ["required_need"]
            isOneToOne: false
            referencedRelation: "need_types"
            referencedColumns: ["key"]
          },
        ]
      }
      need_types: {
        Row: {
          decay_per_hour: number
          initial_value: number
          key: string
          low_below: number
          sort_order: number
        }
        Insert: {
          decay_per_hour: number
          initial_value: number
          key: string
          low_below: number
          sort_order: number
        }
        Update: {
          decay_per_hour?: number
          initial_value?: number
          key?: string
          low_below?: number
          sort_order?: number
        }
        Relationships: []
      }
      parties: {
        Row: {
          created_at: string
          id: string
          kind: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
        }
        Relationships: []
      }
      player_blocks: {
        Row: {
          blocked_character_id: string
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        Insert: {
          blocked_character_id: string
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_character_id?: string
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_blocks_blocked_character_id_fkey"
            columns: ["blocked_character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      rent_arrears: {
        Row: {
          amount_cents: number
          character_id: string
          due_on: string
          housing_key: string
          id: number
          paid_at: string | null
        }
        Insert: {
          amount_cents: number
          character_id: string
          due_on: string
          housing_key: string
          id?: never
          paid_at?: string | null
        }
        Update: {
          amount_cents?: number
          character_id?: string
          due_on?: string
          housing_key?: string
          id?: never
          paid_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rent_arrears_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rent_arrears_housing_key_fkey"
            columns: ["housing_key"]
            isOneToOne: false
            referencedRelation: "housing_types"
            referencedColumns: ["key"]
          },
        ]
      }
      service_requests: {
        Row: {
          answered_at: string | null
          buyer_id: string
          created_at: string
          expires_at: string
          id: number
          job_key: string
          price_cents: number
          provider_id: string
          status: string
        }
        Insert: {
          answered_at?: string | null
          buyer_id: string
          created_at?: string
          expires_at?: string
          id?: never
          job_key: string
          price_cents: number
          provider_id: string
          status?: string
        }
        Update: {
          answered_at?: string | null
          buyer_id?: string
          created_at?: string
          expires_at?: string
          id?: never
          job_key?: string
          price_cents?: number
          provider_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_job_key_fkey"
            columns: ["job_key"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "service_requests_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      service_sales: {
        Row: {
          buyer_id: string
          id: number
          job_key: string
          price_cents: number
          provider_id: string
          sold_at: string
        }
        Insert: {
          buyer_id: string
          id?: never
          job_key: string
          price_cents: number
          provider_id: string
          sold_at?: string
        }
        Update: {
          buyer_id?: string
          id?: never
          job_key?: string
          price_cents?: number
          provider_id?: string
          sold_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_sales_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_sales_job_key_fkey"
            columns: ["job_key"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "service_sales_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      world_clock_periods: {
        Row: {
          game_year_at_start: number
          id: number
          real_days_per_year: number
          starts_at: string
        }
        Insert: {
          game_year_at_start: number
          id?: never
          real_days_per_year: number
          starts_at: string
        }
        Update: {
          game_year_at_start?: number
          id?: never
          real_days_per_year?: number
          starts_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      answer_service_request: {
        Args: { p_accept: boolean; p_provider_id: string; p_request_id: number }
        Returns: undefined
      }
      available_services: {
        Args: { p_buyer_id: string }
        Returns: {
          avatar: Json
          effects: Json
          first_name: string
          job_key: string
          last_name: string
          next_purchase_at: string
          price_cents: number
          provider_id: string
        }[]
      }
      block_player: { Args: { p_character_id: string }; Returns: undefined }
      buy_item: {
        Args: {
          p_character_id: string
          p_expected_price: number
          p_item_key: string
        }
        Returns: undefined
      }
      cancel_service_request: {
        Args: { p_buyer_id: string; p_request_id: number }
        Returns: undefined
      }
      character_state: { Args: { p_character_id: string }; Returns: Json }
      create_character: {
        Args: { p_avatar: Json; p_first_name: string; p_last_name: string }
        Returns: string
      }
      economy_state: { Args: { p_character_id: string }; Returns: Json }
      game_year: { Args: { p_at?: string }; Returns: number }
      housing_state: { Args: { p_character_id: string }; Returns: Json }
      incoming_requests: {
        Args: { p_provider_id: string }
        Returns: {
          buyer_id: string
          buyer_name: string
          expires_at: string
          id: number
          job_key: string
          price_cents: number
        }[]
      }
      moderate_character: {
        Args: { p_action: string; p_character_id: string }
        Returns: undefined
      }
      moderation_queue: {
        Args: never
        Returns: {
          character_id: string
          hidden: boolean
          name: string
          reasons: string[]
          reports: number
        }[]
      }
      move_in: {
        Args: {
          p_character_id: string
          p_expected_rent: number
          p_housing_key: string
        }
        Returns: undefined
      }
      move_out: { Args: { p_character_id: string }; Returns: undefined }
      my_blocks: {
        Args: never
        Returns: {
          character_id: string
          name: string
        }[]
      }
      my_characters: {
        Args: never
        Returns: {
          age: number
          avatar: Json
          first_name: string
          id: string
          last_name: string
          next_birthday_at: string
          status: string
          coma_at: string | null
        }[]
      }
      my_sales: {
        Args: { p_character_id: string }
        Returns: {
          buyer_name: string
          job_key: string
          price_cents: number
          sold_at: string
        }[]
      }
      my_service_requests: {
        Args: { p_buyer_id: string }
        Returns: {
          id: number
          job_key: string
          price_cents: number
          provider_id: string
          provider_name: string
          status: string
        }[]
      }
      need_value: {
        Args: { p_decay: number; p_updated_at: string; p_value: number }
        Returns: number
      }
      pay_rent_debt: { Args: { p_character_id: string }; Returns: undefined }
      perform_action: {
        Args: { p_action_key: string; p_character_id: string }
        Returns: undefined
      }
      report_player: {
        Args: { p_character_id: string; p_reason: string }
        Returns: undefined
      }
      request_service: {
        Args: {
          p_buyer_id: string
          p_expected_job: string
          p_expected_price: number
          p_provider_id: string
        }
        Returns: undefined
      }
      rest_at_home: { Args: { p_character_id: string }; Returns: undefined }
      set_service_open: {
        Args: { p_character_id: string; p_open: boolean }
        Returns: undefined
      }
      take_job: {
        Args: { p_character_id: string; p_job_key: string }
        Returns: undefined
      }
      unblock_player: { Args: { p_character_id: string }; Returns: undefined }
      use_item: {
        Args: { p_character_id: string; p_item_key: string }
        Returns: undefined
      }
      comment_moderation_queue: {
        Args: never
        Returns: {
          author_name: string
          body: string
          comment_id: number
          hidden: boolean
          profile_name: string
          reasons: string[]
          reports: number
        }[]
      }
      decide_comment: {
        Args: { p_action: string; p_character_id: string; p_comment_id: number }
        Returns: undefined
      }
      delete_comment: {
        Args: { p_author_id: string; p_comment_id: number }
        Returns: undefined
      }
      moderate_comment: {
        Args: { p_action: string; p_comment_id: number }
        Returns: undefined
      }
      my_profile: {
        Args: { p_character_id: string }
        Returns: {
          banner: string | null
          bio: string | null
          comments_open: boolean
          draft_banner: string
          draft_bio: string
          draft_mood: string | null
          mood: string | null
          pending_comments: number
          published_at: string | null
        }[]
      }
      post_comment: {
        Args: { p_author_id: string; p_body: string; p_profile_id: string }
        Returns: undefined
      }
      profile_comments_for: {
        Args: { p_profile_id: string }
        Returns: {
          author_id: string
          author_name: string
          body: string
          created_at: string
          id: number
          mine: boolean
          status: string
        }[]
      }
      public_profile: {
        Args: { p_character_id: string }
        Returns: {
          age: number
          avatar: Json
          banner: string | null
          bio: string | null
          character_id: string
          comments_open: boolean
          first_name: string
          is_mine: boolean
          job_key: string | null
          last_name: string
          member_since: string
          mood: string | null
          published: boolean
        }[]
      }
      coma_state: { Args: { p_character_id: string }; Returns: Json }
      release_soul: {
        Args: { p_character_id: string; p_confirm: string }
        Returns: undefined
      }
      upload_profile_image: {
        Args: { p_character_id: string; p_data: string }
        Returns: string
      }
      profile_image_data: { Args: { p_image_id: string }; Returns: string }
      my_profile_images: {
        Args: { p_character_id: string }
        Returns: { id: string; status: string; size_bytes: number; created_at: string }[]
      }
      my_profile_doc: {
        Args: { p_character_id: string }
        Returns: {
          draft_doc: Json | null
          doc: Json | null
          draft_bio: string | null
          bio: string | null
        }[]
      }
      save_profile: {
        Args: { p_character_id: string; p_banner: string; p_mood: string | null; p_doc: Json }
        Returns: undefined
      }
      public_profile_doc: { Args: { p_character_id: string }; Returns: Json }
      image_moderation_queue: {
        Args: never
        Returns: { image_id: string; owner_name: string; size_bytes: number; created_at: string }[]
      }
      moderate_image: {
        Args: { p_image_id: string; p_action: string }
        Returns: undefined
      }
      my_interaction_totals: {
        Args: { p_character_id: string }
        Returns: { type: string; received: number; sent: number }[]
      }
      publish_profile: { Args: { p_character_id: string }; Returns: undefined }
      report_comment: {
        Args: { p_comment_id: number; p_reason: string }
        Returns: undefined
      }
      save_profile_draft: {
        Args: {
          p_banner: string
          p_bio: string
          p_character_id: string
          p_mood: string | null
        }
        Returns: undefined
      }
      set_comments_open: {
        Args: { p_character_id: string; p_open: boolean }
        Returns: undefined
      }
      job_page: {
        Args: { p_character_id: string }
        Returns: {
          character_id: string
          effects: Json
          first_name: string
          is_mine: boolean
          job_key: string
          last_name: string
          offering: boolean
          presentation: string
          price_cents: number
          sex: string
        }[]
      }
      online_players: {
        Args: never
        Returns: {
          age: number
          character_id: string
          first_name: string
          is_mine: boolean
          job_key: string | null
          last_name: string
          rank_key: string
          seen_at: string
          sex: string
        }[]
      }
      save_job_presentation: {
        Args: { p_body: string; p_character_id: string }
        Returns: undefined
      }
      touch_presence: { Args: { p_character_id: string }; Returns: undefined }
      my_statement: {
        Args: { p_character_id: string }
        Returns: {
          amount_cents: number
          balance_after_cents: number
          created_at: string
          id: number
          kind: string
        }[]
      }
      citizenship_state: { Args: { p_character_id: string }; Returns: Json }
      add_journal_note: {
        Args: { p_body: string; p_character_id: string }
        Returns: undefined
      }
      delete_journal_note: {
        Args: { p_character_id: string; p_entry_id: number }
        Returns: undefined
      }
      journal_summary: { Args: { p_character_id: string }; Returns: Json }
      my_journal: {
        Args: {
          p_before?: number
          p_category?: string
          p_character_id: string
          p_limit?: number
        }
        Returns: {
          category: string
          data: Json
          id: number
          occurred_at: string
          other_id: string | null
          other_name: string | null
          type: string
        }[]
      }
      interaction_state: {
        Args: { p_character_id: string; p_other_id: string }
        Returns: {
          available_at: string | null
          open: boolean
          total: number
          type: string
        }[]
      }
      my_interactions_open: { Args: { p_character_id: string }; Returns: boolean }
      send_interaction: {
        Args: { p_receiver_id: string; p_sender_id: string; p_type: string }
        Returns: string
      }
      set_interactions_open: {
        Args: { p_character_id: string; p_open: boolean }
        Returns: undefined
      }
      achievements_state: { Args: { p_character_id: string }; Returns: Json }
      city_counts: {
        Args: never
        Returns: { active: number; online: number; registered: number }[]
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
  public: {
    Enums: {},
  },
} as const

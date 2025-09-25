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
      kyc_documents: {
        Row: {
          document_number: string | null
          document_type: Database["public"]["Enums"]["kyc_document_type"]
          document_url: string
          id: string
          status: Database["public"]["Enums"]["kyc_status"] | null
          uploaded_at: string
          user_id: string
          verified_at: string | null
        }
        Insert: {
          document_number?: string | null
          document_type: Database["public"]["Enums"]["kyc_document_type"]
          document_url: string
          id?: string
          status?: Database["public"]["Enums"]["kyc_status"] | null
          uploaded_at?: string
          user_id: string
          verified_at?: string | null
        }
        Update: {
          document_number?: string | null
          document_type?: Database["public"]["Enums"]["kyc_document_type"]
          document_url?: string
          id?: string
          status?: Database["public"]["Enums"]["kyc_status"] | null
          uploaded_at?: string
          user_id?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      monthly_achievements: {
        Row: {
          created_at: string
          id: string
          milestone_10k_achieved: boolean
          milestone_10k_bonus_awarded: boolean
          milestone_15k_achieved: boolean
          milestone_15k_bonus_awarded: boolean
          milestone_20k_achieved: boolean
          milestone_20k_bonus_awarded: boolean
          month_year: string
          total_points_earned: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          milestone_10k_achieved?: boolean
          milestone_10k_bonus_awarded?: boolean
          milestone_15k_achieved?: boolean
          milestone_15k_bonus_awarded?: boolean
          milestone_20k_achieved?: boolean
          milestone_20k_bonus_awarded?: boolean
          month_year: string
          total_points_earned?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          milestone_10k_achieved?: boolean
          milestone_10k_bonus_awarded?: boolean
          milestone_15k_achieved?: boolean
          milestone_15k_bonus_awarded?: boolean
          milestone_20k_achieved?: boolean
          milestone_20k_bonus_awarded?: boolean
          month_year?: string
          total_points_earned?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          date_of_birth: string | null
          full_name: string | null
          gender: string | null
          id: string
          is_blocked: boolean | null
          kyc_status: Database["public"]["Enums"]["kyc_status"] | null
          kyc_verified: boolean | null
          phone: string | null
          pincode: string | null
          state: string | null
          total_co2_saved_kg: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name?: string | null
          gender?: string | null
          id?: string
          is_blocked?: boolean | null
          kyc_status?: Database["public"]["Enums"]["kyc_status"] | null
          kyc_verified?: boolean | null
          phone?: string | null
          pincode?: string | null
          state?: string | null
          total_co2_saved_kg?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name?: string | null
          gender?: string | null
          id?: string
          is_blocked?: boolean | null
          kyc_status?: Database["public"]["Enums"]["kyc_status"] | null
          kyc_verified?: boolean | null
          phone?: string | null
          pincode?: string | null
          state?: string | null
          total_co2_saved_kg?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ride_bookings: {
        Row: {
          booking_time: string
          co2_saved_kg: number | null
          id: string
          passenger_id: string
          points_paid: number
          ride_id: string
          seats_booked: number
          status: string | null
        }
        Insert: {
          booking_time?: string
          co2_saved_kg?: number | null
          id?: string
          passenger_id: string
          points_paid: number
          ride_id: string
          seats_booked?: number
          status?: string | null
        }
        Update: {
          booking_time?: string
          co2_saved_kg?: number | null
          id?: string
          passenger_id?: string
          points_paid?: number
          ride_id?: string
          seats_booked?: number
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ride_bookings_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "rides"
            referencedColumns: ["id"]
          },
        ]
      }
      rides: {
        Row: {
          available_seats: number
          created_at: string
          departure_time: string
          destination: string
          distance_km: number
          driver_id: string
          id: string
          origin: string
          points_per_km: number | null
          status: Database["public"]["Enums"]["ride_status"] | null
          total_points: number
          updated_at: string
        }
        Insert: {
          available_seats: number
          created_at?: string
          departure_time: string
          destination: string
          distance_km: number
          driver_id: string
          id?: string
          origin: string
          points_per_km?: number | null
          status?: Database["public"]["Enums"]["ride_status"] | null
          total_points: number
          updated_at?: string
        }
        Update: {
          available_seats?: number
          created_at?: string
          departure_time?: string
          destination?: string
          distance_km?: number
          driver_id?: string
          id?: string
          origin?: string
          points_per_km?: number | null
          status?: Database["public"]["Enums"]["ride_status"] | null
          total_points?: number
          updated_at?: string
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
          role?: Database["public"]["Enums"]["app_role"]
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
      wallet: {
        Row: {
          balance: number | null
          created_at: string
          id: string
          total_earned: number | null
          total_spent: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number | null
          created_at?: string
          id?: string
          total_earned?: number | null
          total_spent?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number | null
          created_at?: string
          id?: string
          total_earned?: number | null
          total_spent?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string
          id: string
          ride_id: string | null
          transaction_type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          description: string
          id?: string
          ride_id?: string | null
          transaction_type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          id?: string
          ride_id?: string | null
          transaction_type?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: {
        Args: { _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
      kyc_document_type: "aadhar" | "driving_license" | "vehicle_rc"
      kyc_status: "pending" | "approved" | "rejected"
      ride_status: "active" | "completed" | "cancelled"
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
      app_role: ["admin", "user"],
      kyc_document_type: ["aadhar", "driving_license", "vehicle_rc"],
      kyc_status: ["pending", "approved", "rejected"],
      ride_status: ["active", "completed", "cancelled"],
    },
  },
} as const

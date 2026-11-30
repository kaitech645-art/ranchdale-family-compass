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
      audit_log: {
        Row: {
          action: string
          created_at: string
          id: number
          new_data: Json | null
          old_data: Json | null
          record_id: string | null
          table_name: string
          user_email: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          id?: number
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name: string
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: number
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name?: string
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      classes: {
        Row: {
          class_teacher_id: string | null
          grade: number
          id: string
          name: string
          stream: string
        }
        Insert: {
          class_teacher_id?: string | null
          grade: number
          id?: string
          name: string
          stream?: string
        }
        Update: {
          class_teacher_id?: string | null
          grade?: number
          id?: string
          name?: string
          stream?: string
        }
        Relationships: [
          {
            foreignKeyName: "classes_class_teacher_id_fkey"
            columns: ["class_teacher_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      fee_structures: {
        Row: {
          amount: number
          grade: number
          id: string
          item: string
          term_id: string
        }
        Insert: {
          amount: number
          grade: number
          id?: string
          item?: string
          term_id: string
        }
        Update: {
          amount?: number
          grade?: number
          id?: string
          item?: string
          term_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fee_structures_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "student_term_balances"
            referencedColumns: ["term_id"]
          },
          {
            foreignKeyName: "fee_structures_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "terms"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_children: {
        Row: {
          created_at: string
          gender: string
          id: string
          level: string
          name: string
          parent_id: string
        }
        Insert: {
          created_at?: string
          gender: string
          id?: string
          level?: string
          name: string
          parent_id?: string
        }
        Update: {
          created_at?: string
          gender?: string
          id?: string
          level?: string
          name?: string
          parent_id?: string
        }
        Relationships: []
      }
      parent_profiles: {
        Row: {
          created_at: string
          full_name: string
          updated_at: string
          user_id: string
          whatsapp: string
        }
        Insert: {
          created_at?: string
          full_name?: string
          updated_at?: string
          user_id: string
          whatsapp?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          updated_at?: string
          user_id?: string
          whatsapp?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string
          notes: string
          paid_on: string
          receipt_no: string
          received_by: string | null
          reference: string
          student_id: string
          term_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method: string
          notes?: string
          paid_on?: string
          receipt_no?: string
          received_by?: string | null
          reference?: string
          student_id: string
          term_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string
          notes?: string
          paid_on?: string
          receipt_no?: string
          received_by?: string | null
          reference?: string
          student_id?: string
          term_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_term_balances"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "student_term_balances"
            referencedColumns: ["term_id"]
          },
          {
            foreignKeyName: "payments_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "terms"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
        }
        Insert: {
          created_at?: string
          email?: string
          full_name?: string
          id: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
        }
        Relationships: []
      }
      staff: {
        Row: {
          address: string
          contract_status: string
          created_at: string
          email: string
          employed_on: string | null
          first_name: string
          gender: string
          id: string
          last_name: string
          phone: string
          position: string
          staff_no: string
          subjects: string[]
          title: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          address?: string
          contract_status?: string
          created_at?: string
          email?: string
          employed_on?: string | null
          first_name: string
          gender?: string
          id?: string
          last_name: string
          phone?: string
          position?: string
          staff_no: string
          subjects?: string[]
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          address?: string
          contract_status?: string
          created_at?: string
          email?: string
          employed_on?: string | null
          first_name?: string
          gender?: string
          id?: string
          last_name?: string
          phone?: string
          position?: string
          staff_no?: string
          subjects?: string[]
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      staff_attendance: {
        Row: {
          created_at: string
          date: string
          id: string
          marked_by: string | null
          note: string
          staff_id: string
          status: string
        }
        Insert: {
          created_at?: string
          date: string
          id?: string
          marked_by?: string | null
          note?: string
          staff_id: string
          status: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          marked_by?: string | null
          note?: string
          staff_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_attendance_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      student_attendance: {
        Row: {
          class_id: string | null
          created_at: string
          date: string
          id: string
          marked_by: string | null
          note: string
          status: string
          student_id: string
        }
        Insert: {
          class_id?: string | null
          created_at?: string
          date: string
          id?: string
          marked_by?: string | null
          note?: string
          status: string
          student_id: string
        }
        Update: {
          class_id?: string | null
          created_at?: string
          date?: string
          id?: string
          marked_by?: string | null
          note?: string
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_attendance_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_term_balances"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          address: string
          class_id: string | null
          created_at: string
          date_of_birth: string | null
          enrolled_on: string
          first_name: string
          gender: string
          guardian_name: string
          guardian_phone: string
          id: string
          last_name: string
          photo_path: string | null
          status: string
          student_no: string
          updated_at: string
        }
        Insert: {
          address?: string
          class_id?: string | null
          created_at?: string
          date_of_birth?: string | null
          enrolled_on?: string
          first_name: string
          gender?: string
          guardian_name?: string
          guardian_phone?: string
          id?: string
          last_name: string
          photo_path?: string | null
          status?: string
          student_no?: string
          updated_at?: string
        }
        Update: {
          address?: string
          class_id?: string | null
          created_at?: string
          date_of_birth?: string | null
          enrolled_on?: string
          first_name?: string
          gender?: string
          guardian_name?: string
          guardian_phone?: string
          id?: string
          last_name?: string
          photo_path?: string | null
          status?: string
          student_no?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      terms: {
        Row: {
          academic_year: number
          end_date: string
          id: string
          is_current: boolean
          start_date: string
          term_no: number
        }
        Insert: {
          academic_year: number
          end_date: string
          id?: string
          is_current?: boolean
          start_date: string
          term_no: number
        }
        Update: {
          academic_year?: number
          end_date?: string
          id?: string
          is_current?: boolean
          start_date?: string
          term_no?: number
        }
        Relationships: []
      }
      uniform_order_notes: {
        Row: {
          notes: string
          order_id: string
          updated_at: string
        }
        Insert: {
          notes?: string
          order_id: string
          updated_at?: string
        }
        Update: {
          notes?: string
          order_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "uniform_order_notes_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "uniform_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      uniform_orders: {
        Row: {
          child_gender: string
          child_id: string | null
          child_level: string
          child_name: string
          created_at: string
          id: string
          items: Json
          order_number: string
          parent_id: string
          parent_name: string
          parent_whatsapp: string
          status: string
          total: number
          updated_at: string
        }
        Insert: {
          child_gender?: string
          child_id?: string | null
          child_level?: string
          child_name: string
          created_at?: string
          id?: string
          items: Json
          order_number: string
          parent_id: string
          parent_name: string
          parent_whatsapp: string
          status?: string
          total: number
          updated_at?: string
        }
        Update: {
          child_gender?: string
          child_id?: string | null
          child_level?: string
          child_name?: string
          created_at?: string
          id?: string
          items?: Json
          order_number?: string
          parent_id?: string
          parent_name?: string
          parent_whatsapp?: string
          status?: string
          total?: number
          updated_at?: string
        }
        Relationships: []
      }
      uniform_shop_settings: {
        Row: {
          airtel_name: string
          airtel_number: string
          collection_info: string
          id: number
          size_guide: string
          updated_at: string
          website_url: string
          whatsapp_number: string
        }
        Insert: {
          airtel_name?: string
          airtel_number?: string
          collection_info?: string
          id?: number
          size_guide?: string
          updated_at?: string
          website_url?: string
          whatsapp_number?: string
        }
        Update: {
          airtel_name?: string
          airtel_number?: string
          collection_info?: string
          id?: number
          size_guide?: string
          updated_at?: string
          website_url?: string
          whatsapp_number?: string
        }
        Relationships: []
      }
      uniforms: {
        Row: {
          active: boolean
          category: string
          colour: string
          created_at: string
          description: string
          gender: string
          id: string
          is_sample: boolean
          level: string
          material: string
          name: string
          photos: Json
          sample_photo: string | null
          sizes: Json
          updated_at: string
        }
        Insert: {
          active?: boolean
          category?: string
          colour?: string
          created_at?: string
          description?: string
          gender?: string
          id?: string
          is_sample?: boolean
          level?: string
          material?: string
          name: string
          photos?: Json
          sample_photo?: string | null
          sizes?: Json
          updated_at?: string
        }
        Update: {
          active?: boolean
          category?: string
          colour?: string
          created_at?: string
          description?: string
          gender?: string
          id?: string
          is_sample?: boolean
          level?: string
          material?: string
          name?: string
          photos?: Json
          sample_photo?: string | null
          sizes?: Json
          updated_at?: string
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
      attendance_daily: {
        Row: {
          absent: number | null
          class_id: string | null
          date: string | null
          present: number | null
          total: number | null
        }
        Relationships: [
          {
            foreignKeyName: "student_attendance_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      payments_monthly: {
        Row: {
          method: string | null
          month: string | null
          payments: number | null
          term_id: string | null
          total: number | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "student_term_balances"
            referencedColumns: ["term_id"]
          },
          {
            foreignKeyName: "payments_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "terms"
            referencedColumns: ["id"]
          },
        ]
      }
      student_term_balances: {
        Row: {
          academic_year: number | null
          amount_due: number | null
          amount_paid: number | null
          balance: number | null
          class_id: string | null
          class_name: string | null
          first_name: string | null
          grade: number | null
          guardian_name: string | null
          guardian_phone: string | null
          last_name: string | null
          status: string | null
          student_id: string | null
          student_no: string | null
          term_id: string | null
          term_no: number | null
        }
        Relationships: [
          {
            foreignKeyName: "students_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      absence_report: {
        Args: { _from: string; _to: string }
        Returns: {
          absent: number
          days: number
          excused: number
          late: number
          student_id: string
        }[]
      }
      cancel_uniform_order: { Args: { _order_id: string }; Returns: boolean }
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_class_teacher: {
        Args: { _class_id: string; _user_id: string }
        Returns: boolean
      }
      place_uniform_order: {
        Args: { _child_id: string; _lines: Json }
        Returns: {
          id: string
          order_number: string
        }[]
      }
    }
    Enums: {
      app_role:
        | "super_admin"
        | "headteacher"
        | "bursar"
        | "teacher"
        | "director"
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
      app_role: ["super_admin", "headteacher", "bursar", "teacher", "director"],
    },
  },
} as const

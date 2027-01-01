export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string;
          client_type: string | null;
          created_at: string;
          detail: string | null;
          id: string;
          path: string | null;
          user_agent: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          client_type?: string | null;
          created_at?: string;
          detail?: string | null;
          id?: string;
          path?: string | null;
          user_agent?: string | null;
          user_id?: string | null;
        };
        Update: {
          action?: string;
          client_type?: string | null;
          created_at?: string;
          detail?: string | null;
          id?: string;
          path?: string | null;
          user_agent?: string | null;
          user_id?: string | null;
        };
        Relationships: [];
      };
      bookings: {
        Row: {
          assigned_to: string | null;
          amount: number;
          booking_date: string;
          booking_time: string;
          budget: string | null;
          company: string | null;
          created_at: string;
          description: string | null;
          email: string | null;
          id: string;
          phone: string | null;
          service_category: string;
          staff_preference: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          assigned_to?: string | null;
          amount?: number;
          booking_date: string;
          booking_time: string;
          budget?: string | null;
          company?: string | null;
          created_at?: string;
          description?: string | null;
          email?: string | null;
          id?: string;
          phone?: string | null;
          service_category: string;
          staff_preference?: string;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          assigned_to?: string | null;
          amount?: number;
          booking_date?: string;
          booking_time?: string;
          budget?: string | null;
          company?: string | null;
          created_at?: string;
          description?: string | null;
          email?: string | null;
          id?: string;
          phone?: string | null;
          service_category?: string;
          staff_preference?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      blocked_booking_dates: {
        Row: {
          booking_date: string;
          created_at: string;
          created_by: string | null;
        };
        Insert: {
          booking_date: string;
          created_at?: string;
          created_by?: string | null;
        };
        Update: {
          booking_date?: string;
          created_at?: string;
          created_by?: string | null;
        };
        Relationships: [];
      };
      admin_calendar_events: {
        Row: {
          created_at: string;
          created_by: string | null;
          event_date: string;
          event_time: string;
          id: string;
          title: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          event_date: string;
          event_time: string;
          id?: string;
          title: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          event_date?: string;
          event_time?: string;
          id?: string;
          title?: string;
        };
        Relationships: [];
      };
      cart_items: {
        Row: {
          created_at: string;
          id: string;
          notes: string | null;
          quantity: number;
          service_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          notes?: string | null;
          quantity?: number;
          service_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          notes?: string | null;
          quantity?: number;
          service_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cart_items_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      client_notes: {
        Row: {
          body: NonNullable<Json>;
          created_at: string;
          doc_number: string;
          edited: boolean;
          id: string;
          issued_at: string;
          kind: string;
          order_id: string | null;
          period: string | null;
          recipient: string | null;
          status: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: NonNullable<Json>;
          created_at?: string;
          doc_number: string;
          edited?: boolean;
          id?: string;
          issued_at?: string;
          kind: string;
          order_id?: string | null;
          period?: string | null;
          recipient?: string | null;
          status?: string;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          body?: NonNullable<Json>;
          created_at?: string;
          doc_number?: string;
          edited?: boolean;
          id?: string;
          issued_at?: string;
          kind?: string;
          order_id?: string | null;
          period?: string | null;
          recipient?: string | null;
          status?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "client_notes_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      companies: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          industry: string;
          logo_url: string | null;
          name: string;
          services: string[];
          slug: string;
          socials: NonNullable<Json>;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          industry: string;
          logo_url?: string | null;
          name: string;
          services?: string[];
          slug: string;
          socials?: NonNullable<Json>;
          website?: string | null;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          industry?: string;
          logo_url?: string | null;
          name?: string;
          services?: string[];
          slug?: string;
          socials?: NonNullable<Json>;
          website?: string | null;
        };
        Relationships: [];
      };
      events: {
        Row: {
          category: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          ends_at: string | null;
          id: string;
          image_url: string | null;
          is_published: boolean;
          location: string | null;
          starts_at: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          ends_at?: string | null;
          id?: string;
          image_url?: string | null;
          is_published?: boolean;
          location?: string | null;
          starts_at: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          category?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          ends_at?: string | null;
          id?: string;
          image_url?: string | null;
          is_published?: boolean;
          location?: string | null;
          starts_at?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      kpi_entries: {
        Row: {
          created_at: string;
          id: string;
          metric: string;
          month: string;
          note: string | null;
          updated_at: string;
          updated_by: string | null;
          value: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          metric: string;
          month: string;
          note?: string | null;
          updated_at?: string;
          updated_by?: string | null;
          value?: number | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          metric?: string;
          month?: string;
          note?: string | null;
          updated_at?: string;
          updated_by?: string | null;
          value?: number | null;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          body: string;
          client_id: string;
          created_at: string;
          from_admin: boolean;
          id: string;
          order_id: string | null;
          sender_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          client_id: string;
          created_at?: string;
          from_admin?: boolean;
          id?: string;
          order_id?: string | null;
          sender_id: string;
        };
        Update: {
          body?: string;
          client_id?: string;
          created_at?: string;
          from_admin?: boolean;
          id?: string;
          order_id?: string | null;
          sender_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          body: string | null;
          created_at: string;
          id: string;
          link: string | null;
          order_id: string | null;
          read_at: string | null;
          title: string;
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string;
          id?: string;
          link?: string | null;
          order_id?: string | null;
          read_at?: string | null;
          title: string;
          type?: string;
          user_id: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          id?: string;
          link?: string | null;
          order_id?: string | null;
          read_at?: string | null;
          title?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      order_documents: {
        Row: {
          amount_paid: number;
          created_at: string;
          doc_number: string;
          edited: boolean;
          id: string;
          issued_at: string;
          kind: string;
          line_items: NonNullable<Json>;
          order_id: string;
          status: string;
          subtotal: number;
          summary: string | null;
          terms: string | null;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount_paid?: number;
          created_at?: string;
          doc_number: string;
          edited?: boolean;
          id?: string;
          issued_at?: string;
          kind: string;
          line_items?: NonNullable<Json>;
          order_id: string;
          status?: string;
          subtotal?: number;
          summary?: string | null;
          terms?: string | null;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          amount_paid?: number;
          created_at?: string;
          doc_number?: string;
          edited?: boolean;
          id?: string;
          issued_at?: string;
          kind?: string;
          line_items?: NonNullable<Json>;
          order_id?: string;
          status?: string;
          subtotal?: number;
          summary?: string | null;
          terms?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "order_documents_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      order_events: {
        Row: {
          actor_id: string | null;
          created_at: string;
          event_type: string;
          from_value: string | null;
          id: string;
          note: string | null;
          order_id: string;
          to_value: string | null;
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          created_at?: string;
          event_type: string;
          from_value?: string | null;
          id?: string;
          note?: string | null;
          order_id: string;
          to_value?: string | null;
        };
        Update: {
          actor_id?: string | null;
          created_at?: string;
          event_type?: string;
          from_value?: string | null;
          id?: string;
          note?: string | null;
          order_id?: string;
          to_value?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          amount: number;
          amount_paid: number;
          assigned_to: string | null;
          booking_id: string | null;
          cart_item_id: string | null;
          category: string;
          created_at: string;
          deadline: string | null;
          deposit_amount: number;
          group_id: string | null;
          id: string;
          notes: string | null;
          order_number: string;
          payment_status: string;
          stage: string;
          status: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount?: number;
          amount_paid?: number;
          assigned_to?: string | null;
          booking_id?: string | null;
          cart_item_id?: string | null;
          category: string;
          created_at?: string;
          deadline?: string | null;
          deposit_amount?: number;
          group_id?: string | null;
          id?: string;
          notes?: string | null;
          order_number?: string;
          payment_status?: string;
          stage?: string;
          status?: string;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          amount_paid?: number;
          assigned_to?: string | null;
          booking_id?: string | null;
          cart_item_id?: string | null;
          category?: string;
          created_at?: string;
          deadline?: string | null;
          deposit_amount?: number;
          group_id?: string | null;
          id?: string;
          notes?: string | null;
          order_number?: string;
          payment_status?: string;
          stage?: string;
          status?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_cart_item_id_fkey";
            columns: ["cart_item_id"];
            isOneToOne: true;
            referencedRelation: "cart_items";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          created_at: string;
          id: string;
          kind: string;
          method: string;
          order_id: string;
          payer_phone: string | null;
          reference: string | null;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          id?: string;
          kind?: string;
          method?: string;
          order_id: string;
          payer_phone?: string | null;
          reference?: string | null;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          id?: string;
          kind?: string;
          method?: string;
          order_id?: string;
          payer_phone?: string | null;
          reference?: string | null;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      portfolio_media: {
        Row: {
          category: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          id: string;
          media_type: string;
          size_bytes: number | null;
          storage_path: string | null;
          title: string;
          updated_at: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          category?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          media_type?: string;
          size_bytes?: number | null;
          storage_path?: string | null;
          title: string;
          updated_at?: string;
          url: string;
        };
        Update: {
          category?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          media_type?: string;
          size_bytes?: number | null;
          storage_path?: string | null;
          title?: string;
          updated_at?: string;
          url?: string;
        };
        Relationships: [];
      };
      portfolio_projects: {
        Row: {
          category: string;
          client: string | null;
          created_at: string;
          id: string;
          image_url: string | null;
          industry: string | null;
          problem: string | null;
          results: string | null;
          slug: string;
          solution: string | null;
          tech: string[];
          title: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          client?: string | null;
          created_at?: string;
          id?: string;
          image_url?: string | null;
          industry?: string | null;
          problem?: string | null;
          results?: string | null;
          slug: string;
          solution?: string | null;
          tech?: string[];
          title: string;
        };
        Update: {
          category?: string;
          client?: string | null;
          created_at?: string;
          id?: string;
          image_url?: string | null;
          industry?: string | null;
          problem?: string | null;
          results?: string | null;
          slug?: string;
          solution?: string | null;
          tech?: string[];
          title?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          client_type: string | null;
          company: string | null;
          created_at: string;
          department: string | null;
          email: string | null;
          first_name: string | null;
          id: string;
          last_name: string | null;
          phone: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          client_type?: string | null;
          company?: string | null;
          created_at?: string;
          department?: string | null;
          email?: string | null;
          first_name?: string | null;
          id: string;
          last_name?: string | null;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          client_type?: string | null;
          company?: string | null;
          created_at?: string;
          department?: string | null;
          email?: string | null;
          first_name?: string | null;
          id?: string;
          last_name?: string | null;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      reviews: {
        Row: {
          comment: string | null;
          created_at: string;
          id: string;
          order_id: string | null;
          rating: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          comment?: string | null;
          created_at?: string;
          id?: string;
          order_id?: string | null;
          rating?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          comment?: string | null;
          created_at?: string;
          id?: string;
          order_id?: string | null;
          rating?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      services: {
        Row: {
          category: string;
          created_at: string;
          description: string | null;
          icon: string | null;
          id: string;
          is_active: boolean;
          items: string[];
          price_from: number | null;
          slug: string;
          sort_order: number;
          summary: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string;
          description?: string | null;
          icon?: string | null;
          id?: string;
          is_active?: boolean;
          items?: string[];
          price_from?: number | null;
          slug: string;
          sort_order?: number;
          summary: string;
          title: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          description?: string | null;
          icon?: string | null;
          id?: string;
          is_active?: boolean;
          items?: string[];
          price_from?: number | null;
          slug?: string;
          sort_order?: number;
          summary?: string;
          title?: string;
        };
        Relationships: [];
      };
      testimonials: {
        Row: {
          company: string | null;
          created_at: string;
          id: string;
          name: string;
          quote: string;
          rating: number;
          role: string | null;
        };
        ComputedFields: never;
        Insert: {
          company?: string | null;
          created_at?: string;
          id?: string;
          name: string;
          quote: string;
          rating?: number;
          role?: string | null;
        };
        Update: {
          company?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
          quote?: string;
          rating?: number;
          role?: string | null;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      user_settings: {
        Row: {
          created_at: string;
          email_notifications: boolean;
          language: string;
          theme: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email_notifications?: boolean;
          language?: string;
          theme?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          email_notifications?: boolean;
          language?: string;
          theme?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_issue_report: {
        Args: {
          _body: Json;
          _kind: string;
          _period: string;
          _title: string;
          _user_id: string;
        };
        Returns: string;
      };
      client_display_name: { Args: { _user_id: string }; Returns: string };
      generate_monthly_report: {
        Args: { _month: string; _user_id: string };
        Returns: undefined;
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      is_team: { Args: { _user_id: string }; Returns: boolean };
      issue_client_note: {
        Args: {
          _body: Json;
          _kind: string;
          _order_id?: string;
          _period?: string;
          _title: string;
          _user_id: string;
        };
        Returns: undefined;
      };
      kpi_auto: { Args: { _month: string }; Returns: Json };
      kpi_staff_breakdown: {
        Args: { _week: string };
        Returns: {
          staff_id: string;
          staff_name: string;
          department: string | null;
          role: string;
          service_orders: number;
          active_orders: number;
          completed_orders: number;
          meetings: number;
          open_meetings: number;
          pipeline_value: number;
          meeting_pipeline_value: number;
          weekly_revenue: number;
        }[];
      };
    };
    Enums: {
      app_role: "admin" | "staff" | "client" | "ceo";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "staff", "client", "ceo"],
    },
  },
} as const;

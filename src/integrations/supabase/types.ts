export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      announcements: {
        Row: {
          body: string | null;
          created_at: string;
          id: string;
          link_url: string | null;
          published: boolean;
          title: string;
          updated_at: string;
        };
        Insert: {
          body?: string | null;
          created_at?: string;
          id?: string;
          link_url?: string | null;
          published?: boolean;
          title: string;
          updated_at?: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          id?: string;
          link_url?: string | null;
          published?: boolean;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      app_settings: {
        Row: {
          id: number;
          pix_key: string | null;
          pix_options: Json;
          pix_qr_url: string | null;
          pix_receiver: string | null;
          updated_at: string;
        };
        Insert: {
          id?: number;
          pix_key?: string | null;
          pix_options?: Json;
          pix_qr_url?: string | null;
          pix_receiver?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: number;
          pix_key?: string | null;
          pix_options?: Json;
          pix_qr_url?: string | null;
          pix_receiver?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      content_overrides: {
        Row: {
          data: Json;
          key: string;
          updated_at: string;
        };
        Insert: {
          data?: Json;
          key: string;
          updated_at?: string;
        };
        Update: {
          data?: Json;
          key?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      custom_pages: {
        Row: {
          body: string | null;
          content_blocks: Json | null;
          created_at: string;
          id: string;
          position: number;
          published: boolean;
          show_in_menu: boolean;
          slug: string;
          title: string;
          videos: Json;
          youtube_url: string | null;
          youtube_urls: string[] | null;
        };
        Insert: {
          body?: string | null;
          content_blocks?: Json | null;
          created_at?: string;
          id?: string;
          position?: number;
          published?: boolean;
          show_in_menu?: boolean;
          slug: string;
          title: string;
          videos?: Json;
          youtube_url?: string | null;
          youtube_urls?: string[] | null;
        };
        Update: {
          body?: string | null;
          content_blocks?: Json | null;
          created_at?: string;
          id?: string;
          position?: number;
          published?: boolean;
          show_in_menu?: boolean;
          slug?: string;
          title?: string;
          videos?: Json;
          youtube_url?: string | null;
          youtube_urls?: string[] | null;
        };
        Relationships: [];
      };
      devotional_overrides: {
        Row: {
          author: string | null;
          body: string;
          day_of_year: number;
          reference: string | null;
          title: string;
          updated_at: string;
          verse: string | null;
        };
        Insert: {
          author?: string | null;
          body: string;
          day_of_year: number;
          reference?: string | null;
          title: string;
          updated_at?: string;
          verse?: string | null;
        };
        Update: {
          author?: string | null;
          body?: string;
          day_of_year?: number;
          reference?: string | null;
          title?: string;
          updated_at?: string;
          verse?: string | null;
        };
        Relationships: [];
      };
      keepalive: {
        Row: {
          created_at: string;
          id: number;
          value: number;
        };
        Insert: {
          created_at?: string;
          id?: number;
          value: number;
        };
        Update: {
          created_at?: string;
          id?: number;
          value?: number;
        };
        Relationships: [];
      };
      membros: {
        Row: {
          criado_em: string | null;
          email: string;
          id: number;
          nome: string;
          senha_hash: string;
        };
        Insert: {
          criado_em?: string | null;
          email: string;
          id?: number;
          nome: string;
          senha_hash: string;
        };
        Update: {
          criado_em?: string | null;
          email?: string;
          id?: number;
          nome?: string;
          senha_hash?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          email: string;
          full_name: string | null;
          id: string;
          updated_at: string;
        };
        Insert: {
          email: string;
          full_name?: string | null;
          id: string;
          updated_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string | null;
          id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          name: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          name: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      system_pages: {
        Row: {
          content_blocks: Json;
          content_position: string;
          created_at: string;
          home_sections: Json;
          intro: string;
          published: boolean;
          show_announcements: boolean;
          show_original: boolean;
          slug: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          content_blocks?: Json;
          content_position?: string;
          created_at?: string;
          home_sections?: Json;
          intro?: string;
          published?: boolean;
          show_announcements?: boolean;
          show_original?: boolean;
          slug: string;
          title?: string;
          updated_at?: string;
        };
        Update: {
          content_blocks?: Json;
          content_position?: string;
          created_at?: string;
          home_sections?: Json;
          intro?: string;
          published?: boolean;
          show_announcements?: boolean;
          show_original?: boolean;
          slug?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          full_access: boolean;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          full_access?: boolean;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          full_access?: boolean;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      videos: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          position: number;
          published: boolean;
          title: string;
          updated_at: string;
          youtube_url: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          position?: number;
          published?: boolean;
          title: string;
          updated_at?: string;
          youtube_url: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          position?: number;
          published?: boolean;
          title?: string;
          updated_at?: string;
          youtube_url?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_exists: { Args: never; Returns: boolean };
      claim_first_admin: { Args: never; Returns: boolean };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      is_full_admin: { Args: { _user_id: string }; Returns: boolean };
    };
    Enums: {
      app_role: "admin" | "user";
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
      app_role: ["admin", "user"],
    },
  },
} as const;

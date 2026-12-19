export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      posts: {
        Row: {
          id: string;
          slug: string;
          title: string;
          description: string;
          date: string;
          categories: string[];
          image: string | null;
          body: string;
          published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          description: string;
          date?: string;
          categories?: string[];
          image?: string | null;
          body: string;
          published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          title?: string;
          description?: string;
          date?: string;
          categories?: string[];
          image?: string | null;
          body?: string;
          published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          title: string;
          slug: string;
          description: string;
          details: string;
          date: string;
          image: string;
          source_url: string | null;
          tags: string[];
          types: string[];
          images: string[];
          published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          description?: string;
          details?: string;
          date: string;
          image?: string;
          source_url?: string | null;
          tags?: string[];
          types?: string[];
          images?: string[];
          published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          slug?: string;
          description?: string;
          details?: string;
          date?: string;
          image?: string;
          source_url?: string | null;
          tags?: string[];
          types?: string[];
          images?: string[];
          published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      about_professional: {
        Row: {
          id: number;
          intro: string;
          work_intro: string;
          tech_intro: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          intro?: string;
          work_intro?: string;
          tech_intro?: string;
          updated_at?: string;
        };
        Update: {
          id?: number;
          intro?: string;
          work_intro?: string;
          tech_intro?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      portraits: {
        Row: {
          id: string;
          src: string;
          alt: string;
          kind: string;
          sort_order: number;
        };
        Insert: {
          id?: string;
          src: string;
          alt?: string;
          kind?: string;
          sort_order?: number;
        };
        Update: {
          id?: string;
          src?: string;
          alt?: string;
          kind?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      work_experiences: {
        Row: {
          id: string;
          role: string;
          time_span: string;
          body: string;
          skills: string[];
          orgs: Json;
          sort_order: number;
        };
        Insert: {
          id?: string;
          role: string;
          time_span?: string;
          body?: string;
          skills?: string[];
          orgs?: Json;
          sort_order?: number;
        };
        Update: {
          id?: string;
          role?: string;
          time_span?: string;
          body?: string;
          skills?: string[];
          orgs?: Json;
          sort_order?: number;
        };
        Relationships: [];
      };
      tech_groups: {
        Row: {
          id: string;
          title: string;
          items: Json;
          sort_order: number;
        };
        Insert: {
          id?: string;
          title: string;
          items?: Json;
          sort_order?: number;
        };
        Update: {
          id?: string;
          title?: string;
          items?: Json;
          sort_order?: number;
        };
        Relationships: [];
      };
      about_personal: {
        Row: {
          id: number;
          intro: string;
          youtube_url: string | null;
          updated_at: string;
        };
        Insert: {
          id?: number;
          intro?: string;
          youtube_url?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: number;
          intro?: string;
          youtube_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      music_images: {
        Row: {
          id: string;
          path: string;
          alt: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          path: string;
          alt?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          path?: string;
          alt?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      music_artists: {
        Row: {
          id: string;
          name: string;
          note: string;
          url: string | null;
          image_id: string | null;
          provider: string;
          provider_id: string;
          image_url: string | null;
          sort_order: number;
        };
        Insert: {
          id?: string;
          name: string;
          note?: string;
          url?: string | null;
          image_id?: string | null;
          provider?: string;
          provider_id?: string;
          image_url?: string | null;
          sort_order?: number;
        };
        Update: {
          id?: string;
          name?: string;
          note?: string;
          url?: string | null;
          image_id?: string | null;
          provider?: string;
          provider_id?: string;
          image_url?: string | null;
          sort_order?: number;
        };
        Relationships: [];
      };
      music_albums: {
        Row: {
          id: string;
          title: string;
          artist_name: string;
          note: string;
          url: string | null;
          image_id: string | null;
          provider: string;
          provider_id: string;
          image_url: string | null;
          sort_order: number;
        };
        Insert: {
          id?: string;
          title: string;
          artist_name?: string;
          note?: string;
          url?: string | null;
          image_id?: string | null;
          provider?: string;
          provider_id?: string;
          image_url?: string | null;
          sort_order?: number;
        };
        Update: {
          id?: string;
          title?: string;
          artist_name?: string;
          note?: string;
          url?: string | null;
          image_id?: string | null;
          provider?: string;
          provider_id?: string;
          image_url?: string | null;
          sort_order?: number;
        };
        Relationships: [];
      };
      music_songs: {
        Row: {
          id: string;
          title: string;
          artist_name: string;
          album_name: string;
          note: string;
          url: string | null;
          image_id: string | null;
          provider: string;
          provider_id: string;
          image_url: string | null;
          sort_order: number;
        };
        Insert: {
          id?: string;
          title: string;
          artist_name?: string;
          album_name?: string;
          note?: string;
          url?: string | null;
          image_id?: string | null;
          provider?: string;
          provider_id?: string;
          image_url?: string | null;
          sort_order?: number;
        };
        Update: {
          id?: string;
          title?: string;
          artist_name?: string;
          album_name?: string;
          note?: string;
          url?: string | null;
          image_id?: string | null;
          provider?: string;
          provider_id?: string;
          image_url?: string | null;
          sort_order?: number;
        };
        Relationships: [];
      };
      resume: {
        Row: {
          id: number;
          path: string | null;
          filename: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          path?: string | null;
          filename?: string;
          updated_at?: string;
        };
        Update: {
          id?: number;
          path?: string | null;
          filename?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      subscribers: {
        Row: {
          id: string;
          email: string;
          status: 'pending' | 'confirmed' | 'unsubscribed';
          source: 'blog' | 'post' | 'footer' | 'admin';
          token: string;
          created_at: string;
          confirm_sent_at: string | null;
          confirmed_at: string | null;
          unsubscribed_at: string | null;
        };
        Insert: {
          id?: string;
          email: string;
          status?: 'pending' | 'confirmed' | 'unsubscribed';
          source?: 'blog' | 'post' | 'footer' | 'admin';
          token?: string;
          created_at?: string;
          confirm_sent_at?: string | null;
          confirmed_at?: string | null;
          unsubscribed_at?: string | null;
        };
        Update: {
          id?: string;
          email?: string;
          status?: 'pending' | 'confirmed' | 'unsubscribed';
          source?: 'blog' | 'post' | 'footer' | 'admin';
          token?: string;
          created_at?: string;
          confirm_sent_at?: string | null;
          confirmed_at?: string | null;
          unsubscribed_at?: string | null;
        };
        Relationships: [];
      };
      newsletter_issues: {
        Row: {
          id: string;
          kind: 'post' | 'custom';
          post_id: string | null;
          subject: string;
          preheader: string;
          body: string;
          status: 'draft' | 'sending' | 'sent';
          created_at: string;
          updated_at: string;
          queued_at: string | null;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          kind?: 'post' | 'custom';
          post_id?: string | null;
          subject: string;
          preheader?: string;
          body?: string;
          status?: 'draft' | 'sending' | 'sent';
          created_at?: string;
          updated_at?: string;
          queued_at?: string | null;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          kind?: 'post' | 'custom';
          post_id?: string | null;
          subject?: string;
          preheader?: string;
          body?: string;
          status?: 'draft' | 'sending' | 'sent';
          created_at?: string;
          updated_at?: string;
          queued_at?: string | null;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'newsletter_issues_post_id_fkey';
            columns: ['post_id'];
            isOneToOne: true;
            referencedRelation: 'posts';
            referencedColumns: ['id'];
          }
        ];
      };
      newsletter_deliveries: {
        Row: {
          id: number;
          issue_id: string;
          subscriber_id: string;
          status: 'queued' | 'sent' | 'failed';
          attempts: number;
          error: string | null;
          created_at: string;
          sent_at: string | null;
        };
        Insert: {
          id?: never;
          issue_id: string;
          subscriber_id: string;
          status?: 'queued' | 'sent' | 'failed';
          attempts?: number;
          error?: string | null;
          created_at?: string;
          sent_at?: string | null;
        };
        Update: {
          id?: never;
          issue_id?: string;
          subscriber_id?: string;
          status?: 'queued' | 'sent' | 'failed';
          attempts?: number;
          error?: string | null;
          created_at?: string;
          sent_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'newsletter_deliveries_issue_id_fkey';
            columns: ['issue_id'];
            isOneToOne: false;
            referencedRelation: 'newsletter_issues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'newsletter_deliveries_subscriber_id_fkey';
            columns: ['subscriber_id'];
            isOneToOne: false;
            referencedRelation: 'subscribers';
            referencedColumns: ['id'];
          }
        ];
      };
      newsletter_sends: {
        Row: { id: number; kind: string; sent_at: string };
        Insert: { id?: never; kind: string; sent_at?: string };
        Update: { id?: never; kind?: string; sent_at?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      admin_storage_usage: {
        Args: { bucket_ids: string[] };
        Returns: Json;
      };
      newsletter_subscribe: {
        Args: { p_email: string; p_source: string };
        Returns: string | null;
      };
      newsletter_confirm: {
        Args: { p_token: string };
        Returns: string | null;
      };
      newsletter_unsubscribe: {
        Args: { p_token: string };
        Returns: boolean;
      };
      newsletter_queue_issue: {
        Args: { p_issue: string };
        Returns: number;
      };
      post_heart_state: {
        Args: { p_slug: string; p_visitor: string | null };
        Returns: { heart_count: number; is_hearted: boolean }[];
      };
      post_heart_set: {
        Args: { p_slug: string; p_visitor: string; p_hearted: boolean };
        Returns: { heart_count: number; is_hearted: boolean }[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
  PUBLIC_SUPABASE_URL: {
    public: true,
    schema: (value) => {
      if (!value) throw new Error('PUBLIC_SUPABASE_URL is required');
      return value;
    }
  },
  PUBLIC_SUPABASE_ANON_KEY: {
    public: true,
    schema: (value) => {
      if (!value) throw new Error('PUBLIC_SUPABASE_ANON_KEY is required');
      return value;
    }
  },
  // Private: only used on the server to gate /admin
  ADMIN_EMAIL: {
    schema: (value) => {
      if (!value) throw new Error('ADMIN_EMAIL is required');
      return value;
    }
  },
  // Optional: admin observability dashboards (free Vercel / Supabase APIs)
  VERCEL_TOKEN: {
    schema: (value) => value ?? ''
  },
  // Optional — Discogs catalog search for favorite-music admin enrichment
  DISCOGS_USER_TOKEN: {
    schema: (value) => value ?? ''
  },
  DISCOGS_CONSUMER_KEY: {
    schema: (value) => value ?? ''
  },
  DISCOGS_CONSUMER_SECRET: {
    schema: (value) => value ?? ''
  },
  // Optional: newsletter (Mailtrap). Without MAILTRAP_API_TOKEN nothing is sent.
  MAILTRAP_API_TOKEN: {
    schema: (value) => value ?? ''
  },
  // When set, every email goes to this Mailtrap Sandbox inbox instead of real recipients.
  MAILTRAP_SANDBOX_INBOX_ID: {
    schema: (value) => (value ?? '').trim()
  },
  NEWSLETTER_FROM_EMAIL: {
    schema: (value) => (value ?? '').trim()
  },
  // Vercel sends it as a Bearer token to the daily cron that keeps multi-day sends going.
  CRON_SECRET: {
    schema: (value) => value ?? ''
  },
  // Only the cron uses it (it runs with no admin session). Never sent to the browser.
  SUPABASE_SERVICE_ROLE_KEY: {
    schema: (value) => value ?? ''
  },
  VERCEL_PROJECT_ID: {
    schema: (value) => value ?? ''
  },
  VERCEL_TEAM_ID: {
    schema: (value) => value ?? ''
  },
  SUPABASE_USAGE_TOKEN: {
    schema: (value) => value ?? ''
  },
  SUPABASE_PROJECT_REF: {
    schema: (value) => {
      const raw = (value ?? '').trim();
      if (!raw) return '';
      // Accept either the bare ref or a full https://xxxx.supabase.co URL.
      try {
        if (raw.includes('://')) {
          const host = new URL(raw).hostname;
          const match = host.match(/^([a-z0-9-]+)\.supabase\.co$/i);
          if (match) return match[1];
        }
      } catch {
        // fall through
      }
      return raw.replace(/\.supabase\.co$/i, '').replace(/^https?:\/\//i, '');
    }
  }
});

import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  BACKEND_URL: z.string().url().default('http://localhost:5000'),
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required')
    .default('postgresql://friday:friday_dev_password@localhost:5432/github_oauth_dev?schema=public'),
  SESSION_SECRET: z
    .string()
    .min(32, 'SESSION_SECRET must be at least 32 characters long')
    .default('local_dev_session_secret_key_change_in_production_64_chars_minimum'),
  COOKIE_NAME: z.string().min(1).default('gh_oauth_sid'),
  GITHUB_CLIENT_ID: z.string().min(1).default('your_github_oauth_client_id'),
  GITHUB_CLIENT_SECRET: z.string().min(1).default('your_github_oauth_client_secret'),
  GITHUB_CALLBACK_URL: z.string().url().default('http://localhost:5000/auth/github/callback'),
  GITHUB_OAUTH_SCOPE: z.string().min(1).default('read:user user:email'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const formatted = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');
  throw new Error(`Invalid environment configuration: ${formatted}`);
}

export const env = parsed.data;

/**
 * Checks whether GitHub OAuth client credentials are configured with real values
 * rather than placeholder defaults.
 */
export function isGithubOAuthConfigured(): boolean {
  return (
    Boolean(env.GITHUB_CLIENT_ID) &&
    Boolean(env.GITHUB_CLIENT_SECRET) &&
    !env.GITHUB_CLIENT_ID.startsWith('your_') &&
    !env.GITHUB_CLIENT_SECRET.startsWith('your_')
  );
}

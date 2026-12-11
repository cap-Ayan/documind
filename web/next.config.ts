import type { NextConfig } from 'next';
import path from 'node:path';

// One shared .env lives in the project root (see ../.env.example).
try {
  process.loadEnvFile(path.resolve(process.cwd(), '../.env'));
} catch {
  // No root .env: fall back to real environment variables and the defaults in lib/api-client.ts.
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;

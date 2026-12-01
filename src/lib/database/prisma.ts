import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

function tuneConnectionPoolUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.protocol.startsWith('postgres')) return rawUrl;

    const isPgBouncer =
      parsed.port === '6543' ||
      parsed.searchParams.get('pgbouncer') === 'true' ||
      parsed.hostname.includes('pooler.supabase.com');

    // Ensure transaction-mode pooler on port 6543 has pgbouncer=true for Prisma prepared statement safety
    if (parsed.port === '6543' && !parsed.searchParams.has('pgbouncer')) {
      parsed.searchParams.set('pgbouncer', 'true');
    }

    // Prevent P2024 pool starvation when parallel dashboard queries execute on serverless
    const currentLimit = Number(parsed.searchParams.get('connection_limit') || '0');
    if (!currentLimit || (isPgBouncer && currentLimit < 5)) {
      parsed.searchParams.set('connection_limit', isPgBouncer ? '5' : '5');
    }

    const currentPoolTimeout = Number(parsed.searchParams.get('pool_timeout') || '0');
    if (!currentPoolTimeout || currentPoolTimeout < 25) {
      parsed.searchParams.set('pool_timeout', '30');
    }

    if (!parsed.searchParams.has('connect_timeout')) {
      parsed.searchParams.set('connect_timeout', '15');
    }

    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

const getDatabaseUrl = () => {
  // Define the required priority list
  const urls = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.POSTGRES_URL,
    process.env.DATABASE_URL_PRISMA_DATABASE_URL,
    process.env.DATABASE_URL_POSTGRES_URL,
  ];

  // Find the first defined URL
  const selectedUrl = urls.find((url) => url !== undefined && url !== '');

  // If we are in production, we absolutely MUST have a valid remote URL
  if (process.env.NODE_ENV === 'production') {
    // If it's a local build (running locally with npm run build or npx vercel build), allow localhost.
    // In actual Vercel cloud CI, process.env.CI is true, and we enforce remote database URLs.
    const isLocalBuild = !process.env.CI;

    if (!isLocalBuild) {
      if (!selectedUrl) {
        console.error('CRITICAL: No production database URL found. Overriding to prevent fallback to cached .env.');
        return 'postgresql://invalid:invalid@invalid:5432/invalid';
      }
      if (selectedUrl.includes('localhost') || selectedUrl.includes('127.0.0.1')) {
        console.error('CRITICAL: DATABASE_URL is localhost in production. Overriding to prevent localhost connection.');
        return 'postgresql://invalid:invalid@invalid:5432/invalid';
      }
    }
  }

  return selectedUrl ? tuneConnectionPoolUrl(selectedUrl) : selectedUrl;
};

const databaseUrl = getDatabaseUrl();

// ALWAYS pass a URL to Prisma in production so it NEVER falls back to a baked-in .env file
const prismaOptions = {
  datasources: {
    db: {
      url: databaseUrl || 'postgresql://invalid:invalid@invalid:5432/invalid',
    },
  },
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient(prismaOptions);

globalForPrisma.prisma = prisma;

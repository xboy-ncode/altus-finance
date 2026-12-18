import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const connectionString = process.env.DATABASE_URL!

const globalForDb = globalThis as unknown as {
  postgresClient?: ReturnType<typeof postgres>
}

// For Serverless (Vercel + Supabase Supavisor Transaction Pooler), keep max connections low
const client =
  globalForDb.postgresClient ??
  postgres(connectionString, {
    prepare: false,
    max: process.env.NODE_ENV === 'production' ? 1 : 5,
    idle_timeout: 20,
    connect_timeout: 10,
  })

if (process.env.NODE_ENV !== 'production') {
  globalForDb.postgresClient = client
}

export const db = drizzle(client, { schema })

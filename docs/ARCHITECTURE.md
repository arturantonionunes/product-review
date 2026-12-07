# Project Architecture

## Front-End
We will going to use the follow main libraries:
- Typescript: Mostly to development Language Typing
- Next.js: Framework to build and manage interfaces
- React.js: Library to build and componentization of interfaces
- Biome: Validation/Formatatig/Code check (lint)
- TailwindCSS: Styling
- Date-FNS: Date/hour Manipulation
- Shadcn: Base componentization (design system)
- React Hook Form + Zod: Form state and validation (schemas shared with the API)
- React Query: Build and manage API requests and cache, fetching, and state management. Mutation and query management.

## Back-End
We will going to use the follow main libraries:
- Typescript: Mostly to development Language Typing
- Next.js: Framework to build and manage APIs 
- bcryptjs: Salt + Hash password generation
- Mastra.ai: Build and customization of internal agents (`src/mastra/`: the feedback summary agent, on Gemini's free tier)
- TRPC: Endpoint management and validation

## Database
Supabase: PostgreSQL
supabase-js: Server-side database access (service role key)

## Infrastructure
Vercel: Host of server (API) and client (SPA)

## Automation
N8N: Build Automated Workflows
GitHub Actions: daily import of the Amazon deals into `products` (`.github/workflows/sync-amazon-deals.yml` runs `bun run sync:deals`, see `scripts/sync-amazon-deals.ts`)

## Tooling
Bun: Package manager
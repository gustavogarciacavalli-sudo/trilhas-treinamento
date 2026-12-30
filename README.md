# Vendpago Academy

Plataforma SaaS de trilhas de treinamento em vídeo com liberação cumulativa por **Kits**, interface em **Português do Brasil**, modo escuro/claro e segurança garantida via **Row Level Security (RLS)** no Supabase.

## Stack Principal

- **Next.js (App Router)** + **TypeScript** + **Tailwind CSS v4**
- **shadcn/ui** + **Lucide Icons** + **Framer Motion** + **@dnd-kit**
- **Supabase** (`@supabase/ssr`): Auth, Postgres, RLS e RPCs transacionais
- **Tema centralizado**: [`src/config/theme.ts`](src/config/theme.ts) (identidade e paleta em arquivo único)

## Desenvolvimento Local

1. Copie `.env.example` para `.env.local` e preencha `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`.
2. Execute [`supabase/setup_completo.sql`](supabase/setup_completo.sql) no **SQL Editor** do Supabase.
3. Popule os dados iniciais e suba o servidor:

```bash
npm run db:seed
npm run dev
```

*(O guia completo passo a passo de deploy no Supabase e na Vercel será finalizado na Fase 5).*

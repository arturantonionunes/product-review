# Plano de desenvolvimento — Feedback (Avaliações de produtos)

- **Feature:** Feedback (Avaliações de produtos)
- **Spec:** `specs/feedback.md`
- **Status:** aprovado em 05/12/2026, implementado (ver seção 11)
- **Planos relacionados:** `specs/plans/sign-in.md`, `specs/plans/home.md`

## 1. Objetivo

Em `/products/[id]`, qualquer pessoa vê as informações do produto e todas as avaliações dele. Abaixo da lista, quem está logado encontra um formulário para dar uma nota de 1 a 5 e escrever um comentário. Quem não está logado vê um bloco que pede autenticação, com link para `/auth/sign-in`.

## 2. Estado atual relevante

- Esta feature depende das outras duas: da sessão e do `protectedProcedure` (Sign-In) e da tabela `products` e do `products.byId` (Home).
- Ainda não existe a página `/products/[id]`. A Home vai apontar para ela.
- Com `cacheComponents: true`, tanto os `params` dinâmicos quanto a leitura da sessão precisam ficar dentro de `<Suspense>`.

## 3. Decisões e suposições

| # | Tema | Decisão proposta |
|---|------|------------------|
| 1 | Tipos de id | A spec diz "nanoid". No banco, segue o padrão existente: `text`, com o valor gerado por `nanoid` na API. |
| 2 | Integridade | `created_by` referencia `accounts(id)` e `product_id` referencia `products(id) on delete cascade`. A nota tem `check (score between 1 and 5)`. |
| 3 | Comentário | Obrigatório, de 1 a 1000 caracteres após `trim`. A spec diz "nota de 1 a 5 + comentário". |
| 4 | Autoria | `created_by` vem sempre da sessão, nunca do corpo da requisição. |
| 5 | Exibição do autor | Cada avaliação mostra o nome e o sobrenome do autor e o avatar DiceBear (seed = id da conta), como no cabeçalho. O e-mail do autor nunca é exposto. |
| 6 | Ordem e quantidade | Avaliações da mais recente para a mais antiga, todas carregadas de uma vez (a spec diz "listar todos"). Ver decisão pendente B. |
| 7 | Resumo | Média e total de avaliações no topo da seção, calculados a partir de `products_feedbacks`. |
| 8 | Produto inexistente | `notFound()` mostra a página 404 do Next.js. No endpoint, retorna `404`. |
| 9 | Depois de enviar | Toast de sucesso, formulário limpo e lista atualizada sem recarregar a página. |
| 10 | Endpoint | `POST /api/v1/products/[id]/feedbacks`, no mesmo formato dos outros handlers (tRPC por trás). |
| 11 | "Você não deve" | O texto cita sign-up porque foi copiado de outra spec. Interpretação adotada: não implementar nada fora do escopo desta spec. |

## 4. Contratos

### Migration `supabase/migrations/0003_create_products_feedbacks.sql`

Depende da `0002_create_products.sql`.

```sql
create table public.products_feedbacks (
  id text primary key,
  score integer not null check (score between 1 and 5),
  comment text not null,
  created_at timestamptz not null default now(),
  created_by text not null references public.accounts (id),
  product_id text not null references public.products (id) on delete cascade
);
create index products_feedbacks_product_created_idx
  on public.products_feedbacks (product_id, created_at desc);
alter table public.products_feedbacks enable row level security;
grant select, insert, update, delete on table public.products_feedbacks to service_role;
```

### `GET /api/v1/products/[id]/feedbacks`

Público. `200` com a lista e o resumo, ou `404` se o produto não existe.

```json
{
  "items": [
    {
      "id": "…", "score": 4, "comment": "…", "createdAt": "ISO 8601",
      "author": { "id": "…", "firstName": "…", "lastName": "…" }
    }
  ],
  "summary": { "count": 12, "average": 4.2 }
}
```

### `POST /api/v1/products/[id]/feedbacks`

Exige sessão (cookie `session`). Corpo JSON: `{ "score": 1-5, "comment": string }`.

| Status | Quando |
|--------|--------|
| `200` | Avaliação criada. Corpo: `{ "status": "success", "feedback": {...} }` |
| `400` | JSON inválido, nota fora de 1 a 5 ou comentário vazio ou longo demais |
| `401` | Sem sessão válida |
| `404` | Produto inexistente |
| `500` | Erro inesperado |

## 5. Etapas

### Dependência da Fase 0

A Fase 0 está descrita em `specs/plans/sign-in.md`. Desta feature, ela cuida de `protectedProcedure`, `getCurrentAccount`, do registro do router `feedbacks` e dos componentes shadcn `textarea` e `card`.

### Back-end (agente Backend · Feedback)

1. `supabase/migrations/0003_create_products_feedbacks.sql`.
2. `src/lib/validation/feedbacks.ts`: `createFeedbackSchema`, `Feedback`, `FeedbacksResponse` e `CreateFeedbackResponse`.
3. `src/server/trpc/routers/feedbacks.ts`: `listByProduct` (com o nome do autor via join em `accounts` e o resumo) e `create` (`protectedProcedure`; confere se o produto existe e gera o id com `nanoid`).
4. `src/app/api/v1/products/[id]/feedbacks/route.ts`: `GET` e `POST`, com o mapeamento de status acima.

### Front-end (agente Frontend · Feedback)

1. `src/app/(platform)/products/[id]/page.tsx`: carrega o produto no servidor (via `createCaller`). Mostra imagem, nome, descrição e o link externo (abre em nova aba com `rel="noopener noreferrer"`). Usa `notFound()` quando o produto não existe e `generateMetadata` com o nome do produto.
2. `.../_components/feedback-list.tsx`: resumo (média e total), lista de avaliações com estrelas, autor, data relativa e comentário, além do estado vazio ("Seja a primeira pessoa a avaliar").
3. `.../_components/feedback-form.tsx`: React Hook Form + `zodResolver(createFeedbackSchema)`. Seletor de estrelas acessível (radio group com navegação por teclado), textarea com contador de caracteres e `useMutation`. Os erros aparecem em um alert vermelho no formulário. No sucesso, os dados da lista são invalidados.
4. `.../_components/sign-in-required.tsx`: bloco "Entre para avaliar este produto" com botão para `/auth/sign-in`.
5. A sessão é lida dentro de `<Suspense>` para decidir entre o formulário e o bloco de autenticação.
6. Uso da skill `frontend-design`, mantendo os tokens já definidos em `globals.css`.

### Posse de arquivos

| Agente | Pode criar ou editar |
|--------|----------------------|
| Backend · Feedback | `supabase/migrations/0003_create_products_feedbacks.sql`, `src/lib/validation/feedbacks.ts`, `src/server/trpc/routers/feedbacks.ts`, `src/app/api/v1/products/[id]/**` |
| Frontend · Feedback | `src/app/(platform)/products/[id]/**` |
| Orquestrador | Fase 0, `package.json`, `globals.css` |

## 6. Execução com agentes

1. O orquestrador executa a Fase 0. Para que este agente não precise esperar a Home, a Fase 0 já deixa os tipos `Product` e a assinatura de `products.byId`.
2. Os agentes Backend · Feedback e Frontend · Feedback rodam em paralelo entre si e com os agentes de Sign-In e Home.
3. O orquestrador integra o resultado e roda `bun run typecheck`, `bun run lint` e `bun run build`.
4. O agente QA e o agente Review avaliam o resultado integrado e entregam um relatório por feature.
5. Correções, seguidas de nova rodada de verificação.

Como exige o `AGENTS.md`, todos os agentes leem os guias em `node_modules/next/dist/docs/` antes de escrever código.

## 7. Verificação (QA)

- `/products/<id>` abre sem sessão e mostra o produto, as avaliações e o bloco que pede login.
- Com sessão, a página mostra o formulário no lugar do bloco.
- `/products/inexistente` mostra a página 404.
- `POST` sem cookie retorna `401`. Com cookie adulterado, também `401`.
- Nota `0`, `6`, `3.5` ou texto retorna `400`. Comentário vazio ou só com espaços retorna `400`. Comentário com mais de 1000 caracteres retorna `400`.
- `created_by` enviado no corpo é ignorado, e a avaliação fica com a conta da sessão.
- `POST` válido retorna `200`, e a avaliação aparece no topo da lista sem recarregar a página. A média e o total são atualizados.
- `POST` para produto inexistente retorna `404`.
- Um comentário com HTML ou `<script>` aparece como texto, sem ser interpretado.
- O seletor de estrelas funciona pelo teclado e é anunciado por leitores de tela.
- `typecheck`, `lint` e `build` passam.

## 8. Critérios de aceitação (da spec)

- [ ] Página de detalhes em `/products/[id]` com as informações do produto
- [ ] Lista de todas as avaliações do produto
- [ ] Formulário de nova avaliação (nota de 1 a 5 + comentário) para quem está logado
- [ ] Bloco que exige autenticação para quem não está logado
- [ ] Tabela `products_feedbacks` e migration
- [ ] Endpoint para adicionar avaliações

## 9. Fora de escopo

Edição e exclusão de avaliações, respostas a avaliações, moderação, curtidas, ordenação ou filtro de avaliações e notificações.

## 10. Decisões pendentes

- **A. Uma avaliação por pessoa por produto?** A spec não diz. Proposta: permitir várias, como está na spec. Se preferir limitar a uma, adiciono `unique (product_id, created_by)` e o endpoint passa a responder `409` na segunda tentativa.
- **B. Paginação das avaliações.** A spec pede "listar todos". Proposta: carregar todas de uma vez agora, já que o volume inicial é pequeno, e paginar quando houver necessidade.
- **C. Relação com o `score` de `products`.** Depende da decisão pendente A de `specs/plans/home.md`. Se `score` passar a ser a média, esta feature atualiza a coluna a cada nova avaliação. Caso contrário, a média é calculada na leitura.

## 11. Registro de implementação

- Decisões pendentes A a C aprovadas como propostas: várias avaliações por pessoa, sem paginação e média calculada na leitura.
- Ajustes depois do QA e do Review:
  - Novo `products/[id]/error.tsx`: uma falha ao carregar o produto mantém o cabeçalho e oferece "Tentar novamente".
  - O `generateMetadata` e o bloco do formulário não derrubam mais a página quando uma consulta falha.
  - Antes de inserir a nova avaliação no cache, o formulário cancela qualquer refetch em andamento.
  - `comment` ausente retorna uma mensagem em pt-BR.
- Limitação conhecida: com `cacheComponents`, o `notFound()` é chamado dentro de `<Suspense>`, depois que o shell já foi enviado. Por isso `/products/<inexistente>` mostra a página "Produto não encontrado" com status HTTP `200` e `noindex`, como a documentação do Next descreve. A API (`/api/v1/products/<id>/feedbacks`) retorna `404` de verdade.

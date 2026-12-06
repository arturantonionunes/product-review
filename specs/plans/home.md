# Plano de desenvolvimento — Home (Listagem de produtos)

- **Feature:** Home (Listagem de produtos)
- **Spec:** `specs/home.md`
- **Status:** aprovado em 05/12/2026, implementado (ver seção 11)
- **Planos relacionados:** `specs/plans/sign-in.md`, `specs/plans/feedback.md`

## 1. Objetivo

Qualquer pessoa, logada ou não, vê em `/` todos os produtos, com título, imagem e descrição, carregados aos poucos conforme rola a página. Clicar no nome de um produto leva aos detalhes dele. Os produtos são inseridos manualmente por um endpoint.

## 2. Estado atual relevante

- Não existe tabela `products` nem página `/`.
- A única migration é `supabase/migrations/0001_create_accounts.sql`. Ela define o padrão: ids `text` gerados com `nanoid` na API, RLS ligada sem policies e acesso apenas pela `service_role`.
- O repositório não tem configuração do Supabase CLI, então as migrations não são aplicadas automaticamente.
- O React Query já está configurado em `src/components/providers.tsx`.

## 3. Decisões e suposições

| # | Tema | Decisão proposta |
|---|------|------------------|
| 1 | Imagem | A spec pede imagem na listagem e no `POST`, mas não lista a coluna. Proposta: adicionar `image_url text not null`. O endpoint recebe a URL da imagem, sem upload de arquivo. |
| 2 | `score: boolean` | Ver decisão pendente A. Até haver resposta, a coluna é criada como a spec descreve (`boolean not null default false`) e não aparece na interface. |
| 3 | Caminho do `POST` | A spec diz `POST /products`. Proposta: usar `POST /api/v1/products`, com o mesmo prefixo das outras rotas. |
| 4 | Proteção do `POST` | Um endpoint de escrita aberto deixaria qualquer pessoa inserir produtos. Proposta: exigir `Authorization: Bearer <ADMIN_API_KEY>`, com a chave em variável de ambiente. Ver decisão pendente B. |
| 5 | Paginação | Por cursor, ordenada por `created_at desc, id desc`, com 12 itens por página. Cursor em vez de offset para não repetir nem pular itens quando um produto novo entra durante a rolagem. |
| 6 | Links | `external_link` e `image_url` aceitam apenas `http` e `https`, para bloquear URLs `javascript:`. |
| 7 | Imagens na interface | `<img loading="lazy">` com proporção fixa. O `next/image` exigiria uma lista de domínios permitidos, e as imagens podem vir de qualquer origem. |
| 8 | Página de detalhes | O nome do produto aponta para `/products/[id]`. Essa página é entregue pela feature Feedback. |
| 9 | "Você não deve" | O texto cita sign-up porque foi copiado de outra spec. Interpretação adotada: não implementar nada fora do escopo desta spec. |

## 4. Contratos

### Migration `supabase/migrations/0002_create_products.sql`

```sql
create table public.products (
  id text primary key,
  name text not null,
  description text,
  image_url text not null,
  external_link text not null,
  score boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_created_at_id_idx on public.products (created_at desc, id desc);
alter table public.products enable row level security;
grant select, insert, update, delete on table public.products to service_role;
```

### `GET /api/v1/products?cursor=<opaco>&limit=<1..50>`

Público. Sempre `200` quando os parâmetros são válidos.

```json
{
  "items": [
    {
      "id": "…", "name": "…", "description": "… ou null",
      "imageUrl": "…", "externalLink": "…", "createdAt": "ISO 8601"
    }
  ],
  "nextCursor": "… ou null"
}
```

Sem produtos: `{ "items": [], "nextCursor": null }`. Cursor ou `limit` inválido: `400`.

### `POST /api/v1/products`

Cabeçalho `Authorization: Bearer <ADMIN_API_KEY>`. Corpo JSON: `{ "name", "externalLink", "imageUrl", "description"? }`.

| Status | Quando |
|--------|--------|
| `200` | Produto criado. Corpo: `{ "status": "success", "product": {...} }` |
| `400` | JSON inválido ou campos mal formatados |
| `401` | Chave ausente ou incorreta |
| `500` | Erro inesperado |

## 5. Etapas

### Dependência da Fase 0

A Fase 0 está descrita em `specs/plans/sign-in.md`. Desta feature, ela cuida do registro do router `products` em `root.ts`, da variável `ADMIN_API_KEY` e dos componentes shadcn `card` e `skeleton`.

### Back-end (agente Backend · Home)

1. `supabase/migrations/0002_create_products.sql`.
2. `src/lib/validation/products.ts`: `createProductSchema`, `listProductsSchema` e os tipos `Product` e `ProductsPage`.
3. `src/server/trpc/routers/products.ts`: `list` (paginação por cursor), `byId` (usado pela feature Feedback) e `create` (gera o id com `nanoid`).
4. `src/app/api/v1/products/route.ts`: `GET` e `POST`. A chave é comparada em tempo constante.

### Front-end (agente Frontend · Home)

1. `src/app/(platform)/page.tsx`: título da home e a lista.
2. `src/app/(platform)/_components/product-list.tsx`: `useInfiniteQuery` em `/api/v1/products`, com um `IntersectionObserver` observando um elemento sentinela no fim da lista para pedir a próxima página.
3. `src/app/(platform)/_components/product-card.tsx`: imagem, nome como link para `/products/[id]` e descrição limitada a poucas linhas.
4. Estados: skeleton no primeiro carregamento, indicador ao buscar mais, lista vazia, erro com botão "Tentar novamente" e fim da lista.
5. Uso da skill `frontend-design`, mantendo os tokens já definidos em `globals.css`.

### Posse de arquivos

| Agente | Pode criar ou editar |
|--------|----------------------|
| Backend · Home | `supabase/migrations/0002_create_products.sql`, `src/lib/validation/products.ts`, `src/server/trpc/routers/products.ts`, `src/app/api/v1/products/route.ts` |
| Frontend · Home | `src/app/(platform)/page.tsx`, `src/app/(platform)/_components/**` |
| Orquestrador | Fase 0, `package.json`, `globals.css` |

## 6. Execução com agentes

1. O orquestrador executa a Fase 0.
2. Os agentes Backend · Home e Frontend · Home rodam em paralelo entre si e com os agentes de Sign-In e Feedback.
3. O orquestrador integra o resultado e roda `bun run typecheck`, `bun run lint` e `bun run build`.
4. O agente QA e o agente Review avaliam o resultado integrado e entregam um relatório por feature.
5. Correções, seguidas de nova rodada de verificação.

Como exige o `AGENTS.md`, todos os agentes leem os guias em `node_modules/next/dist/docs/` antes de escrever código.

## 7. Verificação (QA)

- `GET /api/v1/products` com a tabela vazia retorna `200` e `items: []`.
- Com mais de 12 produtos, a primeira página traz 12 itens e um `nextCursor`. Seguindo os cursores, todos os produtos aparecem, sem repetição e sem lacunas. A última página traz `nextCursor: null`.
- `limit` fora da faixa ou cursor inválido retorna `400`.
- `POST` sem chave ou com chave errada retorna `401`. Sem `name`, ou com URL que não é `http(s)`, retorna `400`. Um `POST` válido retorna `200` e o produto passa a aparecer no `GET`.
- A home abre sem sessão.
- Rolar até o fim carrega a próxima página, com uma única requisição por página.
- Clicar no nome leva a `/products/<id>`.
- Uma imagem quebrada não quebra o card.
- `typecheck`, `lint` e `build` passam.

## 8. Critérios de aceitação (da spec)

- [ ] Home lista todos os produtos existentes
- [ ] Paginação com rolagem infinita
- [ ] Cada produto mostra título, imagem e descrição
- [ ] `GET /api/v1/products` retorna `200` ou lista vazia
- [ ] Endpoint para inserir produtos manualmente
- [ ] Tabela `products` e migration do Supabase
- [ ] Listagem pública, sem autenticação

## 9. Fora de escopo

Busca, filtros, ordenação escolhida pela pessoa, edição e exclusão de produtos, upload de arquivos de imagem e tela administrativa.

## 10. Decisões pendentes

- **A. Coluna `score`.** A spec define `boolean`, o que não representa uma nota. Opções: manter como está na spec; trocar por `numeric` com a média das avaliações; ou remover a coluna e calcular a média a partir de `products_feedbacks`.
- **B. Proteção do `POST /api/v1/products`.** Proposta: chave de administrador em variável de ambiente. Alternativas: exigir a sessão de qualquer conta logada, ou deixar o endpoint aberto.
- **C. Aplicação das migrations.** O repositório não tem o Supabase CLI configurado. Proposta: os agentes escrevem os arquivos `.sql` e você os executa no SQL Editor do Supabase antes da etapa de QA.
- **D. Dados de teste.** O QA precisa inserir cerca de 30 produtos no projeto Supabase configurado. Proposta: nomes com o prefixo `[QA]`, listados ao final para remoção.

## 11. Registro de implementação

- Decisões pendentes A a D aprovadas como propostas: `score boolean` mantido e não exposto, chave `ADMIN_API_KEY`, migrations aplicadas manualmente e prefixo `[QA]` nos dados de teste.
- O corpo do `POST /api/v1/products` usa camelCase (`externalLink`, `imageUrl`), seguindo o contrato do plano. A spec escreve `external_link`.
- Ajustes depois do QA e do Review:
  - A rolagem infinita espera terminar qualquer refetch em andamento antes de pedir a próxima página.
  - Uma falha no refetch em segundo plano mostra o botão "Tentar novamente".
  - `?cursor=` e `?limit=` vazios são tratados como ausentes.
  - A imagem do card usa `alt=""`, porque o título logo abaixo já nomeia o produto.

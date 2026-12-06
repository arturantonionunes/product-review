# Plano de desenvolvimento — Sign-In (Autenticação)

- **Feature:** Sign-In (Autenticação)
- **Spec:** `specs/sign-in.md`
- **Status:** aprovado em 05/12/2026, implementado (ver seção 11)
- **Planos relacionados:** `specs/plans/home.md`, `specs/plans/feedback.md`

## 1. Objetivo

Pessoas com conta entram na plataforma com e-mail e senha em `/auth/sign-in`. O login cria uma sessão guardada em cookie. O cabeçalho mostra o botão de login ou o avatar com nome e e-mail, conforme o estado, e depois do login a pessoa vai para `/`.

## 2. Estado atual relevante

- O sign-up já existe e define o padrão a seguir: schema Zod compartilhado em `src/lib/validation`, procedure tRPC em `src/server/trpc/routers/auth.ts`, route handler enxuto em `src/app/api/v1/sign-up/route.ts` e formulário com React Hook Form + React Query.
- A tabela `accounts` já tem `email`, `password_hash`, `salt` e `active`.
- Não existe sessão, layout da plataforma, cabeçalho nem home. O `next.config.ts` redireciona `/` para `/auth/sign-up`.
- O projeto usa Next.js 16.5 com `cacheComponents: true`, então toda leitura de cookie precisa ficar dentro de `<Suspense>`.

## 3. Decisões e suposições

| # | Tema | Decisão proposta |
|---|------|------------------|
| 1 | "Sessão do Next.js com cookies" | O Next.js não tem sessão embutida. A proposta é uma sessão stateless em cookie cifrado com `iron-session` (`sealData`/`unsealData`), padrão do guia `authentication-with-cache-components.md` da versão instalada. Isso adiciona uma dependência nova. |
| 2 | Conteúdo da sessão | Só `{ accountId }`. Nome e e-mail são lidos da tabela `accounts` a cada requisição. |
| 3 | Cookie | Nome `session`, `httpOnly`, `secure` em produção, `sameSite: lax`, `path: /`, validade de 7 dias. |
| 4 | Segredo | Nova variável `SESSION_SECRET` (32+ caracteres) em `.env.example` e `.env.local`. |
| 5 | Validação do login | E-mail em formato válido e senha não vazia. As regras de complexidade do sign-up não valem no login. |
| 6 | Erro de credenciais | Sempre `401` com "E-mail ou senha inválidos.", seja e-mail inexistente, senha errada ou conta inativa. Quando o e-mail não existe, o servidor roda mesmo assim um `bcrypt.compare` contra um hash fixo, para que o tempo de resposta não revele se o e-mail está cadastrado. |
| 7 | Avatar | DiceBear por URL (`https://api.dicebear.com/9.x/<estilo>/svg?seed=<accountId>`). A seed é o id da conta, nunca o nome nem o e-mail, para não enviar dados pessoais a um serviço externo. |
| 8 | Home vazia | A spec pede uma home com título e esqueleto. A `specs/home.md` é implementada em paralelo e preenche a mesma página. Por isso esta feature entrega o layout e o cabeçalho, e a página `/` fica com a feature Home. |
| 9 | "Você não deve" | O texto cita sign-up porque foi copiado de outra spec. Interpretação adotada: não implementar nada fora do escopo desta spec. |
| 10 | Sair da conta | Não está na spec. Ver decisão pendente A. |

## 4. Contratos

### `POST /api/v1/sign-in`

Corpo JSON: `{ "email": string, "password": string }`

| Status | Quando | Corpo |
|--------|--------|-------|
| `200` | Credenciais corretas. Grava o cookie `session`. | `{ "status": "success", "message": "Login realizado com sucesso." }` |
| `400` | JSON inválido ou campos mal formatados | `{ "status": "error", "message": "...", "fieldErrors"?: {...} }` |
| `401` | Credenciais incorretas | `{ "status": "error", "message": "E-mail ou senha inválidos." }` |
| `500` | Erro inesperado | `{ "status": "error", "message": "..." }` |

### Módulos compartilhados (também usados por Home e Feedback)

```ts
// src/server/session.ts
getSession(): Promise<{ accountId?: string }>
createSession(accountId: string): Promise<void>
deleteSession(): Promise<void>

// src/server/auth.ts
type CurrentAccount = { id: string; firstName: string; lastName: string; email: string }
getCurrentAccount(): Promise<CurrentAccount | null>

// src/server/trpc/init.ts
createContext(): { getSession }      // contexto do tRPC
protectedProcedure                   // lança UNAUTHORIZED sem sessão; expõe ctx.accountId
```

## 5. Etapas

### Fase 0: fundação (orquestrador, antes dos agentes)

Estes arquivos são usados por mais de uma feature. O orquestrador os cria uma única vez, para que os agentes não entrem em conflito.

1. `bun add iron-session` e instalação dos componentes shadcn `avatar`, `dropdown-menu`, `skeleton`, `card` e `textarea`.
2. `src/server/session.ts` e `src/server/auth.ts`, conforme o contrato acima.
3. `src/server/trpc/init.ts`: contexto com a sessão e `protectedProcedure`. A chamada existente no sign-up é ajustada.
4. `src/server/trpc/root.ts`: registro dos routers `auth`, `products` e `feedbacks`.
5. `next.config.ts`: remoção do redirect de `/` para `/auth/sign-up`.
6. `.env.example` e `.env.local`: `SESSION_SECRET` e `ADMIN_API_KEY` (ver `specs/plans/home.md`).

### Back-end (agente Backend · Sign-In)

1. `src/lib/validation/sign-in.ts`: `signInSchema`, `SignInInput` e `SignInResponse`.
2. `src/server/trpc/routers/auth.ts`: procedure `signIn`. Ela busca a conta pelo e-mail, compara a senha com `bcrypt.compare`, exige `active = true` e chama `createSession`.
3. `src/app/api/v1/sign-in/route.ts`: mesmo formato do handler de sign-up, com os erros mapeados para `400`, `401` e `500`.

### Front-end (agente Frontend · Sign-In)

1. `src/app/(platform)/layout.tsx`: layout base com cabeçalho e área de conteúdo.
2. `src/components/site-header.tsx` e `src/components/user-menu.tsx`: marca à esquerda. À direita, o botão "Entrar" quando não há sessão, ou o avatar com nome, sobrenome e e-mail quando há. O trecho que lê a sessão fica dentro de `<Suspense>`, com skeleton.
3. `src/app/auth/sign-in/page.tsx` e `sign-in-form.tsx`: React Hook Form + `zodResolver(signInSchema)` e `useMutation` para chamar a API. Em caso de erro, alert vermelho no formulário. Em caso de sucesso, `router.push("/")` e `router.refresh()`.
4. Links entre sign-in e sign-up, e atualização de `auth/sign-up/success/page.tsx`, que hoje diz que o login ainda não está disponível.
5. Uso da skill `frontend-design`, mantendo os tokens já definidos em `globals.css`.

### Posse de arquivos

| Agente | Pode criar ou editar |
|--------|----------------------|
| Backend · Sign-In | `src/lib/validation/sign-in.ts`, `src/server/trpc/routers/auth.ts`, `src/app/api/v1/sign-in/**` |
| Frontend · Sign-In | `src/app/(platform)/layout.tsx`, `src/components/site-header.tsx`, `src/components/user-menu.tsx`, `src/app/auth/sign-in/**`, `src/app/auth/sign-up/success/page.tsx`, link em `sign-up-form.tsx` |
| Orquestrador | Toda a Fase 0, `package.json`, `globals.css` |

## 6. Execução com agentes

1. O orquestrador executa a Fase 0.
2. Os agentes Backend · Sign-In e Frontend · Sign-In rodam em paralelo entre si e com os agentes de Home e Feedback. O contrato da seção 4 é o que permite ao front-end avançar sem esperar o back-end.
3. O orquestrador integra o resultado e roda `bun run typecheck`, `bun run lint` e `bun run build`.
4. O agente QA e o agente Review avaliam o resultado integrado e entregam um relatório por feature.
5. As correções são feitas pelo orquestrador ou devolvidas ao agente responsável, seguidas de nova rodada de verificação.

Como exige o `AGENTS.md`, todos os agentes leem os guias em `node_modules/next/dist/docs/` antes de escrever código. O projeto não é um repositório git, então não há como isolar os agentes em worktrees. A tabela de posse de arquivos é o que evita conflitos entre eles.

## 7. Verificação (QA)

- `POST /api/v1/sign-in` com corpo que não é JSON retorna `400`.
- E-mail mal formatado ou senha vazia retorna `400` com `fieldErrors`.
- E-mail inexistente, senha errada e conta inativa retornam `401`, com a mesma mensagem nos três casos.
- Credenciais corretas retornam `200` e `Set-Cookie: session` com `HttpOnly`.
- O formulário não envia a requisição enquanto estiver inválido.
- O alert vermelho aparece quando há erro e não indica qual campo está errado.
- Em caso de sucesso, a pessoa vai para `/` e o cabeçalho mostra o avatar, o nome completo e o e-mail.
- Sem sessão, o cabeçalho mostra o botão de login.
- Um cookie adulterado é tratado como ausência de sessão, sem erro 500.
- `typecheck`, `lint` e `build` passam.

## 8. Critérios de aceitação (da spec)

- [ ] Página em `/auth/sign-in`
- [ ] Formulário com validação no cliente
- [ ] Comunicação com a API e tratamento da resposta
- [ ] Erros informados com alert vermelho no formulário
- [ ] Navegação para `/` em caso de sucesso
- [ ] Cabeçalho com botão de login ou avatar, conforme a sessão
- [ ] Layout base da plataforma

## 9. Fora de escopo

Recuperação de senha, envio de e-mail, login social, limite de tentativas, proteção de rotas via proxy e retorno à página de origem depois do login.

## 10. Decisões pendentes

- **A. Sair da conta.** A spec não pede, mas sem isso não há como encerrar a sessão pela interface. Proposta: incluir `POST /api/v1/sign-out` e um item "Sair" no menu do avatar.
- **B. Dados de teste.** O QA de ponta a ponta precisa criar contas no projeto Supabase configurado em `.env.local`. Proposta: usar e-mails `qa+<id>@example.com` e listar ao final as contas criadas.

## 11. Registro de implementação

- Decisões pendentes A e B aprovadas como propostas. `POST /api/v1/sign-out` e o item "Sair" no menu do avatar foram implementados.
- Ajustes depois do QA e do Review:
  - Todos os `POST` passam por `src/server/http.ts`. Uma requisição com `Origin` de outro site recebe `403`, e um corpo sem `Content-Type: application/json` recebe `400`. Isso protege contra CSRF, inclusive o de login.
  - O `getSession` chama `await connection()` antes de `unsealData`, porque o iron-session lê `Date.now()`, o que o Next proíbe durante o prerender.
  - Um `SESSION_SECRET` ausente agora gera erro, em vez de deixar todo mundo deslogado sem aviso.
  - O `protectedProcedure` confere se a conta existe e está ativa, além do cookie.
  - O cabeçalho volta para o estado deslogado se a consulta da conta falhar.
- Limitação conhecida: a sessão é stateless, então um cookie copiado continua válido até expirar (7 dias), mesmo depois de "Sair".

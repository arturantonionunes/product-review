# Sign-up (Criacão de conta)

## Escopo 
Front-end, Back-end, Database

## Contexto
Implementar o fluxo de criação de conta para novos usuários, incluindo validação de dados e integração com o banco de dados. Os usuaruios devem ser capazes de criar uma conta fornecendo informações básicas, como nome, sobrenome, e-mail, senha e confirmação de senha. O sistema deve garantir que os dados fornecidos sejam válidos e que o e-mail não esteja em uso.

## Requisitos funcionais
1. Adicionar validacao na camada de front-end para os campos de entrada (nome, sobrenome, e-mail, senha e confirmação de senha).
    1.1. O formulario so sera enviado para a API caso todos os campos estejam preenchidos corretamente.
    1.2. Os campos nome e sobrenome devem ser separados e não podem conter caracteres especiais ou números.
    1.3. O campo e-mail deve ser validado para garantir que o formato seja correto e que não esteja em uso.
    1.4. O campo senha deve ter no mínimo 8 caracteres, incluindo pelo menos uma letra maiúscula, uma letra minúscula, um número e um caractere especial.
    1.5. O campo de confirmação de senha deve ser igual ao campo de senha.
2. Implementar uma nova conta no banco de dados ao receber uma solicitação de criação de conta válida na tabela `accounts`, incluindo os campos: `id` (gerado com nanoid na camada de API), `first_name`: text, `last_name`: text, `email`: text, `password_hash`: text hashed, `active`: boolean, `created_at` : timestamp, `updated_at`: timestamp e `salt`:text hashed.
3. A requisicao deve ser um POST para /api/v1/sign-up e receber os dados como JSON no corpo da requisicao. A resposta deve ser um JSON com o status da operacao e uma mensagem de sucesso ou erro.
4. Caso tudo ocorra bem, o sistema deve retornar um status de sucesso e uma mensagem de confirmação. Caso haja algum erro, o sistema deve retornar um status de erro e uma mensagem explicando o problema. utilize os codigos de status HTTP apropriados para cada situação (ex: 200 OK, 400 Bad Request, 409 Conflict, 500 Internal Server Error).

## Requisitos náo funcionais
- Segurança: As senhas devem ser armazenadas de forma segura, utilizando hashing e salting. O sistema deve proteger contra ataques comuns, como SQL injection e XSS. O recebimento de dados sensíveis deve ser feito de forma segura, utilizando HTTPS e criptografia adequada para previnir network sniffing e man-in-the-middle attacks.
- UI/UX: O formulário de criação de conta deve ser intuitivo e fácil de usar, com mensagens de erro claras e instruções para o usuário. O design deve ser responsivo e acessível, garantindo uma boa experiência em diferentes dispositivos e tamanhos de tela. O design deve ser moderno e minimalista, seguindo as melhores práticas de design de interfaces e utilizando componentes reutilizáveis para garantir consistência visual e facilidade de manutenção.
- PErformance: O sistema deve ser capaz de lidar com um grande número de solicitações simultâneas, garantindo tempos de resposta rápidos e evitando gargalos. A implementação deve ser eficiente em termos de recursos, utilizando técnicas de otimização e cache quando apropriado. 

## Você deve
- Implementar a base do projeto com um endpoint inicial para a criação de conta, utilizando Next.js e TRPC para gerenciar as rotas e validações.
- Implementar a base do projeto com uma pagina inicial para a interface de criação de conta, utilizando React.js e TailwindCSS para construir a interface e garantir uma boa experiência do usuário.
- Configurar as bibliotecas necessárias para validação de dados, como Zod e React Hook Form, garantindo que os dados fornecidos pelo usuário sejam validados corretamente antes de serem enviados para a API.

## Você não deve
- Implementar funcionalidades adicionais que não estejam relacionadas à criação de conta, como login, recuperação de senha ou gerenciamento de perfil.
- Nao faremos envio de e-mails de confirmação ou verificação de conta neste fluxo, pois isso será tratado em uma etapa posterior do projeto. Apenas processar a requisicao de criacao de conta e retornar o status apropriado.

## Tecnologias (Stack)
React.js, Next.js, React Hook Form, Shadcn, TailwindCSS, Zod, Supabase, TRPC, Bunjs.

## Critérios de aceitação
- Temos uma pagina de criação de conta funcional, com validação de dados e integração com o banco de dados em /auth/sign-up. 
- A pagina contera um formulario com validação de dados, incluindo campos para nome, sobrenome, e-mail, senha e confirmação de senha.
- O sistema deve retornar mensagens de erro claras e instruções para o usuário em caso de dados inválidos ou e-mail já em uso.
- A plataforma consegue se comunicar com a API para criar uma nova conta no banco de dados, retornando mensagens de sucesso ou erro apropriadas.
- O sistema informa o usuário sobre o status da operação, seja sucesso ou erro, utilizando mensagens claras e códigos de status HTTP apropriados. E informa sucesso ou erro de forma clara e concisa, garantindo que o usuário saiba exatamente o que aconteceu e como proceder.
- Devem ser exibidos toast de sucesso ou erro para informar o usuário sobre o status da operação, garantindo uma boa experiência de uso e evitando confusões ou frustrações.
- Mostrar alert no formulario caso o e-mail ja esteja em uso, informando o usuário sobre a situação e sugerindo alternativas, como tentar outro e-mail ou recuperar a senha caso já tenha uma conta.
- Apos sucesso na criacao de conta, o sistema deve redirecionar o usuario para a pagina de login, garantindo que ele possa acessar sua nova conta e começar a utilizar a plataforma em /auth/sign-up/success.

## Resolução
- Usuarios podem criar uma conta fornecendo informações básicas, como nome, sobrenome, e-mail, senha e confirmação de senha. O sistema valida os dados fornecidos e garante que o e-mail não esteja em uso. Ao receber uma solicitação de criação de conta válida, o sistema cria uma nova conta no banco de dados e retorna um status de sucesso ou erro apropriado. O usuário é informado sobre o status da operação por meio de mensagens claras e toast de sucesso ou erro. Em caso de sucesso, o usuário é redirecionado para a página de login.
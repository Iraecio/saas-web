# Especificação: Checklist de pendências por usuário

**Branch**: `014-checklist-usuario`
**Status**: Rascunho pronto para planejamento
**Entrada**: Pedir confirmação de e-mail dentro do painel e liberar cada recurso somente quando as exigências aplicáveis ao usuário forem cumpridas.

## Ampliação — gestão pela revenda

O titular da revenda pode consultar e alterar as permissões dos clientes e profissionais particulares da própria rede. Não pode editar padrões globais, outras revendas, profissionais globais nem remover uma restrição da plataforma. A seleção de um alvo fora da rede não revela a existência da conta. Ver [contrato efetivo](contracts/acessos.md).

## Cenários e testes de aceitação

### História 1 — Entrar e resolver uma pendência (P1)

Como candidato, profissional ou cliente, quero entrar mesmo com e-mail pendente e entender o que fazer para liberar minhas ações.

**Teste independente**: Entrar com e-mail não confirmado, encontrar o aviso, solicitar outro link, confirmar e voltar ao painel.

1. **Dado** um usuário ativo com senha válida e e-mail pendente, **quando** ele entra, **então** vê o painel em modo limitado, um aviso persistente **Confirme seu e-mail** e a ação **Reenviar link**. Essa pendência, por si só, não impede o login.
2. **Dado** um link reenviado, **quando** o usuário o confirma inclusive em outra aba ou dispositivo, **então** o painel libera as ações elegíveis na próxima atualização do checklist, sem exigir novo login.
3. **Dado** um link expirado ou uma falha de envio, **quando** o usuário tenta concluir a etapa, **então** não é marcado como verificado e recebe uma instrução para tentar novamente. Cliques repetidos durante o envio não iniciam novos envios.

### História 2 — Liberar somente os recursos elegíveis (P1)

Como usuário, quero saber por que uma ação está indisponível e quais pendências preciso resolver, sem perder acesso ao histórico nem aos recursos que já posso usar.

**Teste independente**: Usar contas com e sem confirmação, abrir uma rota restrita diretamente e tentar executar a mesma ação sem passar pela interface.

1. **Dado** um cliente de revenda com e-mail pendente, **quando** tenta criar um pedido, **então** a operação não ocorre, e a interface explica como confirmar o e-mail. Ele ainda pode consultar pedidos existentes se já tiver permissão para lê-los.
2. **Dado** um candidato sem revenda com e-mail confirmado, **quando** sua pendência é resolvida, **então** pode enviar uma solicitação para Locutor, Produtor ou Revendedor, mas não ganha carteira, pedidos nem papel profissional por essa confirmação.
3. **Dado** um locutor autorizado a sacar e com e-mail e telefone requeridos pela regra de saque, **quando** só um contato foi confirmado, **então** o saque permanece bloqueado e o painel mostra o requisito restante. A aprovação em um requisito não substitui o outro.

### História 3 — Acrescentar pendências sem redesenhar o painel (P2)

Como responsável pelo produto, quero associar novos requisitos a papéis e ações específicas, de modo que diferentes pessoas tenham checklists distintos.

**Teste independente**: Adicionar uma regra de telefone para um recurso de profissionais e comparar dois usuários do mesmo papel com evidências diferentes e um cliente sem essa exigência.

1. **Dado** um requisito adicional aplicável somente aos saques de profissionais, **quando** um cliente consulta seu checklist, **então** não recebe essa pendência.
2. **Dado** um profissional cujo número confirmado mudou, **quando** consulta ou usa o recurso que exige telefone, **então** o número antigo não satisfaz a regra e o painel oferece uma ação para verificar o novo.
3. **Dado** um usuário com todas as etapas aplicáveis concluídas, **quando** acessa o painel, **então** não recebe avisos de pendência e mantém somente as permissões já concedidas ao seu papel.

### História 4 — Controlar ações por papel e por conta (P2)

Como Super Admin, quero definir o acesso padrão de um papel e criar exceções por conta, para restringir ou liberar ações elegíveis sem trocar o papel da pessoa.

**Teste independente**: Desabilitar uma ação para um papel; habilitá-la para uma conta elegível e verificar a diferença para outra conta com o mesmo papel.

1. **Dado** um papel elegível com a ação desabilitada por padrão, **quando** o Super Admin habilita a ação para uma conta, **então** só essa conta pode executá-la, desde que cumpra os demais requisitos.
2. **Dado** um padrão que permite a ação, **quando** o Super Admin desabilita para uma conta ou devolve a opção para **Herdar**, **então** o painel e a execução passam a refletir a exceção ou o padrão vigente, respectivamente.
3. **Dado** um administrador que não é Super Admin ou uma sessão de inspeção, **quando** tenta alterar uma política, **então** o sistema não salva nenhuma alteração.

**Exemplo de aceitação — pedidos de IA (capacidade futura):** dado que criar pedidos de IA seja uma ação cadastrada para clientes de revenda, o Super Admin habilita a ação para o papel CLIENT e grava **Desabilitar** para o usuário X. Outro cliente elegível pode criar pedidos de IA; X não pode, mesmo via acesso direto, e continua podendo criar pedidos comuns se esses estiverem permitidos. Se o Super Admin devolver X para **Herdar**, ele volta a seguir o padrão atual. Um candidato sem revenda continua inelegível em todos os casos.

### Casos de borda

- E-mail ou telefone ausente, sem evidência confiável, alterado ou não confirmado por um fluxo verificável.
- E-mail de conta legada marcado como confirmado automaticamente: esse estado não comprova, sozinho, que a pessoa controlava a caixa de entrada.
- Confirmação concluída em outro dispositivo, token expirado, tentativa repetida, mudança de papel ou revenda durante uma sessão e resolução de duas pendências em paralelo.
- Serviço de verificação temporariamente indisponível: mostrar estado de indisponibilidade e permitir nova tentativa; não apresentar falha técnica como se o usuário não tivesse confirmado seus dados.
- Conta inativa, sem permissão ou de outra revenda: o checklist não concede acesso nem revela dados de terceiros.

## Requisitos

### Requisitos funcionais

- **FR-001**: O usuário com conta ativa e credenciais válidas DEVE conseguir autenticar-se mesmo com e-mail pendente e acessar a área de regularização. MFA e demais exigências de autenticação já aplicáveis NÃO DEVEM ser dispensadas.
- **FR-002**: O checklist DEVE apresentar somente requisitos aplicáveis à conta, com estados **pendente**, **concluído** ou **temporariamente indisponível**, ação para resolver e indicação dos recursos afetados.
- **FR-003**: Enquanto o e-mail for pendente, o painel DEVE exibir um alerta persistente e acessível, com ação de reenvio, estado de carregamento e retorno de sucesso ou erro. Uma confirmação não pode ser inferida pelo envio do e-mail.
- **FR-004**: O sistema DEVE avaliar a permissão por ação usando o papel, o contexto de revenda, a autorização já existente e todos os requisitos atribuídos à ação. Uma etapa concluída nunca concede uma permissão que o papel não possui.
- **FR-005**: O bloqueio DEVE valer para menus e botões, links diretos e tentativas de execução fora da interface. Uma operação restrita não pode produzir efeitos enquanto houver pendência ou a verificação estiver indisponível. O usuário autorizado a conhecer a restrição DEVE receber o motivo e a ação de correção, sem expor dados de terceiros.
- **FR-006**: Acesso ao checklist, reenvio, regularização, saída e leitura de histórico já autorizada DEVEM permanecer disponíveis. Recursos sem requisitos aplicáveis não DEVEM ser bloqueados pelo checklist. A automação nunca deve impedir a própria resolução de uma pendência.
- **FR-007**: O estado DEVE ser atualizado na entrada do painel, ao retornar de uma confirmação e mediante nova consulta do usuário. Antes de uma operação restrita, o sistema DEVE confirmar os requisitos atuais, inclusive após mudança de contato ou de papel.
- **FR-008**: A evidência DEVE pertencer à conta e ao contato atual. Alterar o e-mail ou telefone faz o novo contato voltar a pendente até verificação própria. Apenas editar o cadastro ou iniciar o envio NÃO DEVE satisfazer o requisito.
- **FR-009**: Novos tipos de requisito DEVEM poder ser associados a papéis e recursos sem redesenhar a experiência do painel. Uma ação com múltiplos requisitos só é liberada quando todos estiverem concluídos.
- **FR-010**: Para contas existentes, o sistema DEVE preservar o histórico e distinguir confirmação confiável de confirmação automática ou desconhecida. Durante a transição, contas legadas sem comprovação DEVERÃO receber aviso e oportunidade de confirmar antes da ativação dos novos bloqueios para elas; jamais serão marcadas como verificadas só por serem antigas.
- **FR-011**: A futura confirmação de telefone NÃO DEVE tornar o telefone um identificador de login nem ser exigida de todos. A regra de bloqueio só entra em vigor quando houver um fluxo disponível para verificar o número.

- **FR-012**: Apenas o Super Admin em sessão própria DEVE poder configurar padrões das ações mapeadas por papel e exceções por conta (**Herdar**, **Habilitar**, **Desabilitar**). Cada alteração DEVE registrar autor, alvo, motivo e valores anterior e novo.
- **FR-013**: A exceção individual vigente DEVE preceder o padrão por papel, sem ultrapassar o teto do papel, a revenda, a titularidade ou os requisitos do checklist. Alterações DEVEM afetar a próxima avaliação, inclusive em sessões abertas.
- **FR-014**: O Super Admin DEVE poder mudar padrões e exceções em produção pelo painel, sem alteração de código, deploy ou novo login. A próxima ação iniciada após salvar usa a política vigente; a tela aberta atualiza o estado ao recuperar foco e em até 30 segundos enquanto permanecer ativa. Uma ação recusada por política atualizada deve mostrar a nova decisão.
- **FR-015**: O controle DEVE distinguir capacidades independentes. Habilitar ou desabilitar pedidos de IA, se essa capacidade existir, não altera pedidos comuns. Criar uma capacidade nova exige que o recurso esteja integrado; a edição dinâmica vale para capacidades já cadastradas.
- **FR-016**: Alterar um padrão por papel NÃO DEVE limpar exceções individuais. O painel do Super Admin DEVE mostrar o padrão, a exceção, a decisão efetiva da política e sua origem (padrão ou exceção), deixando claro que escopo e checklist ainda são avaliados na ação.

### Matriz inicial proposta

A matriz abaixo define um ponto de partida para o planejamento. Saque exige as verificações da linha correspondente **além** de todas as permissões e validações financeiras existentes.

| Conta | Ação | Requisitos propostos |
| --- | --- | --- |
| Candidato do domínio oficial, sem revenda | Enviar solicitação de papel | E-mail confirmado |
| Candidato do domínio oficial, sem revenda | Consultar as próprias solicitações | Nenhum requisito adicional |
| Cliente de revenda | Criar novo pedido | E-mail confirmado |
| Locutor ou produtor | Aceitar novo trabalho, se tiver autorização | E-mail confirmado |
| Locutor ou produtor | Solicitar saque, quando a verificação de telefone estiver disponível | E-mail e telefone confirmados |
| Todos | Regularizar a conta, sair e consultar histórico já autorizado | Nenhum requisito adicional |

Pedidos, carteira e outros recursos comerciais continuam indisponíveis a candidatos sem revenda, independentemente da confirmação. Entregar um trabalho já aceito ou acompanhar um pedido existente não ganha bloqueio novo nesta matriz, para não interromper compromissos em andamento.

### Entidades principais

- **Requisito**: etapa verificável com nome, motivo e ação de regularização, como controle do endereço de e-mail ou do número de telefone.
- **Estado do requisito por conta**: aplicação à conta, resultado da verificação e evidência relacionada ao contato vigente.
- **Regra de acesso a recurso**: associação entre papéis, contexto aplicável, ação protegida e conjunto de requisitos obrigatórios.

## Critérios de sucesso

- **CS-001**: Em 100% dos testes com conta ativa e e-mail pendente, o usuário chega ao aviso e ao reenvio pelo painel sem precisar confirmar primeiro para entrar.
- **CS-002**: Em 100% dos cenários da matriz, as ações protegidas são recusadas enquanto faltar requisito, tanto na navegação quanto na execução direta, e nenhum pedido, aceite ou saque é criado pela tentativa bloqueada.
- **CS-003**: Em todos os testes de confirmação bem-sucedida, a próxima atualização do checklist remove o aviso e disponibiliza somente as ações cujo conjunto de requisitos ficou completo, sem reiniciar a sessão.
- **CS-004**: Em todos os testes de regressão para candidato, cliente de revenda e profissional, contas regularizadas preservam os limites de papel e revenda, e contas pendentes mantêm acesso às ações de regularização e ao histórico autorizado.

- **CS-005**: Na matriz de edição dinâmica, 100% das ações iniciadas depois de salvar refletem a regra nova sem deploy ou novo login; em teste com sessão aberta e conexão ativa, a interface atualiza em até 30 segundos. Alterar uma ação não modifica a decisão de outra.

## Premissas e limites

- Primeira entrega proposta: checklist, confirmação de e-mail no painel e bloqueios iniciais de e-mail. O verificador precisa suportar telefone como requisito adicional, mas o bloqueio por telefone e a entrega de códigos são uma etapa posterior.
- A confirmação enviada pelo provedor de autenticação será reaproveitada. Para mudar o comportamento atual, login com e-mail pendente e disparo de confirmação precisam coexistir; não basta desativar a confirmação automática nem reutilizar um login que recuse esses usuários.
- MFA, recuperação e bloqueio de contas continuam com suas proteções próprias. Não estão incluídos: novo fator de login, troca de provedor de mensagens, edição administrativa dos tipos de requisito ou criação de ações arbitrárias ou alterações de produção neste documento.
- Os limites de revenda e o fluxo de aprovação de papéis continuam independentes do checklist.

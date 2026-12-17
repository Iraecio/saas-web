# Tarefas — Checklist e permissões por ação

## Preparação e fundação

- [ ] T001 Conferir a paridade dos papéis atuais e fechar as ações do MVP em specs/014-checklist-usuario/mapa-acoes.md, incluindo adição de item a pedido existente.
- [ ] T002 Modelar padrões, exceções, evidências e auditoria em saas-api/prisma/schema.prisma e em migration aditiva sob saas-api/prisma/migrations, com bloqueio de acesso direto.
- [x] T003 Implementar catálogo e avaliador de ações em saas-api/src/modules/access-policy/, sem mesclar defaults ou concessões legadas ambíguas.
- [ ] T004 [P] Criar modelos de decisão e o cliente do checklist em src/app/core/models/access-policy.model.ts e src/app/core/services/access-policy.ts conforme o contrato.

## US1 — Identificar e resolver pendências (P1)

- [ ] T005 [US1] Conciliar login de conta pendente com sessão restrita e MFA em saas-api/src/modules/auth/auth.service.ts e saas-api/src/infrastructure/auth-providers/supabase-auth.provider.ts.
- [ ] T006 [US1] Registrar prova de confirmação por contato atual e expor checklist/reenvio em saas-api/src/modules/access-policy/ e saas-api/src/modules/auth/auth.controller.ts.
- [ ] T007 [US1] Mostrar alerta, reenvio e reconsulta de estado em src/app/layouts/admin-layout/admin-layout.ts e em src/app/features/auth/pages/confirm-email/confirm-email.ts.

## US2 — Bloquear somente ações mapeadas (P1)

- [ ] T008 [US2] Proteger envio em saas-api/src/modules/role-requests/role-requests.service.ts, validando papel CLIENT e vínculo antes da mutação.
- [ ] T009 [US2] Proteger criação, adição de item e aceite em saas-api/src/modules/order/order.service.ts antes de reservar crédito ou avançar estado.
- [ ] T010 [US2] Indicar requisito e resolver pendência a partir de src/app/features/orders/pages/create/create.ts, src/app/features/orders/components/order-actions/ e src/app/features/role-requests/pages/role-request-form/role-request-form.ts; cobrir também a UI de adição de item.

## US3 — Estender requisitos sem mudar o painel (P2)

- [ ] T011 [US3] Exercitar segundo requisito em configuração/teste de saas-api/src/modules/access-policy/; comprovar combinação AND e que ele só aparece para papéis/ações aplicáveis. Não ativar telefone em produção neste incremento.

## US4 — Administrar padrões e exceções (P2)

- [ ] T012 [US4] Adicionar endpoints administrativos, atualização versionada e auditoria em saas-api/src/modules/access-policy/ com sessão própria de SUPER_ADMIN; salvar e aplicar regras sem redeploy, sem apagar exceções existentes.
- [ ] T013 [US4] Reaproveitar src/app/features/users/pages/permissions/permissions.ts para editar exceções e organizar padrões por papel em src/app/features/users/users.routes.ts e páginas associadas. Exibir padrão, exceção e decisão efetiva; reconsultar em foco e em até 30 segundos. Manter as concessões legadas separadas.

## Validação e rollout

- [ ] T014 Executar a matriz em specs/014-checklist-usuario/quickstart.md e validar 403 sem efeitos colaterais nas rotas diretas, incluindo tenant alheio, mudança com sessão aberta, ação independente e falha de evidência.
- [ ] T015 Validar e documentar observação, ativação por coorte, janela legada e rollback em specs/014-checklist-usuario/quickstart.md antes de publicar.

**Dependências:** T001 → T002 → T003; T004 pode avançar após fixar o contrato. US1 fornece evidência e painel; US2 aplica os bloqueios do MVP. US3 e US4 se apoiam no avaliador, sem depender uma da outra. Para concluir o primeiro release de controle, validar US1, US2 e US4 no roteiro; habilitar telefone em fase própria.

## Ampliação — permissões dinâmicas

- [x] T016 Catalogar os handlers HTTP e separar ações protegidas das configuráveis.
- [x] T017 Persistir regras por papel e por conta/escopo, com auditoria transacional e RLS.
- [x] T018 Aplicar decisões em guard global e validar delegação pelo titular da rede.
- [x] T019 Criar gestão central em Configurações → Permissões e reconsulta da política em sessão aberta.
- [x] T020 Validar precedência, retirada de vínculo, acesso alheio e bloqueio HTTP com PostgreSQL local.

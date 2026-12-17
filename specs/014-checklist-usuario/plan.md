# Plano: Permissões por ação e checklist

**Branch**: 014-checklist-usuario | **Spec**: [Checklist por usuário](spec.md)

## Resumo e corte de entrega

A API decide por ação e o frontend consome a decisão. MVP: regularização de e-mail dentro do painel, submissão de solicitação, criação/adição de pedidos e aceite de trabalhos; padrão por papel e exceção individual no cadastro de usuários. Os controles são operacionais em tempo de execução: leitura da política vigente na próxima execução e atualização do painel sem relogar. Pedidos de IA são um exemplo de capacidade futura, não uma funcionalidade entregue no MVP. O controle por ação foi ampliado para todos os handlers HTTP registrados, independentemente da futura ativação do checklist. O Super Admin configura papéis e contas; a revenda configura apenas as contas elegíveis de sua rede. Consulte o [contrato](contracts/acessos.md). Telefone e consolidação da renegociação são incrementos posteriores.

## Contexto técnico e limites

Angular no saas-web; NestJS, Prisma e PostgreSQL no saas-api; Supabase Auth/Resend para envio. Na API, adicionar um módulo em saas-api/src/modules/access-policy/ e ligar aos serviços de pedidos e solicitações. No web, serviço de checklist em src/app/core/services/, aviso no layout administrativo, bloqueios nos componentes de ação e controles na gestão de usuários.

A constituição contém placeholders. Gates aplicáveis do plano anterior: manter isolamento por revenda e autorização por proprietário, negar efeitos indevidos no backend, proteger novas tabelas de acesso direto e validar regressões antes de publicar. A política nova nunca amplia o teto de papel, revenda ou propriedade.

## Implantação em etapas

1. Testar o fluxo de login limitado com o provedor real em ambiente de teste; reconciliar o trabalho de autenticação que ainda não foi publicado.
2. Levantar paridade dos acessos atuais e entregar checklist em observação, sem novos bloqueios para dados legados. Registrar evidência real, não usar confirmação automática como prova.
3. Aplicar enforcement às ações mapeadas para novas contas; ativar para legadas sem evidência somente após aviso e uma janela de regularização definida no rollout.
4. Entregar controle de padrão por papel e exceção por usuário com auditoria. Rollback do checklist preserva autorizações anteriores e não desliga papel, escopo ou titularidade.

## Artefatos e revisão

[Pesquisa](research.md) · [Modelo de dados](data-model.md) · [Contrato](contracts/acessos.md) · [Validação](quickstart.md) · [Tarefas](tasks.md). Gate pós-design: teto restritivo, decisão na API, trilha administrativa e modo de observação. Nenhuma ação de produção nesta fase.

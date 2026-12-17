# Mapa de ações e permissões

Chaves propostas, não instaladas. As rotas abaixo omitem o prefixo /v1. O acesso por papel, revenda, proprietário, atribuição e estado já previsto nos serviços continua valendo. Consulta e mutação são capacidades distintas.

| Área | Ações propostas | Rotas/backends atuais | Prioridade e limite |
| --- | --- | --- | --- |
| Solicitações | solicitacoes.enviar; consultar_proprias; decidir | POST /role-requests; GET /role-requests/my; PATCH /role-requests/:id/{approve,reject} | MVP: envio só para CLIENT sem revenda, e-mail confirmado conforme rollout. Histórico próprio separado; decisão segue ADMIN/SUPER_ADMIN. |
| Pedidos | pedidos.consultar; criar; adicionar_item; atribuir | GET/POST /orders; POST /orders/:id/line-items; POST /orders/:id/line-items/:itemId/assign | MVP: e-mail em criação **e** adição de item, antes da reserva de créditos; preserva vínculo com revenda e titularidade. Atribuição não muda. |
| Pedidos de IA (futuro) | pedidos.ia.criar | Sem rota de criação identificada no código atual | Quando integrado, recebe política independente de pedidos.criar, com teto de elegibilidade, padrão por papel e exceção individual. |
| Trabalhos | pedidos.aceitar_trabalho; recusar; entregar; revisar; resolver_disputa | POST /orders/:id/line-items/:itemId/{accept,refuse,deliver,approve,request-revision,dispute,resolve} | MVP: e-mail no aceite, mantendo atribuição e estado. Não bloquear entregas em andamento. |
| Segurança da conta | conta.consultar; editar; regularizar | /users/me; /auth/* | Só a própria conta. Regularizar, recuperar acesso e sair ficam fora dos bloqueios de checklist. |
| Catálogo e ofertas | servicos.consultar; gerenciar; ofertas.gerenciar | /services; /professionals/:id/services | Preservar catálogo global/particular, titularidade e papéis. Posterior. |
| Renegociação | repasses.propor; responder; gerenciar | /professionals/:id/services/:serviceId/negotiations | Já tem política global e exceção individual. Não duplicar ou substituir até validar equivalência. Posterior. |
| Rede e domínios | profissionais.gerenciar; rede.cadastrar; rede.gerenciar_visibilidade; revendas.gerenciar_dominios | /professionals; /professionals/catalog-visibility; /resellers/:id/custom-domains | Gerir rede não equivale a administrar plataforma; preservar isolamento. Posterior. |
| Carteira e saques | carteira.consultar; gerenciar_creditos; saques.solicitar; processar | /wallet; /wallet/admin/*; /withdrawals | Manter regras de saldo, escopo e titularidade. Telefone para saque apenas após existir verificação. |
| Créditos e pagamentos | creditos.comprar; vender; pagamentos.consultar; decidir; configurar | /client/credits/purchase; /reseller/credits/{purchase,sell}; /payment-transactions; /admin/payment-configurations; /reseller/payment-configurations | Separar pagador, gestor e webhook. Posterior. |
| Arquivos e pronúncias | arquivos.enviar; consultar; pronuncias.gerenciar | /storage/{upload,signed-url,file}; /pronunciations; instruções em pedidos | Restrições por dono/pedido; não bloquear uploads necessários a entregas em andamento. Posterior. |
| Gestão e relatórios | usuarios.gerenciar; relatorios.consultar; acessos.configurar | /users; /admin/dashboard; /users/:id/permissions; /role-default-permissions | MVP: novo controle exclusivo do SUPER_ADMIN, sem autodelegação, e separado das concessões legadas. |

## Lacunas encontradas

- O PermissionsGuard é global, mas pula ações sem metadados: os controladores de negócio atuais não usam o decorator de permissões.
- A permissão padrão legada é copiada para o usuário. Remover o padrão não remove a cópia. A consulta legada de expiração também desconsidera concessões permanentes com expiração nula. Não interpretar essas linhas como exceções explícitas na política nova.
- Pedidos já exigem cliente vinculado; aceite já valida profissional atribuído. Solicitação já impede revenda e duplicata pendente, mas a API deve confirmar papel CLIENT. Não confiar apenas no guard da interface.
- O fluxo de confirmação em edição devolve cadastro sem sessão e recusa e-mail pendente no login. É preciso conciliá-lo com sessão restrita antes de publicar o checklist.

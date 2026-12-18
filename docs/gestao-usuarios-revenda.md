# Usuários da revenda: diagnóstico e decisões

Análise de 18/12/2026, sobre as cópias locais do painel e da API. Não é uma descrição da versão publicada.

## O que muda no menu

**Equipe** era um recorte por papel: na revenda, mostrava os gerentes, não os profissionais contratáveis. O titular também os via em Minha rede. A remoção das abas não exclui contas nem revoga papéis. Se houver necessidade de administrar funcionários, a sugestão é criar uma área separada em Configurações, sem misturar clientes com operadores.

| Área | Superadmin | Titular da revenda | Gerente |
|---|---|---|---|
| Diretório | Todos, clientes, profissionais, revendas, equipe e carteiras | Clientes próprios e locutores/produtores particulares vinculados à mesma revenda | Mesma leitura de rede |
| Catálogo da revenda | Administração da plataforma em suas próprias telas | Globais e particulares próprios, com publicação local | Mesmo catálogo e publicação |
| Cadastro | Administração de contas e escopo | Cadastro de profissional particular, edição de nome, suporte com motivo | Cadastro de profissional particular; sem os novos controles de suporte |
| Permissões por ação | Padrões por papel e exceções individuais | Restrições operacionais por conta da rede | Não gerencia |
| Renegociação | Padrão geral e exceção de locutor/produtor | Sem configuração do padrão ou da exceção | Sem configuração |
| Carteira, inspeção e auditoria geral no diretório | Sim | Não | Não |

O administrador comum usa a listagem administrativa legada, não a central do superadmin. A tela legada de permissões nominais não substitui a política por ação. O cadastro e a permissão usam o ID da conta, não o ID do perfil profissional.

### Limites aplicados

- **Minha rede:** o servidor deriva a revenda da sessão. Para profissionais, exige o vínculo da conta e do perfil particular. Um link antigo de Equipe não dá acesso ao gerente.
- **Catálogo:** busca por nome, tipo, origem, visibilidade, ordem e páginas de 20. Sem registro de ocultação significa visível. A contagem de resultados abrange a consulta; o resumo secundário é da página. Ações em massa cobrem todas as páginas do tipo e origem; ficam indisponíveis durante busca ou filtro de visibilidade. Publicar não muda vínculo, escopo profissional, situação de acesso ou preço.
- **Permissões:** antes, o catálogo automático de rotas incluía ações herdadas de cliente por profissionais. Agora a API limita leitura, gravação e aplicação das regras da revenda. Cliente: criar/cancelar pedido, adicionar item, atualizar briefing, aprovar, pedir revisão e gerenciar pronúncias do pedido. Profissional: aceitar, recusar, entregar e solicitar revisão do briefing. A revenda não pode superar uma negativa da plataforma. Regras antigas fora da lista deixam de produzir efeito; revisar essas exceções antes da publicação.
- **Renegociação:** o padrão geral fica também em Configurações → Permissões. A exceção aparece ao selecionar um profissional ali ou em Usuários → Permissões. Herdar remove a exceção; habilitar ou desabilitar substitui o padrão. Uma ação bloqueada pela política geral de rotas continua bloqueada. O controle não apaga propostas.
- **Suporte:** apenas o titular, com motivo. O reset usa o e-mail cadastrado, confere a identidade no Supabase, usa o destino configurado pelo servidor e limita a repetição por conta. Aceitação pelo provedor não comprova entrega. O bloqueio local é independente do estado da plataforma, revoga a renovação de sessão e impede novas autenticações e requisições autenticadas enquanto vigente. Não cancela trabalhos nem libera valores congelados. Recomenda-se exibir pedidos em curso e oferecer reatribuição assistida antes de bloquear.
- **Auditoria:** cadastro particular, publicação/ocultação por profissional, alteração de nome, bloqueio/desbloqueio e solicitação/resultado do reset geram eventos em `network_audit`. Permissões usam `action_permission_audit`. Não há uma nova tela de consulta desses eventos. Proposta: histórico por conta, filtrado por revenda para o titular, com operador, data, ação, motivo e resultado; não armazenar senha, link ou token. A trilha de suporte não é um registro de todas as tentativas negadas.

## Alteração de e-mail — implementada localmente

Alterar só o cadastro local deixaria o login no Supabase divergente, e uma troca imediata seguida de reset permitiria que um operador assumisse a conta. Por isso, o titular da revenda apenas **solicita** a troca, e ela só se conclui com a **confirmação nos dois endereços**. Sem acesso ao endereço antigo, o pedido vai para o superadmin, que verifica a identidade; a confirmação no endereço novo continua obrigatória.

- O endereço atual vale até a conclusão. Os links expiram em uma hora, são de uso único e só o hash deles é armazenado.
- Há no máximo um pedido em andamento por conta e por endereço de destino. Mudança de vínculo, papel, e-mail ou bloqueio cancela o pedido, inclusive se for temporária.
- A conclusão confere o ID do provedor, sincroniza login e cadastro com retentativa segura, revoga as sessões e avisa o titular da conta.
- A trilha fica em `network_audit`, sem códigos. O suporte não recebe link de acesso.

## Cadastro de profissional e catálogo — corrigidos localmente

- O cadastro informa quando o envio da confirmação falha, em vez de mostrar sucesso. A tela da conta permite reenviar.
- A listagem de serviços passou a considerar a sessão da revenda, então os serviços particulares dela aparecem.
- Profissional particular e serviço particular da mesma revenda são vinculados em qualquer ordem de criação. As ofertas começam inativas, e preços já negociados não mudam.
- "Delivered" no Resend comprova que o servidor do destinatário aceitou a mensagem, não que ela chegou à caixa de entrada.

## Créditos do cliente — implementado localmente

Em **Usuários → Minha rede → cliente ativo → Créditos**, apenas o titular da revenda tem acesso às duas operações. A API valida o titular, a rede ativa, o papel CLIENT, o vínculo e os bloqueios do destinatário. O operador informa a quantidade, o motivo e confirma a ação. O histórico mostra as cinco últimas adições manuais da rede ao cliente.

| Operação | Efeito no estoque da revenda | Uso pelo cliente |
|---|---|---|
| Transferir globais | Debita somente estoque já disponível, descontadas reservas. Sem compra automática e sem lançamento de venda. | Exclusivamente profissionais globais |
| Emitir particulares | Não compra, não debita e não cria estoque global. Até 1.000 unidades por operação. | Exclusivamente particulares da revenda emissora |

A carteira é única, mas os saldos são independentes. **Não existe complementação entre modalidades.** Com 1.000 globais e 8 particulares, o cliente não consegue contratar um particular de 9 créditos. Com estoque global zero, o titular ainda pode emitir particulares. A quantidade zero não gera movimentação.

A reserva seleciona apenas unidades disponíveis e não vencidas da modalidade correta. Para particulares, exige a mesma rede do pedido e do cliente. Se ainda não houver profissional definido, o escopo do serviço determina a reserva; a atribuição exige profissional compatível. O consumo confere novamente a modalidade. Recusa e cancelamento liberam as mesmas unidades. A conclusão de pedidos particulares não cria lotes revendáveis. Créditos particulares não podem ser transferidos entre carteiras, sacados ou reembolsados em dinheiro.

A transferência usa os lotes em ordem de entrada. O débito, o crédito na carteira, os eventos por unidade, o registro manual e as auditorias são transacionais. Uma repetição com a mesma chave e os mesmos dados não duplica o lançamento. O extrato do estoque mostra transferência como saída, separada da receita de vendas.

## Publicação e validação

Aplicar as migrações da API `20261218000200_network_support`, `20261218000300_manual_client_credits` e `20261218000400_verified_email_and_catalog` antes da API e do painel. Os créditos anteriores permanecem globais: o campo de origem da revenda não é prova de uso restrito. Antes de ativar, verificar reservas legadas de pedidos particulares com créditos globais. Não converter valores automaticamente. Cancelar/liberar ou regularizar os pedidos afetados antes da liquidação; a nova regra recusa consumo incompatível.

Não reverter para uma API que ignore a restrição de uso com créditos particulares em circulação. Preservar a trilha e verificar bloqueios vigentes em qualquer rollback. Validar em homologação o domínio de retorno do Supabase e a entrega de recuperação de senha com conta de teste.

A troca de e-mail exige `RESEND_API_KEY` na API, ou o SMTP do Resend já configurado em `GOTRUE_SMTP_HOST` e `GOTRUE_SMTP_PASS`. Sem essa configuração, o envio é recusado.

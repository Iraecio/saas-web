# Permissões por ação — contrato implementado

Em Configurações → Permissões, o Super Admin configura os sete papéis ou uma conta. O titular ativo da revenda só edita exceções da própria rede: clientes vinculados, locutores e produtores com perfil PARTICULAR da mesma revenda. Gerentes não recebem esse controle. Não há parâmetro de revenda fornecido pelo navegador.

- GET /v1/access-policy/me: ações, rotas e decisões do ator efetivo.
- GET /v1/access-policy/users?q=...&page=1: busca paginada no escopo do gestor.
- GET /v1/access-policy/roles/:role ou /v1/access-policy/users/:id: regras e resultado por ação.
- PUT nos mesmos caminhos com sufixo /:key e corpo `{"decision":"allow"}`, `deny` ou `inherit`. Herdar remove a regra do escopo editado. Gravação e auditoria usam a mesma transação; conflitos de serialização retornam 409.

O catálogo app_actions sincroniza os handlers Nest na inicialização, usando Controller.método como chave. Renomeações exigem migração explícita das chaves para preservar regras. Uma ação representa um handler, não variantes internas de payload. Ações públicas, autenticação, leitura e edição do próprio perfil básico e gestão da política ficam protegidas. O controle não substitui as regras de negócio, nem modifica as concessões legadas.

Na ausência de regra, mantém-se o acesso anterior. A exceção individual de plataforma substitui o padrão do papel; um bloqueio da revenda restringe esse resultado enquanto a conta for da rede. Uma permissão da revenda não reverte uma negativa da plataforma. O servidor avalia novamente a cada requisição. A gestão e os controles integrados de pedidos e solicitações atualizam no foco e a cada 30 s.

## Checklist de contato

GET /v1/access-policy/me retorna pending (lista de pendências) e actions (chave e autorização). O requisito email usa a identidade vinculada no Supabase e o endereço atual. Falha na consulta não libera a ação. POST /v1/auth/resend-my-confirmation reenvia para a própria conta. Telefone ainda não está ativo.

## Cadastro

GET e PUT /v1/registration-policy são exclusivos do Super Admin. O corpo contém resellerId ou null para desativar. GET /v1/registration-policy/options retorna apenas clientChoice. POST /v1/auth/register aceita intent CLIENT ou APPLICANT. O domínio de revenda tem prioridade sobre a opção. Nenhum identificador de revenda é aceito no cadastro.

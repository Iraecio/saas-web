# E-mails e segurança de conta · 123VOZ

## Fluxo de identidade

1. O backend cria a identidade não confirmada e o perfil da aplicação; o vínculo com a revenda, quando houver, continua definido no servidor.
2. O Supabase Auth envia a confirmação depois que o perfil está criado. O cadastro individual entrega uma sessão com checklist. Enquanto o e-mail estiver pendente, a API impede solicitar papel, criar pedidos, incluir itens, aceitar trabalhos, comprar créditos e enviar arquivos. Cadastro de revenda e bootstrap exigem confirmação antes da primeira sessão. Se o envio falhar, a conta pode pedir outro link sem precisar se cadastrar de novo.
3. Após abrir o link, a pessoa retorna a `/auth/confirm-email` e entra com e-mail e senha. O painel não usa nem guarda os tokens do link.
4. Em **Configurações → Segurança**, uma conta com acesso às configurações pode ativar TOTP. Depois de confirmar o código, as sessões renováveis são invalidadas e o usuário entra novamente. O login pede o código do aplicativo autenticador quando há um fator verificado. O código TOTP não é enviado por e-mail.
5. A recuperação de senha continua em `/auth/forgot-password` e `/auth/reset-password`.

As contas existentes mantêm o estado de confirmação e o vínculo que já tinham. A política de cadastro requer as migrações de permissões e de revenda padrão. Em Configurações → Revenda padrão, o Super Admin habilita a escolha de Cliente. Sem uma revenda padrão ativa, o cadastro direto permanece como candidato.

## Configuração de envio

### Local

O Compose do backend usa o Mailpit como servidor SMTP do Supabase Auth local. A caixa de testes fica em [localhost:8025](http://localhost:8025) e não entrega mensagens para fora da máquina. Use `FRONTEND_URL=http://localhost:4200` com as chaves do Supabase **local**, não as de produção.

### Produção

Configure em **Authentication**, no projeto Supabase da 123VOZ:

- Ative a confirmação de e-mail e habilite o envio por [SMTP customizado](https://supabase.com/docs/guides/auth/auth-smtp) com remetente de um domínio verificado.
- Defina **Site URL** como `https://www.123voz.com.br` e permita os redirecionamentos exatos para `/auth/confirm-email` e `/auth/reset-password`. Se revendas recuperarem senhas no domínio próprio, mantenha as origens autorizadas por revenda.
- Na API, faça `FRONTEND_URL` apontar para a mesma URL oficial. Não versione credenciais SMTP.
- Valide com uma caixa de teste real: cadastro sem sessão, link recebido, confirmação, login, reenvio, recuperação e MFA em uma conta de teste. Preserve a capacidade de login dos admins existentes.

## E-mails a personalizar

| Prioridade | Mensagem | Disparo |
| --- | --- | --- |
| Agora | Confirmação de cadastro e reenvio | Supabase Auth; compartilham o mesmo modelo |
| Agora | Redefinição de senha | Supabase Auth |
| Segurança | Convite de usuário; alteração de e-mail | Supabase Auth, quando esses fluxos forem usados |
| Segurança | Senha ou e-mail alterado; autenticador adicionado/removido | Notificações de segurança do Supabase Auth |
| Sob demanda | Magic link, reautenticação e alertas de telefone/identidade | Personalizar apenas se o produto habilitar esses métodos |
| Produto | Solicitação de papel recebida, aprovada ou recusada; convite de revenda | Backend após registrar a ação |
| Produto | Pedido recebido, aceito, entregue, revisado ou cancelado | Backend após a mudança de status |
| Produto | Compra de créditos/pagamento confirmado ou recusado; saque e renegociação | Backend após a transição correspondente |

Nos [modelos de autenticação](https://supabase.com/docs/guides/auth/auth-email-templates), preserve o link `{{ .ConfirmationURL }}` nos fluxos atuais de confirmação e recuperação. Os avisos de produto são um inventário para personalização; não são disparados automaticamente por esta implementação.

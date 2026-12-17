# E-mails de autenticação · 123VOZ

Os 13 HTMLs são destinados ao [Supabase Auth](https://supabase.com/docs/guides/auth/auth-email-templates). O arquivo [manifest.json](manifest.json) associa cada evento ao assunto e ao HTML. O Resend entrega essas mensagens por SMTP; não é necessário duplicar os modelos no Resend.

No projeto 123VOZ, abra **Authentication → Email Templates**. Para cada evento, use o campo `subject` e o arquivo `file` do manifesto. Mantenha as notificações de segurança habilitadas ou desabilitadas conforme a configuração do projeto; editar o HTML não muda essa opção.

- Confirmação, convite, link de acesso, troca de endereço e recuperação preservam `{{ .ConfirmationURL }}`. Os links seguem os redirecionamentos autorizados no Supabase.
- Reautenticação usa `{{ .Token }}`. Ele não é o código TOTP do aplicativo autenticador.
- Alertas de segurança apontam para o domínio oficial, sem tokens em links.
- Não ative rastreamento que reescreva links de autenticação. Para verificar entrega, confirme o cadastro e recupere a senha usando uma caixa de teste controlada.

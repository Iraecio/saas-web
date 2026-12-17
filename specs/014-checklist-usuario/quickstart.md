# Validação planejada

1. Testar candidato direto, clientes de duas revendas, locutor atribuído, produtor, ADMIN e SUPER_ADMIN.
2. Entrar com e-mail pendente, reenviar, confirmar em outra aba e atualizar. Repetir com link expirado, contato alterado e verificação indisponível.
3. Criar pedido e adicionar item com pendência: nenhuma reserva de crédito. Aceitar trabalho com pendência: nenhum avanço de estado. Entregas em andamento, regularização e histórico continuam disponíveis quando autorizados.
4. Validar combinação de padrão e exceções, escopo externo, mudança com sessão aberta, prazo de validade e versão concorrente. Confirmar negação a ADMIN e sessão de inspeção nos controles novos.
5. Validar transição legada no modo aviso, testar SMTP em caixa controlada e somente depois habilitar enforcement para a coorte prevista. Rodar build/teste do web e testes de integração dirigidos da API.

7. Em sessão aberta, usar duas capacidades independentes do MVP para simular o cenário de IA: habilitar uma por papel, negar apenas ao usuário X, confirmar outra conta e manter a segunda capacidade intacta. Validar atualização em até 30 segundos, tentativa direta após salvar e retorno de X ao padrão com INHERIT.

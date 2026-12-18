# Financeiro administrativo

Objetivo: reunir a visão de caixa das compras das revendas e dos saques de profissionais sem misturar operações, alterar Carteiras ou os menus de outros perfis.

- Rotas filhas de /admin/finance com redirecionamentos dos links antigos. ADMIN e SUPER_ADMIN consultam e operam saques; apenas SUPER_ADMIN revisa recebimentos da plataforma.
- Apurar compras confirmadas pela confirmação e saques concluídos pela conclusão, em centavos. O saldo do período não indica lucro. Pendências atuais independem do período. Filtrar listas pela criação/solicitação, paginar e exportar todos os resultados filtrados.
- Manter a referência obrigatória de pagamento do saque e aceitar comprovante opcional no bucket privado, vinculado na mesma transação do débito. Aplicar a coluna opcional antes de publicar a API.
- Validar filtros, transições e restrições de perfil, links antigos, navegação mobile, builds e testes em ambos os projetos. Não efetuar pagamentos reais.

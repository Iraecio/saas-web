# Decisões e alternativas

- **Capacidades de negócio em vez de menu ou verbo HTTP.** Identificadores estáveis separam ler, criar, aceitar e entregar; rotas equivalentes podem compartilhar requisitos, sem abrir atalhos.
- **Política efetiva ao vivo em vez de copiar permissões.** O legado materializa padrões no usuário, o que deixa cópias após remoção e torna a origem ambígua. Manter esse legado isolado; a política nova consulta o padrão vigente e a exceção explícita. A estratégia atual reidrata papel e revenda; não confiar em claims antigas para a decisão nova.
- **Exceção limitada pelo teto.** ALLOW pode habilitar uma ação elegível desabilitada por padrão, mas não concede outro papel nem remove escopo, estado do recurso, MFA ou checklist. DENY pode restringir. INHERIT conserva a regra atual do papel.
- **Evidência explícita por contato.** Confirmação automática legada não prova controle da caixa. Validar o endereço atual no servidor, sem aceitar declaração do navegador. Conservar MFA e recuperação já aplicáveis, incluindo a possibilidade de login em sessão restrita sem confirmação.
- **Preservar renegociação.** O controle global e individual já existe; unificá-lo sem migração de equivalência poderia mudar decisões de repasse. Adiar a consolidação.
- **Falha temporária não é pendência.** Não concluir a etapa ou liberar ação protegida por falta de resposta; preservar regularização e leitura autorizada.

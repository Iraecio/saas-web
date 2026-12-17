# Modelo de dados

| Entidade | Campos e invariantes |
| --- | --- |
| Capacidade | Chave estável, descrição, teto de papéis, padrão de código, requisitos. Catálogo fechado; escolha administrativa não cria capacidades arbitrárias. |
| Padrão por papel | Papel e chave únicos; permitido, versão, autor e data. Avaliado ao vivo, sem copiar para contas. |
| Exceção individual | Conta e chave únicas; efeito ALLOW/DENY, validade opcional, versão, autor e data. Ausência ou expiração equivale a INHERIT. |
| Evidência | Conta, tipo de requisito, versão do contato, momento e origem da prova. Alterar contato invalida a prova anterior. Dado legado sem origem comprovada não é evidência. |
| Auditoria | Ator, alvo, chave, valor anterior/novo, motivo e horário. Escrever junto da mudança; nunca registrar senha, código ou link de uso único. |

Proteger tabelas novas contra acesso direto. Atualizar com versão esperada para evitar sobrescritas concorrentes. A conta não recebe novas possibilidades só por mudar de papel ou revenda: o teto e o recurso real continuam sendo reavaliados.

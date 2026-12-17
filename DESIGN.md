# Design system · 123VOZ

A marca identifica uma plataforma de locução e produção de áudio. O símbolo de três barras termina em um balão de mensagem; a interface usa essa assinatura sem reproduzir os efeitos decorativos do [guia oficial](public/brand/guia-identidade-123voz.png).

## Direção: "Sinal limpo"

A interface funciona como um estúdio de gravação: chassi marinho, superfícies calmas e foscas, e só acende o que tem sinal.

1. **Silêncio antes do sinal.** O canvas é neutro. Cor indica estado ou significado, nunca decoração.
2. **Precisão de estúdio.** Números tabulares, grade de 4px, filetes semitransparentes em vez de bordas cinza sólidas.
3. **Resposta imediata.** Todo controle responde ao toque em até 160ms. Nenhuma ação espera uma animação terminar.
4. **Uma voz.** Um componente por função: um botão, um diálogo, um toast, um conjunto de ícones.
5. **Operacional ≠ institucional.** Telas de trabalho priorizam densidade e calma. Autenticação, onboarding e telas de sucesso podem ter expressão.

Antes de acrescentar um elemento, pergunte: ele melhora a experiência ou só decora? Sem justificativa clara, simplifique.

## Identidade

| Token | Cor | Aplicação |
| --- | --- | --- |
| `--brand-navy` | `#0B1B3A` | Fundo institucional, header e marca |
| `--brand-white` | `#FDFDFD` | Branco da marca |
| `--brand-electric` | `#016BFD` | Início do degradê; foco em superfícies claras |
| `--brand-cyan` | `#00FCF6` | Fim do degradê; foco em superfícies escuras |

**O degradê é sinal ao vivo.** Use `--brand-gradient` (horizontal, azul → ciano) só onde há sinal: marcador da rota ativa, progresso de upload e entrega, player de áudio, assinatura da autenticação. Nunca como fundo de seções, cards, banners ou texto.

Montserrat ExtraBold (800) para o título da página, Montserrat Bold (700) para seções, Inter para todo o resto. As fontes são hospedadas no próprio projeto.

## Aplicação da marca

O [componente de marca](src/app/shared/components/brand-mark/brand-mark.ts) mantém o fundo marinho e as proporções originais. A autenticação usa o [logo em gradiente](public/brand/logo-123voz-gradiente-640.webp), a navegação expandida usa o [logo horizontal](public/brand/logo-123voz-640.webp) e a versão compacta usa o [símbolo](public/brand/simbolo-123voz-160.webp). O [símbolo em gradiente](public/brand/simbolo-123voz-gradiente.png) é a base do [favicon](public/favicon.ico).

Os arquivos com sufixo de largura (`-640`, `-160`) são as versões da interface: cobrem telas 3x no maior tamanho exibido e pesam 17 KB e 6 KB, contra 286 KB e 417 KB dos originais. Os originais continuam em `public/brand` porque os [modelos de e-mail](supabase/email-templates) apontam para o PNG por URL absoluta. Para um novo tamanho, gere uma versão nova a partir do original; não aponte a interface para o arquivo-fonte.

Os arquivos entregues têm barras e números brancos: aplique-os sempre sobre marinho. Não estique, recolora ou acrescente sombras ao logo. Use `alt="123VOZ"` quando a imagem identifica a plataforma.

## Tokens

Todos vivem em [styles.scss](src/styles.scss). Componentes usam as classes do Tailwind geradas a partir deles, nunca hexadecimais nem a paleta crua do Tailwind (`red-600`, `emerald-50`, `neutral-500`…).

### Cor

| Papel | Classes | Uso |
| --- | --- | --- |
| Superfícies | `bg-canvas`, `bg-surface`, `bg-surface-subtle` | Fundo da página, superfícies elevadas, áreas secundárias |
| Texto | `text-foreground`, `text-muted` | Conteúdo e apoio |
| Limites | `border-border`, `border-border-strong` | Filete decorativo; limite de controle (≥ 3:1) |
| Ação | `bg-brand`, `text-brand`, `bg-brand-subtle` | Ação principal e seleção. Com `bg-brand`, use `text-brand-foreground` |
| Feedback | `success`, `info`, `warning`, `danger` + `-subtle` | Só para o estado correspondente |

Toda cor de texto passa de 4,5:1 sobre `canvas`, `surface` e `surface-subtle` nos dois temas. Ao criar uma cor nova, valide o contraste antes de usá-la.

Estado nunca é comunicado só por cor: combine ícone, texto e cor (ex.: "Visível ao cliente — Pode ser contratado").

### Tipografia

| Nível | Estilo |
| --- | --- |
| Título da página (`h1`) | Montserrat 800, 24px (28px ≥ sm), tracking −0,02em |
| Seção (`h2`) | Montserrat 700, 18px |
| Subseção (`h3`) | Montserrat 700, 15px |
| Corpo | Inter 400, 14px / 1,5 |
| Apoio | Inter 400, 13px ou 12px, `text-muted` |
| Sobretítulo | `.eyebrow`: 11px, caixa-alta, tracking 0,14em |

Créditos, valores, datas e contagens usam `tabular-nums` (já aplicado em `td`, `th` e `.table-cell`). Descrições longas ficam limitadas a cerca de 65 caracteres por linha (`max-w-prose`).

### Forma e elevação

- **Raios:** `rounded-sm` 4px (badges), `rounded-md` 8px (botões, campos), `rounded-lg` 12px (cards, popovers, diálogos). `rounded-xl` e acima convergem para 12px; `rounded-full` só para avatares e pontos de status.
- **Elevação:** plano (seções da página: só espaço e título), `shadow-card` (superfície elevada), `shadow-popover` (menus), `shadow-dialog` (diálogos). Prefira separar seções por espaço e hierarquia a encaixotar tudo em cards.

### Iconografia

Somente [Lucide](https://lucide.dev) (`@lucide/angular`), em 16px ou 20px. Emojis e SVGs desenhados à mão não são ícones de interface.

## Componentes

Classes globais em [styles.scss](src/styles.scss):

- `btn-primary` (uma por região), `btn-secondary`, `btn-danger`, `btn-ghost`, `btn-icon`, `btn-link`. Toque mínimo de 24px, inclusive em `btn-link` dentro de tabelas.
- `form-input`, `form-label`, `form-hint`, `form-error`. O campo fica vermelho sozinho quando o controle Angular está `ng-invalid ng-touched` ou tem `aria-invalid="true"`. Todo campo tem nome acessível: `label[for]` ligado ao `id`, ou `aria-label` quando não há rótulo visível (filtros, buscas).
- `choice-option`: opção de rádio ou checkbox em formato de cartão. Os rádios de um grupo compartilham `name`, para que o grupo seja um único ponto de Tab.
- `segmented` + `segmented-item[aria-pressed]`: alternância entre visões da mesma tela (abas de filtro). Rola na horizontal no celular, sem quebrar linha.
- `switch[role=switch][aria-checked]`: liga e desliga com efeito imediato. Para escolhas que só valem ao salvar, use checkbox.
- `back-link`: link de volta no topo de telas de detalhe, com área de toque de 44px.
- `badge` + `badge-brand|success|info|warning|danger`; `alert` + `alert-info|success|warning|danger` (erros usam `role="alert"`).
- `card`, `eyebrow`, `table-cell`.

Componentes em [shared/ui](src/app/shared/ui):

| Componente | Uso |
| --- | --- |
| `ui-page-header` | Título (`h1`), sobretítulo, descrição e ações da página. Uma por tela. |
| `ui-metric-strip` | Faixa de 2 a 4 números-chave no topo de dashboards. Substitui grades de cards de estatística. |
| `ui-card` | Superfície com título (`h2`) e descrição. Use só quando o conteúdo precisa de contorno; seções simples ficam soltas na página. |
| `ui-state` | Carregando, vazio e erro com o mesmo layout. Toda lista assíncrona passa pelos três. |
| `ui-loader` | Indicador de carregamento em linha (`sm`) ou de bloco (`md`), com rótulo para leitor de tela. |
| `ui-status` | Estado com cor + ícone + texto (`neutral`, `brand`, `success`, `info`, `warning`, `danger`). |
| `ui-badge` | Rótulo curto sem ação. |
| `ui-button` | Botão com `loading`, que bloqueia o clique repetido e anuncia `loadingLabel`. |
| `ui-modal` | Diálogo do CDK (`sm`, `md`, `lg`, `xl`). O tamanho `sheet` abre uma gaveta lateral para detalhes e edição longa sem perder a lista. |
| `UiDialogService.confirm()` | Confirmação de ação destrutiva ou irreversível. Substitui `confirm()` nativo. |
| `ui-success-mark` | Confirmação de sucesso em fluxos raros (pedido criado, e-mail confirmado). |
| `ui-toaster` | Saída única do `NotificationService`. Não crie outro sistema de aviso. |

Regras:

- Toda ação que faz requisição mostra carregamento, bloqueia o clique repetido e reativa o controle no sucesso e no erro.
- **Conteúdo assíncrono reserva o espaço.** Quando um bloco depende de uma resposta da API, ele já ocupa a altura final no HTML do servidor, invisível e `inert`, e só aparece quando a resposta chega (ex.: escolha de perfil no [cadastro](src/app/features/auth/pages/register/register.ts)). Inserir conteúdo acima do que o usuário já vê desloca a página (CLS).
- **Listas da API passam por [`listItems`](src/app/core/utils/list-items.ts).** Rotas paginadas devolvem `{ items, total }`; o serviço normaliza para array antes de chegar à tela, para uma lista nunca aparecer vazia por erro de formato.

## Motion

Baseado nas skills de design engineering de Emil Kowalski. Toda animação precisa de um propósito: feedback, coerência espacial, indicação de estado ou evitar uma mudança brusca.

| Token | Valor | Uso |
| --- | --- | --- |
| `--ui-ease-out` (`ease-out`) | `cubic-bezier(0.23, 1, 0.32, 1)` | Entradas, saídas, press |
| `--ui-ease-in-out` (`ease-in-out`) | `cubic-bezier(0.77, 0, 0.175, 1)` | Movimento na tela |
| `--ui-ease-drawer` (`ease-drawer`) | `cubic-bezier(0.32, 0.72, 0, 1)` | Gaveta mobile |
| `--ui-dur-press` | 140ms | Pressionar |
| `--ui-dur-hover` | 150ms, `ease` | Cor de hover |
| `--ui-dur-popover` / `-exit` | 180ms / 140ms | Menus e popovers |
| `--ui-dur-modal` / `-exit` | 250ms / 180ms | Diálogos |
| `--ui-dur-drawer` | 400ms | Gaveta |
| `--ui-dur-toast` | 400ms, `ease` | Toasts |

Regras:

- **Frequência decide.** Ações de teclado e navegação principal (100+ vezes por dia) não animam. Hover e listas (dezenas por dia): no máximo sutil. Modais, menus e toasts: animação padrão. Onboarding e sucesso: aqui cabe encanto.
- **Só `transform` e `opacity`.** Nunca `transition: all` nem animar `width`, `height`, `margin` ou `top`.
- **Nunca `scale(0)` nem `ease-in`.** Entradas começam de `scale(0.95–0.97)` + `opacity: 0`.
- **Popovers saem do gatilho** (`transform-origin` no botão). Diálogos ficam centralizados.
- **Transições, não keyframes,** para o que pode ser interrompido. O estado muda no clique; a animação só mostra.
- **Saída mais rápida que a entrada** e pelo mesmo caminho.
- **Entrada escalonada** só em momentos raros (autenticação, onboarding): um único tempo por contêiner, 30–80ms entre itens, nunca bloqueando a interação.
- **Movimento reduzido:** desloque somente dentro de `@media (prefers-reduced-motion: no-preference)`; no modo reduzido, mantenha apenas opacidade e cor. A única exceção é o indicador de carregamento, que continua girando mais devagar (1,4s) porque comunica estado.
- **Hover** só tem efeito em ponteiros que fazem hover (o `hover:` do Tailwind 4 já faz isso). Toda área tocável tem estado `:active`.

### Não faça

- Degradê violeta/azul ou qualquer degradê como fundo.
- Glassmorphism, sombras pesadas, `hover:scale-105`.
- Animação em dado que o usuário está lendo (contadores, linhas de gráfico, linhas de tabela).
- `confirm()` e `alert()` nativos: use o diálogo do sistema.
- Controles que não fazem nada.

## Temas

O tema escuro usa superfícies marinho e o mesmo contraste mínimo. A preferência salva é aplicada antes da primeira pintura (script em [index.html](src/index.html)), sem flash de tema claro.

A identidade atualiza o tema compartilhado sem substituir os componentes, as permissões ou a navegação existente.

## Desempenho

Metas medidas com Lighthouse no celular: LCP abaixo de 2,5s, CLS abaixo de 0,1 e nenhuma regressão no bundle inicial (hoje cerca de 462 KB, 120 KB transferidos).

- A imagem que define o LCP (o logo nas telas de autenticação) usa `fetchpriority="high"`. Não use `loading="lazy"` acima da dobra.
- Imagens têm `width` e `height` com a proporção real.
- Sem bibliotecas de componentes ou 3D: a interface usa Angular CDK, Tailwind e Lucide.

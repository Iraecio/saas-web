# Design system · 123VOZ

A marca identifica uma plataforma de locução e produção de áudio. O símbolo de três barras termina em um balão de mensagem; a interface usa essa assinatura sem reproduzir os efeitos decorativos do [guia oficial](public/brand/guia-identidade-123voz.png).

## Identidade

| Token | Cor | Aplicação |
| --- | --- | --- |
| `--brand-navy` | `#0B1B3A` | Fundo institucional da marca e da navegação |
| `--brand-white` | `#FDFDFD` | Branco da marca |
| `--brand-electric` | `#016BFD` | Azul elétrico, início do degradê e foco em superfícies claras |
| `--brand-cyan` | `#00FCF6` | Ciano elétrico, fim do degradê e foco em superfícies escuras |

Use o degradê oficial horizontal, do azul para o ciano, em detalhes como a assinatura da autenticação e o indicador da navegação ativa. Não o use como fundo de rótulos ou texto corrido. Use Montserrat ExtraBold (800) para títulos principais, Montserrat Bold (700) para subtítulos e Inter Regular (400) para textos e descrições. As fontes são hospedadas no próprio projeto.

## Aplicação da marca

O [componente de marca](src/app/shared/components/brand-mark/brand-mark.ts) mantém o fundo marinho e as proporções originais. A autenticação usa o [logo em gradiente](public/brand/logo-123voz-gradiente.webp), a navegação expandida usa o [logo horizontal](public/brand/logo-123voz.webp) e a versão compacta usa o [símbolo](public/brand/simbolo-123voz.png). O [símbolo em gradiente](public/brand/simbolo-123voz-gradiente.png) é a base do [favicon](public/favicon.ico), com fundo marinho para se destacar em abas claras e escuras.

Os arquivos entregues têm barras e números brancos. Mesmo no tema claro, aplique-os sobre marinho; a versão com barras e números escuros ilustrada no guia não faz parte dos arquivos entregues. Não estique, recolora ou acrescente sombras ao logo. Use `alt="123VOZ"` quando a imagem identifica a plataforma.

## Componentes e temas

Use os tokens semânticos definidos em [styles.scss](src/styles.scss), sem fixar os hexadecimais nos componentes:

- `bg-canvas`, `bg-surface` e `bg-surface-subtle` para superfícies; `text-foreground` e `text-muted` para conteúdo.
- `btn-primary` para a ação principal. Ao usar `bg-brand` diretamente, combine com `text-brand-foreground`: o texto é claro no tema claro e marinho no escuro.
- `form-input` e `form-label` para formulários. Preserve foco por teclado e estados de carregamento, erro e desabilitado.
- Reserve as cores de sucesso, alerta e erro para seus estados; não use ciano para substituir feedback semântico.

A identidade atualiza o tema compartilhado sem substituir os componentes, as permissões ou a navegação existente.

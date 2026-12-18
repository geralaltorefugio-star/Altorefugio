# Arquitetura e direção visual — Alto Refúgio

## Produto

Site de apresentação, contacto e conteúdos cristãos, no mesmo projecto React/Vite gerido pelo Webdev. A navegação usa rotas, com janelas próprias sobre a página principal. A configuração activa do projecto inclui servidor e base de dados para funcionalidades existentes; as novas secções espirituais são de leitura e não escrevem dados.

## Direção visual

- **Movimento:** editorial contemporâneo com referências discretas a marcas clássicas e hospitalidade.
- **Princípios:** serenidade; hierarquia curta; bastante espaço respirável; legibilidade antes da ornamentação.
- **Paleta:** bordô profundo como cor proprietária e superfícies de marfim quente; pequenos detalhes em rosa-terra/areia. A paleta deriva do logótipo fornecido e mantém contraste suficiente para texto e botões.
- **Composição:** faixa de marca compacta; introdução e contacto simples; cena de paisagem; cartões editoriais de leitura, oração e reflexão. Fluxo vertical adaptável ao telemóvel.
- **Elementos distintivos:** logótipo original com uma entrada suave; linhas finas em bordô; cartões editoriais e paisagem de alvorada.
- **Interação:** navegação por rotas; telefone acessível na área de contacto, sem botão de chamada em destaque; partilha e redes sociais mantêm os destinos existentes. Comentários são moderados antes de publicação e o apoio voluntário fica numa janela própria.
- **Animação:** títulos sobem com zoom subtil; logótipo surge suavemente; cartões entram com pop sequencial; botões respondem ao toque. Uma vez por entrada, com respeito por `prefers-reduced-motion`.
- **Tipografia:** serifada editorial (Cormorant Garamond) para títulos, em escala moderada; sans-serif limpa (DM Sans) para navegação, texto e botões. Usar `clamp()` conservador para que títulos e parágrafos permaneçam compactos no telemóvel.
- **Essência da marca:** refúgio acolhedor, apresentado com elegância e simplicidade; personalidade calma, próxima e cuidada.
- **Voz:** calorosa, serena e curta, em português de Angola; reflexões originais e referências bíblicas sem atribuir paráfrases como citações literais.
- **Logótipo:** utilizar o ficheiro submetido pelo utilizador sem o redesenhar; só animar a sua entrada no ecrã.

## Conteúdo confirmado

- Marca: Alto Refúgio.
- Telefone: +244 933761017.
- Facebook: https://www.facebook.com/altorefugio.ao.
- Instagram (assumido): https://www.instagram.com/altorefugio.
- TikTok (assumido): https://www.tiktok.com/@altorefugio.
- Localização: «Morada por confirmar».
- Não transportar a designação Golf Center ou outros dados não confirmados para a nova página.

## Qualidade e operação

- `client/src/pages/Home.tsx` contém a página de apresentação.
- `client/src/pages/SpiritualWindows.tsx` contém janelas para leituras, orações e reflexões.
- `client/src/pages/CommunityWindows.tsx` contém comunidade, corações e apoio voluntário; dados bancários só são mostrados depois de validados no painel.
- `client/src/index.css` contém tokens e estilos responsivos.
- `client/public/manus-routes.json` declara as rotas públicas da aplicação.
- `client/index.html` contém idioma e metadados básicos.
- Validar TypeScript/build e a resposta HTTP antes de entregar.

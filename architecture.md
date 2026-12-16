# Arquitetura e direção visual — Alto Refúgio

## Produto

Página pública estática de apresentação e contacto. O projeto usa o template React/Vite gerido pelo Webdev, sem servidor de aplicação, base de dados, autenticação ou estado persistente. Uma única rota serve a página; o contacto telefónico e os destinos sociais são links externos.

## Direção visual

- **Movimento:** editorial contemporâneo com referências discretas a marcas clássicas e hospitalidade.
- **Princípios:** serenidade; hierarquia curta; bastante espaço respirável; legibilidade antes da ornamentação.
- **Paleta:** bordô profundo como cor proprietária e superfícies de marfim quente; pequenos detalhes em rosa-terra/areia. A paleta deriva do logótipo fornecido e mantém contraste suficiente para texto e botões.
- **Composição:** faixa superior compacta de marca; área principal editorial, sem títulos gigantes; contacto em bloco claro e fácil de encontrar; botões sociais compactos; rodapé enxuto. A composição adapta-se a ecrãs estreitos sem alterar a ordem da informação.
- **Elementos distintivos:** logótipo horizontal recortado com respiro; linhas finas em bordô; pequenos indicadores tipográficos em versaletes.
- **Interação:** chamada telefónica como ação principal, visível e fácil de tocar; redes sociais abrem em nova aba; estados de foco acessíveis.
- **Animação:** nenhuma animação obrigatória; evitar movimento decorativo que prejudique a leitura.
- **Tipografia:** serifada editorial (Cormorant Garamond) para títulos, em escala moderada; sans-serif limpa (DM Sans) para navegação, texto e botões. Usar `clamp()` conservador para que títulos e parágrafos permaneçam compactos no telemóvel.
- **Essência da marca:** refúgio acolhedor, apresentado com elegância e simplicidade; personalidade calma, próxima e cuidada.
- **Voz:** direta, humana e sem promessas não verificadas. Exemplos: «Estamos por aqui.» e «Um telefonema e está feito.»
- **Logótipo:** utilizar o ficheiro submetido pelo utilizador; não redesenhar nem acrescentar efeitos.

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
- `client/src/index.css` contém tokens e estilos responsivos.
- `client/public/manus-routes.json` declara as rotas públicas da aplicação.
- `client/index.html` contém idioma e metadados básicos.
- Validar TypeScript/build e a resposta HTTP antes de entregar.

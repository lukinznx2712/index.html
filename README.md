# chicnelos

Base local de um catálogo de chinelos personalizados com contato pelo WhatsApp. HTML, CSS e JavaScript, sem dependências externas. Direção visual baseada na opção 3 escolhida: vinho #4b1427, off-white #f7f4ef e cantos de 6px. Conteúdo comercial final pendente.

## Executar

Requer Node.js 20.11 ou superior. No terminal, dentro desta pasta:

```sh
npm run dev
```

Abra http://localhost:5173. O painel reservado fica em /admin/. Não abra o HTML por file://: os módulos e o catálogo JSON precisam de HTTP.

## Pastas

- `index.html`: página pública inicial.
- `assets/`: identidade, produtos, banners, fontes e ícones.
- `css/`: tokens de identidade, base, componentes e páginas.
- `js/`: configuração, serviços, componentes e páginas.
- `data/`: catálogo inicial e exemplo do formato de produto.
- `admin/`: ponto de entrada do futuro painel; sem login ou edição nesta etapa.
- `server/`: servidor exclusivamente de desenvolvimento, não é backend de produção.
- `docs/`: escopo, arquitetura, referências e próximos passos.
- `tests/`: reservado para testes de funcionalidades futuras.

## Conteúdo

Configurar o número oficial com DDI e DDD em `js/config/site.js`. Sem número, os links de WhatsApp ficam ocultos. Não usar um número fictício.

Adicionar fotos próprias em `assets/images/products/`. Cadastrar dados em `data/products.json` seguindo `data/product.example.json`. Preço em reais ou `null` para consulta. Só produtos com `active: true` aparecem. O arquivo de exemplo não é exibido.

## Estado atual

Catálogo responsivo com seis inspirações do Instagram, carrossel manual, filtros, busca, detalhes em modal e animação de entrada com respeito a movimento reduzido. Nenhum produto ou preço inventado. Sem autenticação, uploads, banco, carrinho, pagamento ou publicação.

Veja `docs/architecture.md`, `docs/roadmap.md` e `docs/design-references.md`.

## Prévia visual

Capturas em `docs/qa/`. Sem número de WhatsApp configurado, o atendimento usa o Instagram oficial. Nomes dos modelos são rótulos editoriais provisórios para as inspirações, sem preços ou promessa de estoque. O hero usa um recorte por ImageGen da fotografia de referência; demais fotos são as imagens autorizadas do Instagram.

## Páginas e administração local

- `/`: início e campanhas.
- `/catalogo.html`: catálogo com filtros animados, busca e links individuais.
- `/produto.html?id=mar-perola`: exemplo de página de produto.
- `/personalize.html`, `/sobre.html`, `/contato.html`: páginas próprias.
- `/entrega.html`: faixa ilustrativa de frete, origem [origem privada].
- `/admin/`: CRUD local, fotos de até 1 MB, visibilidade, preço e importação/exportação JSON.

O painel usa localStorage apenas como rascunho desta prévia, não como autenticação ou banco oficial. Não existe login seguro nem publicação compartilhada. Após editar, atualize o catálogo neste mesmo navegador. Fotos grandes podem exceder a cota local; exporte cópias. Para publicar, será necessário um backend com autenticação e persistência.

Frete: simulação própria por faixa de CEP e quantidade, sem API dos Correios, peso ou dimensões reais. Faixas de demonstração: SP 20–35 reais; RJ/MG/ES e Sul 30–55; demais regiões 40–75. Acréscimo ilustrativo de 10 reais por cada dois pares adicionais. Não é tabela comercial validada nem tarifa oficial e não deve virar cobrança automática. Valores precisam ser substituídos por cotação real antes de venda online.


## Seleção de pedido e identidade

Fonte Outfit (Google Fonts, com fallback local), assinatura chicnelos em vermelho e animações com suporte a movimento reduzido. Página de produto permite selecionar numeração desejada e quantidade e copiar resumo para atendimento. Numerações são preferências de consulta, não estoque confirmado. Origem removida das telas e código público, inclusive do resumo de frete.

Categorias são livres, com sugestões a partir dos produtos cadastrados. Filtros públicos são gerados automaticamente. Novos produtos exigem envio de foto; editar preserva a foto anterior até substituí-la. Logo usa o mesmo vinho do site.


## Login administrativo

O servidor Node valida o acesso ao HTML e aos scripts do painel. Abra `/admin/` e crie o usuário no primeiro acesso (senha mínima de 6 caracteres). Cadastro inicial é único; administradores autenticados podem cadastrar novos usuários. Senha armazenada com scrypt e salt em `server/private/admin.json`, ignorado pelo Git e bloqueado no servidor estático. Sessão por cookie HttpOnly/SameSite Strict de 8 horas, em memória; reiniciar o servidor encerra sessões. Logout revoga sessão. Limite de tentativas e validação de Origin nas operações de autenticação. A configuração inicial só deve ser feita pelo proprietário nesta prévia restrita a loopback. Recuperação de usuário/senha por código secreto de uso único, exibido ao criar acesso. Quem já tem conta pode gerar seu código no painel. Recuperar invalida sessões e código anteriores. Não há recuperação por e-mail.

O catálogo continua como rascunho local no navegador. Login não transforma o localStorage em banco seguro ou compartilhado. A hospedagem final exigirá backend de catálogo, HTTPS e revisão de implantação; esse servidor escuta apenas no computador local.

## Pedido pelo Instagram

O botão do produto copia o texto com modelo, tamanho e quantidade e abre `https://ig.me/m/chicnelosp`. O usuário cola e envia manualmente. Não há promessa de preenchimento automático do Direct nem de envio sem intervenção. Caso a área de transferência esteja indisponível, o texto aparece na página para cópia manual.


## Fotos, preço e canais de pedido

Cada produto aceita até 6 imagens JPG/PNG/WebP de até 1 MB cada. É possível remover fotos e escolher a capa. Importar/exportar preserva todas as imagens. O limite de armazenamento do navegador continua valendo; se não couber, o painel informa que não salvou. A galeria do produto mostra miniaturas quando há mais de uma foto.

Preço com máscara de centavos: 12345 → R$ 123,45; colar R$ 1.234,56 também funciona. Campo vazio mantém valor sob consulta. Dados armazenados continuam numéricos.

WhatsApp configurado: +55 11 98067-8341. O pedido contém modelo, tamanho e quantidade no link do WhatsApp. Instagram tem botão separado com cópia do pedido e abertura do Direct.


## Campanhas e atendimento

Terceiro destaque atualizado para campanha de Natal com filha adulta presenteando a mãe. Arte gerada a partir da referência do produto, salva em assets/images/banners/natal-mae-filha.png. Prévia direta: /?destaque=natal.

Admin > Fotos dos banners permite trocar cada foto (até 1 MB) e restaurar o original. Assim como os produtos, a alteração usa rascunho no navegador, não publicação compartilhada.

Scroll do mouse sobre o hero muda o destaque com intervalo de proteção de 900 ms, sem impedir o scroll da página. Controles de clique/teclado permanecem. WhatsApp flutuante no canto direito, com ícone da biblioteca Simple Icons e atendimento no número configurado. Produto tem somente pedido pelo WhatsApp, com texto automático de modelo, numeração, quantidade e consulta de cor/acabamento. A mensagem abre preenchida; o cliente confirma o envio.


## Perfil e aparência compartilhada na prévia

Admin > Meu perfil mostra a conta atual e permite editar nome de exibição, usuário de login, apresentação e foto (JPG/PNG/WebP de até 250 KB). Renomear usuário mantém a senha e a sessão atual; outras sessões desse usuário são encerradas. Nomes duplicados são rejeitados. Dados ficam no arquivo privado do servidor, não no catálogo público.

Admin > Aparência do site oferece prévia em iframe e gravação no servidor de paleta, cores de logo/faixa/WhatsApp, fontes (Manrope, DM Serif Display, Georgia, sistema, Trebuchet), tamanho de texto, escala de título, largura, raio e textos dos três banners. Restaurar padrão altera apenas a prévia até salvar. Configurações públicas são expostas por GET /api/site-settings, sem informações de contas. Atualize abas abertas após salvar. Só administradores autenticados podem salvar.

A aparência e o perfil persistem entre navegadores no mesmo servidor local. Produtos e imagens substituídas dos banners ainda usam armazenamento do navegador. Não há editor de HTML livre nem alterações de layout estrutural por esse painel.


## Reverter aparência, cadeado e favicon

Desfazer alteração descarta a prévia não salva. Se não há alterações na prévia, recupera a versão anterior salva no servidor (histórico limitado às últimas 10 gravações). Voltar ao padrão restaura a prévia; use Salvar para aplicar.

O cadeado é persistido no servidor e impede gravação ou reversão da aparência até que um administrador autenticado desbloqueie. Não bloqueia o cadastro de produtos.

Favicon PNG em assets/icons/favicon-32.png e ícone de atalho em apple-touch-icon.png, aplicados às páginas públicas e administrativas. Arte criada com ImageGen: círculo vinho #4B1427, silhueta de chinelo off-white #F7F4EF, fundo transparente. Master preservado em chicnelos-favicon-master.png. Ícones de interface de seta/cadeado: Feather Icons (https://feathericons.com/, licença MIT).


## Textos de todas as páginas

Admin > Textos das páginas abre 144 campos organizados por página, incluindo Nossa história (títulos, parágrafos e chamadas), menus, rodapé, contato, mensagens de catálogo, instruções do produto, mensagens de frete, título da aba e descrição de busca. Campos da história ficam destacados e abrem a prévia da página correta. Nomes, categorias e descrições dos produtos continuam no cadastro de cada produto. Valores dinâmicos usam marcadores como {produto}, {tamanho}, {quantidade} e {cep}; preserve os marcadores que desejar exibir. Não se aceita HTML arbitrário: textos são inseridos com textContent. Salvamento, cadeado e histórico de reversão usam o mesmo mecanismo de aparência. Configurações antigas sem os novos campos recebem os textos padrão.

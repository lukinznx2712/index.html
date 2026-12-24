# chicnelos

Catálogo de chinelos personalizados em HTML, CSS e JavaScript, com pedidos pelo WhatsApp.

## Executar localmente

Requer Node.js 20.11 ou superior.

```sh
npm run dev
```

Site: http://localhost:5173. Painel local: http://localhost:5173/admin/.

## Publicar o catálogo

```sh
npm run build
```

A pasta `dist/` contém somente o catálogo público, fotos, estilos e configurações públicas. O arquivo `vercel.json` configura a publicação pela integração Git da Vercel. Também é possível enviar `dist/` pelo recurso Drop to Deploy.

O painel online exibe um aviso de preparação. O servidor de desenvolvimento escuta apenas no computador local e não é implantado como backend de produção. Produtos e banners editados no painel ainda usam rascunhos do navegador; contas, perfil e aparência usam armazenamento privado local. A etapa seguinte é conectar autenticação, banco e armazenamento de imagens para tornar essas edições compartilhadas online.

## Funcionalidades do catálogo

- Páginas de início, catálogo, produto, personalização, história, contato e entrega.
- Filtros animados, busca, galeria, seleção de tamanho e quantidade.
- Pedido pelo WhatsApp com mensagem preenchida e botão flutuante de atendimento.
- Três banners com navegação por botões e scroll do mouse.
- Layout responsivo e respeito à preferência de movimento reduzido.
- Frete estimado ilustrativo, sem integração com os Correios ou cobrança automática.

## Administração local

O painel inclui cadastro de produtos com até seis fotos, preço em centavos, categorias livres, perfil, contas de administradores, personalização visual e 144 textos editáveis. Aparência tem prévia, histórico, restauração e cadeado.

Senhas são protegidas com scrypt; sessões usam cookie HttpOnly e SameSite. A recuperação atual usa código secreto de uso único: envio automático pelo WhatsApp ainda não está integrado. A configuração inicial de conta deve ocorrer somente na versão local.

`server/private/`, arquivos de ambiente e credenciais não devem ser enviados ao GitHub nem à hospedagem. O build não copia o servidor, os arquivos de contas ou os documentos internos.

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

O painel online usa Vercel Functions e Neon Postgres. Conecte o recurso `chicnelos-db` ao projeto e configure `INITIAL_ADMIN_PASSWORD` como segredo de produção, diretamente na Vercel. O primeiro usuário é `admin` (ou o valor opcional de `INITIAL_ADMIN_USERNAME`). O proprietário deve definir e digitar a própria senha, sem enviá-la em mensagens ou gravá-la no repositório.

O build com `DATABASE_URL` aplica a estrutura de `server/schema.sql` de forma idempotente e inclui o ADM. Sem banco, o build local gera apenas o catálogo e um aviso no ADM. Builds da Vercel sem banco falham para evitar uma publicação incompleta. A migração adiciona tabelas; não apaga dados existentes.

O cadastro público inicial é bloqueado online. Somente o usuário e a senha inicial configurados na hospedagem podem criar o primeiro administrador durante o primeiro login. Depois disso, a autenticação usa exclusivamente os dados do banco; novos administradores são cadastrados por uma conta já autenticada. A senha inicial pode ser removida da Vercel após o primeiro login, mantendo a conta já criada no banco.

Produtos, fotografias, banners, perfil e aparência são compartilhados entre navegadores. Fotos são enviadas individualmente (até 1 MB cada) e têm URLs públicas; arquivos de contas nunca entram no build. Sessões são armazenadas no banco com tokens protegidos por hash, cookie Secure/HttpOnly/SameSite e validade de oito horas. Há limite persistente de tentativas e verificação da origem nas gravações. Conflitos simultâneos de gravação são rejeitados para preservar alterações de outro administrador.

Para trazer rascunhos da versão antiga, exporte o catálogo no navegador local e importe o JSON no painel online. O botão de exportar rascunho antigo preserva o conteúdo anterior do localStorage sem publicá-lo automaticamente. A exportação atual inclui as fotografias no arquivo de backup.

O servidor de desenvolvimento continua restrito ao computador local. Seus arquivos privados e contas anteriores não são enviados automaticamente ao banco online.

## Funcionalidades do catálogo

- Páginas de início, catálogo, produto, personalização, história, contato e entrega.
- Filtros animados, busca, galeria, seleção de tamanho e quantidade.
- Pedido pelo WhatsApp com mensagem preenchida e botão flutuante de atendimento.
- Três banners com navegação por botões e scroll do mouse.
- Layout responsivo e respeito à preferência de movimento reduzido.
- Frete estimado ilustrativo, sem integração com os Correios ou cobrança automática.

## Administração

O painel inclui cadastro de produtos com até seis fotos, preço em centavos, categorias livres, perfil, contas de administradores, personalização visual e 144 textos editáveis. Aparência tem prévia, histórico, restauração e cadeado.

Senhas são protegidas com scrypt; sessões usam cookie HttpOnly e SameSite (também Secure em HTTPS). A recuperação atual usa código secreto de uso único: envio automático pelo WhatsApp ainda não está integrado. A configuração inicial de conta deve ocorrer somente na versão local.

`server/private/`, arquivos de ambiente e credenciais não devem ser enviados ao GitHub nem à hospedagem. O build não copia o servidor, os arquivos de contas ou os documentos internos.

## Verificação

```sh
npm test
npm run check
```

Os testes usam Postgres/WASM isolado, sem acessar contas reais, arquivos privados ou o banco da loja. Cobrem primeiro acesso, sessões entre instâncias, proteção de rotas, fotos, catálogo, história, bloqueio, reversão, conflitos, renomeação, recuperação e limite de tentativas.

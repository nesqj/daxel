# Daxel

Catálogo online para lojas. O lojista cadastra os produtos (fotos, preço, descrição, categoria e se está disponível) e personaliza a loja (nome, logo, cor e contatos). O Daxel gera um link público do catálogo. O cliente abre o link sem precisar de conta, navega pelas categorias, busca produtos, monta a sacolinha e manda o pedido pelo WhatsApp da loja.

Não tem venda, caixa, estoque com custo nem nada de dinheiro: é só catálogo.

## Endereços

- `/`: painel do lojista (login, produtos, categorias, minha loja). Pode ser instalado no celular como app.
- `/<endereço-da-loja>`: catálogo público da loja (ex.: `/doce-atelie`). Um produto abre direto com `?p=<id>`.

## Testar sem banco de dados (modo de exemplo)

```bash
npm install
npm run exemplo
```

Abra http://localhost:5173. Qualquer e-mail e senha entram. Vem uma loja fictícia pronta, com o catálogo em http://localhost:5173/doce-atelie. Tudo fica guardado só no navegador.

## Rodar com o banco de verdade

1. Copie `.env.example` para `.env.local` e preencha com a URL e a chave **publishable** do projeto do Daxel no Supabase.
2. `npm run dev` e abra http://localhost:5173.

## Gerar a versão de produção

```bash
npm run build
```

Os arquivos ficam em `dist/`: é o que a Vercel publica. São duas páginas: `index.html` (painel) e `catalogo.html` (catálogo público, bem mais leve).

## Criar o banco (Supabase), passo a passo

Use um projeto **novo**, separado do Brixa.

1. Em supabase.com, crie um projeto novo (ex.: "daxel"). Guarde a senha do banco num lugar seguro: não precisa colar em lugar nenhum daqui.
2. Abra **SQL Editor** → New query, cole todo o arquivo `supabase/daxel.sql` e clique em **Run**. Pode rodar de novo sem problema.
3. Em **Authentication → URL Configuration**:
   - Site URL: o endereço da Vercel (ex.: `https://daxel.vercel.app`);
   - Redirect URLs: o mesmo endereço e `http://localhost:5173`.
4. Em **Project Settings → API Keys**, copie a **Project URL** e a chave **publishable** (nunca a "secret"/"service_role").
5. A **primeira pessoa** que criar conta vira administradora da plataforma (vê todas as lojas em Minha conta → Admin Plataforma).

## Publicar (Vercel), passo a passo

1. Crie um repositório novo no GitHub só para o Daxel e envie esta pasta.
2. Na Vercel, **Add New → Project**, escolha o repositório. Framework: Vite (detecta sozinho).
3. Em **Environment Variables**, coloque:
   - `VITE_SUPABASE_URL`: a Project URL do Supabase do Daxel;
   - `VITE_SUPABASE_PUBLISHABLE_KEY`: a chave publishable.
4. **Deploy**. O `vercel.json` já manda os endereços das lojas para a página do catálogo.

## Banco de dados

Tudo em `supabase/daxel.sql`:

- `lojas`: nome, endereço do catálogo, descrição, cor, WhatsApp, Instagram, idioma do catálogo e o caminho da logo.
- `membros`: o dono de cada loja. Como no Brixa, cada loja tem **uma pessoa só**, que mexe em tudo.
- `categorias` e `produtos`: cada um numa linha própria. As fotos não ficam no banco: só o caminho delas.
- Depósito de arquivos **catalogo** (Storage): logos e fotos, até 1 MB cada, na pasta de cada loja. Cada foto de produto tem uma versão grande (1200 px) e uma pequena (480 px, usada nas listas), já reduzidas no aparelho antes de enviar.
- `catalogo_publico(endereço)`: a única porta do catálogo público. Devolve só o que o cliente pode ver (nada de dono, e-mails ou dados internos). Loja suspensa sai do ar.
- Quem não tem loja ganha uma na hora ao criar a conta (cadastro livre).

## Organização do código

As camadas de dentro não conhecem as de fora: o domínio não sabe de tela nem de banco.

- `src/dominio/`: regras sem tela e sem banco (preço em centavos, endereço da loja, WhatsApp, busca).
- `src/casos-de-uso/`: as ações do painel (salvar produto e fotos, categorias, loja, perfil). Conferem os dados e devolvem `aplicar(R)`, que grava pelo repositório.
- `src/infra/`: o que fala com o mundo de fora: Supabase (`banco.js`, `auth.js`) e o preparo das imagens (`imagem.js`).
- `src/App.jsx` e `src/app/`: montam o painel (conta e loja abertas, aparência, menu, moldura).
- `src/telas/`: Início, Produtos, Categorias, Minha loja, Minha conta, Admin Plataforma.
- `src/componentes/`: peças reaproveitadas (ícones, avisos, folhas, link do catálogo).
- `src/catalogo/`: a página pública, separada do painel (não carrega nada dele) e com as próprias traduções.
- `exemplo/`: o modo de exemplo (troca o banco por dados guardados no navegador).
- Traduções do painel em inglês: `src/traducoes/en.js`.

Regra: telas e componentes nunca importam `src/infra/` nem gravam direto; tudo passa por `src/casos-de-uso/`.

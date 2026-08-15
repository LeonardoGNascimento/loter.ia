# loter.ia

App full stack (Next.js 15) que mostra a frequência das dezenas da Lotofácil,
Mega-Sena, Quina, Lotomania, Dupla Sena, Dia de Sorte e Timemania nos últimos
concursos, com dados oficiais da API da Caixa. Acesso protegido por uma senha
única compartilhada (quem tem a senha, entra).

> Sorteios são independentes: frequência passada não altera a chance real de
> nenhuma dezena. Use como curiosidade estatística.

## Deploy com Dokploy

1. No Dokploy, crie uma **Application** (não Compose) e aponte para o repositório
   (GitHub/Git). Branch: `main`.
2. Em **Build Type**, escolha **Dockerfile** (caminho padrão `./Dockerfile`).
3. Em **Environment**, adicione:
   - `AUTH_SECRET` — gere com `openssl rand -hex 32`
   - `APP_PASSWORD` — a senha de acesso
4. Em **Domains**, adicione seu domínio apontando para a porta **3000**
   (HTTPS automático via Let's Encrypt).
5. Deploy. O healthcheck do Dockerfile avisa o Dokploy quando o app está no ar.

Não precisa de banco nem volume — o app é stateless.

## Deploy na VPS (Docker manual)

Pré-requisito: Docker + Docker Compose na VPS.

```bash
# 1. copie o projeto para a VPS (git clone ou scp)

# 2. crie o .env a partir do exemplo
cp .env.example .env

# 3. edite o .env:
#    AUTH_SECRET   -> gere com: openssl rand -hex 32
#    APP_PASSWORD  -> a senha que você vai passar para as pessoas
#    APP_PORT      -> porta pública (opcional, default 3000)
nano .env

# 4. suba
docker compose up -d --build

# logs
docker compose logs -f app
```

O app fica em `http://SEU_IP:3000` (ou `APP_PORT`). Sem banco de dados — não há
nada para persistir: resultados vêm da API da Caixa com cache e o acesso é por
senha única.

Para expor com HTTPS, coloque um reverse proxy (nginx/caddy/traefik) na frente
apontando para `APP_PORT`.

### Atualizar versão

```bash
git pull
docker compose up -d --build
```

### Trocar a senha de acesso

Edite `APP_PASSWORD` no `.env` e rode `docker compose up -d`. Sessões antigas
continuam válidas até expirarem (7 dias); para derrubar todo mundo na hora,
troque também o `AUTH_SECRET`.

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `AUTH_SECRET` | sim | Segredo dos tokens de sessão (JWT) |
| `APP_PASSWORD` | sim | Senha única de acesso ao app |
| `APP_PORT` | não | Porta pública do app (default `3000`) |

## Desenvolvimento local

```bash
npm install
# .env.local com AUTH_SECRET e APP_PASSWORD
npm run dev
```

## Rotas

- `GET /api/stats/{jogo}?count=10` — frequência, %, atraso por dezena (auth obrigatória)
- `POST /api/auth/login` — envia `{ "password": "..." }`, cria sessão
- `POST /api/auth/logout` — encerra sessão
- `/login` — tela de senha
- `/` — dashboard (protegido por middleware)

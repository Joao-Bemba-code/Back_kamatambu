# Segurança — acções recomendadas

## O que foi corrigido no código

- **Rotas de utilizadores estavam públicas**
  - `GET /auth/users`, `PUT /auth/users/:id` e `PUT /auth/users/:id/senha`
    passaram a exigir `Authorization` + perfil de administrador.
- **Registo dava acesso imediato**
  - `/auth/register` criava a conta como `pendente`, mas devolvia um token com
    `tipo: pedagogico`. Agora não devolve token nenhum: a conta fica à espera de
    aprovação de um administrador.
- **Token de recuperação exposto**
  - `/auth/recuperar_senha` devolvia o `resetToken` na resposta HTTP e revelava
    se o email existia. Agora devolve sempre uma mensagem genérica e nunca o
    token. (Falta integrar envio por email.)
- **Força bruta**
  - Login, registo e recuperação de senha têm limite de tentativas por IP.
- **JWT**
  - Deixou de existir o fallback `default_secret_key` em produção. Em produção
    o servidor recusa arrancar sem `SECRET`.
- **Cabeçalhos HTTP**
  - Adicionado `helmet`, removido `X-Powered-By` e `trust proxy`.
- **CORS**
  - Configurável por `CORS_ORIGINS`.
- **Limites de payload**
  - JSON reduzido de `50mb` para `10mb`.
- **Logs**
  - SQL deixa de ser impresso em produção.
- **Ficheiros de manutenção**
  - Scripts pontuais saíram da raiz para `scripts/manutencao/`.
  - `dump_sgfp.js` (continha password em texto simples) foi eliminado.
- **Rota `/test`** removida.

## O que tens de fazer fora do código (urgente)

1. **Rodar a password da base de dados.**
   A password que estava em `dump_sgfp.js` já esteve no Git. Mesmo apagando o
   ficheiro, ela continua no histórico. Gera uma nova password no TiDB/MySQL e
   actualiza o `.env`.

2. **Definir `SECRET` no `.env` de produção.**
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

3. **Definir `CORS_ORIGINS`** com o domínio do frontend:
   ```
   CORS_ORIGINS=https://o-teu-frontend.vercel.app
   ```

4. **Limpar o histórico do Git** (depois de rodar a password):
   ```bash
   git filter-repo --path dump_sgfp.js --invert-paths
   # ou, se não tiveres git-filter-repo:
   git filter-branch --force --index-filter \
     "git rm --cached --ignore-unmatch dump_sgfp.js" \
     --prune-empty --tag-name-filter cat -- --all
   git push origin --force --all
   git push origin --force --tags
   ```
   Avisa todos os colaboradores para voltarem a clonar o repositório.

5. **Nunca versionar `.env`.** Confirma que `.env` e `.env.*` estão no
   `.gitignore` (já está) e usa `.env.example` como modelo.

6. **Aprovar contas pendentes** em `Utilizadores` no dashboard: só depois de
   `tipo` deixar de ser `pendente` é que o login funciona.

7. **Credenciais que já foram expostas** (chat, prints, commits) devem ser
   consideradas comprometidas. Neste caso concreto:
   - A password do TiDB Cloud foi colada em conversa e chegou a estar num
     `.env` local. **Roda essa password no painel do TiDB Cloud** (Reset
     Password) e remove os dados da cloud do `.env` se não os estiveres a usar.
   - O desenvolvimento local usa agora uma instância MariaDB própria em
     `127.0.0.1:3307`, sem credenciais da cloud (ver `README-BASE-DADOS.md`).


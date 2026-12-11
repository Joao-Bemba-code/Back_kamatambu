# Base de dados — como preparar (local)

Este projeto usa uma **instância MariaDB local e própria**, criada nesta máquina
sem precisar de root. Nada de credenciais da cloud fica guardado no repositório.

## Onde fica

```
~/.local/share/kamatambu-mariadb/
├── data/      <- ficheiros da base de dados
└── run/       <- socket, pid e logs
```

Escuta apenas em `127.0.0.1:3307` (não é acessível de fora).

## Comandos do dia a dia

```bash
npm run db:local:start   # liga a base de dados local
npm run db:local:stop    # desliga
npm run db:setup         # cria BD + tabelas + contas (primeira vez)
npm run start:local      # liga a BD e arranca a API (recomendado)
npm start                # arranca a API com node (a BD ja tem de estar ligada)
npm run start:prod       # idem, forçando NODE_ENV=production
```

> Se aparecer `ECONNREFUSED 127.0.0.1:3307`, a base de dados local está
> desligada. Corre `npm run db:local:start` ou usa logo `npm run start:local`.

> Em produção usa-se **`node index.js`** (`npm start`), não `nodemon`.
> O `npm run dev` (nodemon) é só para desenvolvimento.

> A base de dados local **não arranca sozinha** quando ligas o computador.
> Corre `npm run db:local:start` antes de trabalhar.

## Contas criadas por `db:setup`

| Perfil | Email | Password inicial |
| --- | --- | --- |
| Admin | `admin@kamatambu.ao` | `Admin@2026` |
| Pedagógico | `pedagogico@kamatambu.ao` | `Pedagogico@2026` |
| Formador | `formador@kamatambu.ao` | `Formador@2026` |

Podes escolher outras antes de criar:

```bash
ADMIN_EMAIL=eu@exemplo.com ADMIN_PASSWORD=OutraSenha123 npm run db:seed
```

Muda as palavras-passe depois do primeiro login.

## `.env`

O `.env` é **local** e está no `.gitignore`. Nunca o envies para o Git nem o
mostres em prints/chat. Usa o `.env.example` como modelo.

Conteúdo típico do `.env` local:

```env
PORT=8090
NODE_ENV=development

Name_database=sgfp
User_database=sgfp
Pass_database=<password-local-gerada>
Host_database=127.0.0.1
DB_Port=3307
Lang_database=mysql
DB_SSL=false
CA_path=

SECRET=<segredo-longo-aleatorio>
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
BASE_URL=http://localhost:8090
```

## E se quiseres usar TiDB Cloud?

1. Põe os dados da cloud no `.env` (`Host_database`, `User_database`,
   `Pass_database`, `DB_Port=4000`).
2. Define `DB_SSL=true`.
3. Autoriza o teu IP na **IP Access List** do cluster.
4. Corre `npm run db:setup`.

Nunca deixes credenciais reais da cloud dentro de ficheiros versionados.

## Segurança

- Se uma password de base de dados foi alguma vez colada num chat, num print ou
  num commit, **roda-a** (Reset Password no painel do fornecedor).
- O antigo `dump_sgfp.js` tinha uma password em texto simples e foi eliminado;
  vê o `README-SEGURANCA.md`.

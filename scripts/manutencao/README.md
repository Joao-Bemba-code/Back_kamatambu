# Scripts de manutenção (NÃO executar em produção)

Estes ficheiros são scripts pontuais de migração/alteração da base de dados.
Foram retirados da raiz do projecto para não serem confundidos com o código
da aplicação nem expostos em deploys.

Regras:

- Não são carregados pelo servidor (`index.js` não os importa).
- Não devem ser publicados nem executados automaticamente.
- Só devem ser corridos manualmente, com cuidado, a partir da raiz do projecto:

```bash
node scripts/manutencao/nome-do-script.js
```

> **Importante:** o antigo `dump_sgfp.js` continha uma password de base de dados
> em texto simples e foi eliminado. Se essa password ainda estiver activa,
> **rota-a imediatamente** e limpa o histórico do Git (ver README-SEGURANCA.md).

var dotenv = require('dotenv');
dotenv.config({ path: __dirname + '/.env' });

var mysql = require('mysql2/promise');

// Adiciona a coluna mes_referencia a tabela Pagamentos.
// Cada mensalidade/cobranca passa a indicar o mes a que se refere
// (ex.: '2026-11'), permitindo registar varios meses do mesmo formando.
async function addMesReferenciaPagamentos() {
    var conn = await mysql.createConnection({
        host: process.env.Host_database,
        user: process.env.User_database,
        password: process.env.Pass_database,
        database: process.env.Name_database,
        port: parseInt(process.env.Port) || 4000,
        ssl: { rejectUnauthorized: false },
        connectTimeout: 60000
    });

    try {
        await conn.execute(`
            ALTER TABLE \`Pagamentos\`
            ADD COLUMN \`mes_referencia\` VARCHAR(7) NULL
        `);
        console.log("Coluna mes_referencia adicionada com sucesso!");
    } catch (error) {
        if (error.message.includes('Duplicate column')) {
            console.log("Coluna mes_referencia ja existe.");
        } else {
            throw error;
        }
    }

    try {
        await conn.execute(`
            CREATE INDEX \`idx_pagamentos_mes_referencia\`
            ON \`Pagamentos\` (\`aluno_id\`, \`mes_referencia\`)
        `);
        console.log("Indice idx_pagamentos_mes_referencia criado.");
    } catch (error) {
        if (error.message.includes('Duplicate key name')) {
            console.log("Indice idx_pagamentos_mes_referencia ja existe.");
        } else {
            console.log("Aviso ao criar indice:", error.message);
        }
    }

    await conn.end();
    console.log('Feito!');
}

addMesReferenciaPagamentos().catch(e => { console.error('Erro:', e.message); process.exit(1); });

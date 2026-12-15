// Cria a tabela de avaliações de satisfação usada pelas métricas do site.
var dotenv = require('dotenv');
dotenv.config({ path: __dirname + '/.env' });

var mysql = require('mysql2/promise');

async function createTable() {
    var conn = await mysql.createConnection({
        host: process.env.Host_database,
        user: process.env.User_database,
        password: process.env.Pass_database,
        database: process.env.Name_database,
        port: parseInt(process.env.DB_Port || process.env.DB_PORT || process.env.Port) || 4000,
        ssl: { rejectUnauthorized: false },
        connectTimeout: 60000
    });

    try {
        await conn.execute(`
            CREATE TABLE IF NOT EXISTS \`Avaliacoes\` (
                \`id\` INT AUTO_INCREMENT PRIMARY KEY,
                \`nota\` TINYINT NOT NULL,
                \`comentario\` TEXT NULL,
                \`createdAt\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                \`updatedAt\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);

        var [rows] = await conn.execute('SELECT COUNT(*) AS total FROM `Avaliacoes`');
        console.log('Tabela Avaliacoes pronta. Registos existentes:', rows[0].total);
    } finally {
        await conn.end();
    }
}

createTable().catch(function (err) {
    console.error('Erro ao criar tabela Avaliacoes:', err.message);
    process.exit(1);
});

var dotenv = require('dotenv');
dotenv.config({ path: __dirname + '/.env' });

var mysql = require('mysql2/promise');

// Adiciona a coluna curso_pretendido a tabela Inqueritos.
// Guarda o nome do curso longo que o estudante pretende fazer.
async function addCursoPretendidoInquerito() {
    var conn = await mysql.createConnection({
        host: process.env.Host_database,
        user: process.env.User_database,
        password: process.env.Pass_database,
        database: process.env.Name_database,
        port: parseInt(process.env.Port) || 3306,
        ssl: { rejectUnauthorized: false },
        connectTimeout: 60000
    });

    try {
        await conn.execute(`
            ALTER TABLE \`Inqueritos\`
            ADD COLUMN \`curso_pretendido\` VARCHAR(150) NULL
        `);
        console.log("Coluna curso_pretendido adicionada com sucesso!");
    } catch (error) {
        if (error.message.includes('Duplicate column')) {
            console.log("Coluna curso_pretendido ja existe.");
        } else {
            throw error;
        }
    }

    await conn.end();
    console.log('Feito!');
}

addCursoPretendidoInquerito().catch(e => { console.error('Erro:', e.message); process.exit(1); });

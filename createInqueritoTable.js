var dotenv = require('dotenv');
dotenv.config({ path: __dirname + '/.env' });

var mysql = require('mysql2/promise');

async function createTable() {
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
            CREATE TABLE IF NOT EXISTS \`Inqueritos\` (
                \`id\` INT AUTO_INCREMENT PRIMARY KEY,
                \`instituicao_ensino\` VARCHAR(200) NOT NULL,
                \`fase_academica\` ENUM('1_2_ano','3_4_ano','finalista','recem_licenciado') NOT NULL,
                \`aeupa_ib\` ENUM('sim','elegivel','nao_associado') NOT NULL,
                \`oficinas_emp\` TEXT NULL,
                \`oficinas_tec\` TEXT NULL,
                \`interesse_curso_longo\` ENUM('sim','talvez','nao') NOT NULL,
                \`area_preferida\` ENUM('admin_linguas','tecnica_industrial') NULL,
                \`horario_local\` ENUM('sabados_cacuaco','dias_uteis_poslaboral','campus') NOT NULL,
                \`nome\` VARCHAR(150) NULL,
                \`whatsapp\` VARCHAR(30) NULL,
                \`curso_universitario\` VARCHAR(150) NULL,
                \`createdAt\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                \`updatedAt\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
        console.log("Tabela Inqueritos criada/verificada com sucesso!");
    } catch (error) {
        console.error("Erro ao criar tabela:", error.message);
        throw error;
    }

    await conn.end();
    console.log("Feito!");
}

createTable().catch(e => { console.error('Erro:', e.message); process.exit(1); });

// Cria a base de dados (schema) definida em Name_database, se ainda nao existir.
//
// Uso:
//   node scripts/create-db.js
//
// Liga-se ao servidor SEM seleccionar base de dados e corre
//   CREATE DATABASE IF NOT EXISTS `<Name_database>`
// Depois disto podes correr `npm run db:migrate` e `npm run db:seed`.

require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const mysql = require("mysql2/promise");

async function main() {
    const nome = process.env.Name_database;
    if (!nome) {
        throw new Error("Name_database nao esta definido no .env");
    }

    const hostLocal = /^(localhost|127\.0\.0\.1|::1)$/i.test(process.env.Host_database || "");
    let usarSSL;
    if (process.env.DB_SSL === "true") usarSSL = true;
    else if (process.env.DB_SSL === "false") usarSSL = false;
    else usarSSL = !hostLocal;

    const conn = await mysql.createConnection({
        host: process.env.Host_database,
        port: parseInt(process.env.DB_Port || process.env.DB_PORT || process.env.Port || "4000", 10),
        user: process.env.User_database,
        password: process.env.Pass_database,
        ...(usarSSL ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: false } } : {}),
        connectTimeout: 60000
    });

    // Identificador seguro entre backticks (nomes simples: letras, numeros, _).
    if (!/^[A-Za-z0-9_]+$/.test(nome)) {
        throw new Error("Name_database contem caracteres invalidos: " + nome);
    }

    await conn.query(
        "CREATE DATABASE IF NOT EXISTS `" + nome + "` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci"
    );
    console.log("Base de dados pronta: " + nome);

    const [linhas] = await conn.query(
        "SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?",
        [nome]
    );
    console.log(linhas.length ? "Confirmado: a base de dados existe." : "Aviso: nao consegui confirmar a base de dados.");

    await conn.end();
}

main().catch((e) => {
    const msg = String(e && e.message ? e.message : e);
    const ip = (msg.match(/@'([^']+)'/) || [])[1];
    console.error("Falhou:", msg);
    if (/ER_ACCESS_DENIED_ERROR|Access denied/i.test(msg)) {
        console.error("\n======================================================");
        console.error("A base de dados recusou a ligacao (Access denied).");
        console.error("Confirma a password e se o teu IP esta autorizado na");
        console.error("IP Access List do TiDB Cloud.");
        if (ip) console.error("\nO teu IP neste momento e: " + ip);
        console.error("======================================================\n");
    }
    process.exit(1);
});

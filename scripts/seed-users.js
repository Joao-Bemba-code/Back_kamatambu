// Cria/actualiza as contas iniciais do sistema.
//
// Uso (a partir da raiz do projecto):
//   node scripts/seed-users.js
//
// Podes personalizar com variáveis de ambiente:
//   ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NOME
//   PEDAGOGICO_EMAIL, PEDAGOGICO_PASSWORD, PEDAGOGICO_NOME
//   FORMADOR_EMAIL, FORMADOR_PASSWORD, FORMADOR_NOME
//
// O script é idempotente: se o email já existir, actualiza o nome, o tipo,
// eAdmin e a senha para os valores definidos aqui.

require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const bcrypt = require("bcryptjs");
const { sequelize } = require("../config/index.js");
const { Users } = require("../models/Users.js");

const CONTAS = [
    {
        Nome: process.env.ADMIN_NOME || "Administrador Kamatambu",
        Email: (process.env.ADMIN_EMAIL || "admin@kamatambu.ao").toLowerCase(),
        Senha: process.env.ADMIN_PASSWORD || "Admin@2026",
        tipo: "admin",
        eAdmin: true
    },
    {
        Nome: process.env.PEDAGOGICO_NOME || "Coordenação Pedagógica",
        Email: (process.env.PEDAGOGICO_EMAIL || "pedagogico@kamatambu.ao").toLowerCase(),
        Senha: process.env.PEDAGOGICO_PASSWORD || "Pedagogico@2026",
        tipo: "pedagogico",
        eAdmin: false
    },
    {
        Nome: process.env.FORMADOR_NOME || "Formador Demo",
        Email: (process.env.FORMADOR_EMAIL || "formador@kamatambu.ao").toLowerCase(),
        Senha: process.env.FORMADOR_PASSWORD || "Formador@2026",
        tipo: "formador",
        eAdmin: false
    }
];

async function main() {
    // Garante que a tabela Users existe (sem apagar dados).
    await Users.sync();

    for (const conta of CONTAS) {
        const existente = await Users.findOne({ where: { Email: conta.Email } });
        const hash = await bcrypt.hash(conta.Senha, await bcrypt.genSalt(10));

        if (existente) {
            await existente.update({
                Nome: conta.Nome,
                Senha: hash,
                tipo: conta.tipo,
                eAdmin: conta.eAdmin
            });
            console.log(`ACTUALIZADO  ${conta.Email}  (${conta.tipo})`);
        } else {
            await Users.create({
                Nome: conta.Nome,
                Email: conta.Email,
                Senha: hash,
                tipo: conta.tipo,
                eAdmin: conta.eAdmin
            });
            console.log(`CRIADO       ${conta.Email}  (${conta.tipo})`);
        }
    }

    console.log("\nContas prontas:");
    for (const conta of CONTAS) {
        console.log(`  ${conta.tipo.padEnd(12)} ${conta.Email}  /  ${conta.Senha}`);
    }
    console.log("\nMuda as palavras-passe depois do primeiro login.\n");

    await sequelize.close();
}

function explicarErroLigacao(erro) {
    var msg = String(erro && erro.message ? erro.message : erro);
    var ip = (msg.match(/@'([^']+)'/) || [])[1];
    if (/ER_ACCESS_DENIED_ERROR|Access denied/i.test(msg)) {
        console.error("\n======================================================");
        console.error("A base de dados recusou a ligação (Access denied).");
        console.error("Normalmente significa uma de duas coisas:");
        console.error("  1) O teu IP nao esta autorizado no TiDB Cloud (IP Access List).");
        console.error("  2) A password da base de dados esta errada/foi alterada.");
        if (ip) {
            console.error("\nO teu IP neste momento e: " + ip);
            console.error("Adiciona esse IP em:");
            console.error("  TiDB Cloud -> Cluster -> Network / IP Access List");
            console.error("  (para desenvolvimento podes usar 0.0.0.0/0)");
        }
        console.error("======================================================\n");
    } else if (/ETIMEDOUT|ECONNREFUSED|ENOTFOUND|EHOSTUNREACH/i.test(msg)) {
        console.error("\nNao consegui chegar ao servidor da base de dados.");
        console.error("Verifica o Host_database/DB_Port e a ligacao a Internet.\n");
    }
}

main().catch(async (erro) => {
    console.error("Falhou:", erro.message);
    explicarErroLigacao(erro);
    try { await sequelize.close(); } catch (_) {}
    process.exit(1);
});

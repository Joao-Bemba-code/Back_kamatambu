// Migracao completa da base de dados.
//
// Cria todas as tabelas dos modelos que ainda nao existem, acrescenta colunas
// em falta nas tabelas antigas e corrige os UUID do inquerito.
// Nao apaga nem altera dados existentes. Pode ser corrida varias vezes.
//
// Corre sozinha quando a API arranca (index.js). Tambem pode ser corrida
// a mao, a partir da pasta Back_kamatambu:
//   node migrations.js        ou        npm run db:migrate

require("dotenv").config({ path: require("path").join(__dirname, ".env") });

const crypto = require("crypto");
const { sequelize } = require("./config/index.js");
require("./models/index.js"); // regista todos os modelos no sequelize

async function migrar() {
    const qi = sequelize.getQueryInterface();

    // 1) Cria as tabelas que faltam. sync() nunca apaga nem altera dados.
    await sequelize.sync();

    // 2) Acrescenta colunas em falta nas tabelas que ja existiam.
    for (const modelo of Object.values(sequelize.models)) {
        const tabela = modelo.getTableName();
        let colunas;
        try {
            colunas = await qi.describeTable(tabela);
        } catch (e) {
            continue;
        }

        for (const [nome, attr] of Object.entries(modelo.rawAttributes)) {
            const campo = attr.field || nome;
            if (colunas[campo] || attr.autoIncrement) continue;

            await qi.addColumn(tabela, campo, {
                type: attr.type,
                allowNull: attr.allowNull !== false,
                defaultValue: attr.defaultValue,
                unique: attr.unique,
                primaryKey: attr.primaryKey
            });
            console.log(`Coluna ${tabela}.${campo} criada.`);
        }
    }

    // 3) Respostas antigas do inquerito sem uuid.
    const [semUuid] = await sequelize.query("SELECT id FROM Inqueritos WHERE uuid IS NULL");
    for (const linha of semUuid) {
        await sequelize.query("UPDATE Inqueritos SET uuid = ? WHERE id = ?", {
            replacements: [crypto.randomUUID(), linha.id]
        });
    }
    if (semUuid.length) console.log("Respostas sem uuid preenchidas:", semUuid.length);

    // 4) Indice unico do uuid do inquerito.
    try {
        await sequelize.query("CREATE UNIQUE INDEX inqueritos_uuid_unico ON Inqueritos (uuid)");
        console.log("Indice unico uuid criado.");
    } catch (e) {
        // Ja existe.
    }

    console.log("Migracoes verificadas.");
}

module.exports = { migrar };

// Execucao direta: node migrations.js
if (require.main === module) {
    migrar()
        .then(async () => {
            console.log("MIGRACAO_OK");
            await sequelize.close();
        })
        .catch(async (e) => {
            console.error("Falhou:", e.message);
            const msg = String(e && e.message ? e.message : e);
            const ip = (msg.match(/@'([^']+)'/) || [])[1];
            if (/ER_ACCESS_DENIED_ERROR|Access denied/i.test(msg)) {
                console.error("\nA base de dados recusou a ligacao. Confirma a password");
                console.error("e, no TiDB Cloud, se o teu IP esta autorizado." + (ip ? " IP: " + ip : ""));
            } else if (/EHOSTUNREACH|ETIMEDOUT|ECONNREFUSED|ENOTFOUND/i.test(msg)) {
                console.error("\nNao consegui chegar ao servidor da base de dados.");
                console.error("Verifica Host_database e DB_Port no .env.");
            }
            try { await sequelize.close(); } catch (_) {}
            process.exit(1);
        });
}

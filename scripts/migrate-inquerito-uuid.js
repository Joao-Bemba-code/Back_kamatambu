// Cria a tabela InqueritoLinks e as colunas UUID na tabela Inqueritos.
// Pode ser corrido varias vezes sem estragar nada.
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const crypto = require("crypto");
const { sequelize } = require("../config/index.js");
const { DataTypes } = require("sequelize");

async function main() {
    const qi = sequelize.getQueryInterface();

    const tabelas = await qi.showAllTables();
    const nomes = tabelas.map((t) => (typeof t === "string" ? t : t.tableName));

    if (!nomes.includes("InqueritoLinks")) {
        await qi.createTable("InqueritoLinks", {
            uuid: { type: DataTypes.STRING(36), primaryKey: true, allowNull: false },
            nome: { type: DataTypes.STRING(120), allowNull: true },
            createdAt: { type: DataTypes.DATE, allowNull: false },
            updatedAt: { type: DataTypes.DATE, allowNull: false }
        });
        console.log("Tabela InqueritoLinks criada.");
    } else {
        console.log("Tabela InqueritoLinks ja existe.");
    }

    const colunas = await qi.describeTable("Inqueritos");

    if (!colunas.uuid) {
        await qi.addColumn("Inqueritos", "uuid", { type: DataTypes.STRING(36), allowNull: true });
        console.log("Coluna Inqueritos.uuid criada.");
    }
    if (!colunas.link_uuid) {
        await qi.addColumn("Inqueritos", "link_uuid", { type: DataTypes.STRING(36), allowNull: true });
        console.log("Coluna Inqueritos.link_uuid criada.");
    }

    const [semUuid] = await sequelize.query("SELECT id FROM Inqueritos WHERE uuid IS NULL");
    for (const linha of semUuid) {
        await sequelize.query("UPDATE Inqueritos SET uuid = ? WHERE id = ?", {
            replacements: [crypto.randomUUID(), linha.id]
        });
    }
    console.log("Respostas sem uuid preenchidas:", semUuid.length);

    // Indice unico, se ainda nao existir.
    try {
        await sequelize.query("CREATE UNIQUE INDEX inqueritos_uuid_unico ON Inqueritos (uuid)");
        console.log("Indice unico uuid criado.");
    } catch (e) {
        console.log("Indice uuid ja existe.");
    }

    console.log("MIGRACAO_OK");
    await sequelize.close();
}

main().catch((e) => {
    console.error("Falhou:", e.message);
    process.exit(1);
});

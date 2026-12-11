// Cria a tabela Programas (programas de formação).
// Pode ser corrido varias vezes sem estragar nada.
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const { sequelize } = require("../config/index.js");
const { DataTypes } = require("sequelize");

async function main() {
    const qi = sequelize.getQueryInterface();

    const tabelas = await qi.showAllTables();
    const nomes = tabelas.map((t) => (typeof t === "string" ? t : t.tableName));

    if (nomes.includes("Programas")) {
        console.log("Tabela Programas ja existe.");

        const colunas = await qi.describeTable("Programas");
        if (!colunas.Estado) {
            await qi.addColumn("Programas", "Estado", {
                type: DataTypes.ENUM("pendente", "aprovado", "rejeitado"),
                allowNull: false,
                defaultValue: "pendente"
            });
            console.log("Coluna Estado criada.");
        }
        if (!colunas.Decidido_Por) {
            await qi.addColumn("Programas", "Decidido_Por", { type: DataTypes.STRING(150), allowNull: true });
        }
        if (!colunas.Decidido_Em) {
            await qi.addColumn("Programas", "Decidido_Em", { type: DataTypes.DATE, allowNull: true });
        }
        if (!colunas.Motivo) {
            await qi.addColumn("Programas", "Motivo", { type: DataTypes.TEXT, allowNull: true });
        }
        if (!colunas.Unidade) {
            await qi.addColumn("Programas", "Unidade", { type: DataTypes.STRING(150), allowNull: true });
            console.log("Coluna Unidade criada.");
        }
        if (!colunas.Emissao) {
            await qi.addColumn("Programas", "Emissao", { type: DataTypes.STRING(40), allowNull: true });
            console.log("Coluna Emissao criada.");
        }
    } else {
        await qi.createTable("Programas", {
            id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
            Codigo: { type: DataTypes.STRING(80), allowNull: true },
            Fase: { type: DataTypes.STRING(100), allowNull: true },
            Unidade: { type: DataTypes.STRING(150), allowNull: true },
            Emissao: { type: DataTypes.STRING(40), allowNull: true },
            Nome: { type: DataTypes.STRING(200), allowNull: false },
            Objetivo_Geral: { type: DataTypes.TEXT, allowNull: true },
            Categoria: { type: DataTypes.STRING(250), allowNull: true },
            Carga_Horaria: { type: DataTypes.STRING(60), allowNull: true },
            Vagas: { type: DataTypes.STRING(60), allowNull: true },
            Periodo: { type: DataTypes.STRING(200), allowNull: true },
            Horario: { type: DataTypes.STRING(80), allowNull: true },
            Local: { type: DataTypes.STRING(200), allowNull: true },
            Nota_Minima: { type: DataTypes.STRING(60), allowNull: true },
            Equipa: { type: DataTypes.STRING(250), allowNull: true },
            Modulos: { type: DataTypes.JSON, allowNull: true },
            Estado: { type: DataTypes.ENUM("pendente", "aprovado", "rejeitado"), allowNull: false, defaultValue: "pendente" },
            Decidido_Por: { type: DataTypes.STRING(150), allowNull: true },
            Decidido_Em: { type: DataTypes.DATE, allowNull: true },
            Motivo: { type: DataTypes.TEXT, allowNull: true },
            Criado_Por: { type: DataTypes.STRING(150), allowNull: true },
            Autor_Id: { type: DataTypes.INTEGER, allowNull: true },
            createdAt: { type: DataTypes.DATE, allowNull: false },
            updatedAt: { type: DataTypes.DATE, allowNull: false }
        });
        console.log("Tabela Programas criada.");
    }

    console.log("MIGRACAO_OK");
    await sequelize.close();
}

main().catch((e) => {
    console.error("Falhou:", e.message);
    var msg = String(e && e.message ? e.message : e);
    var ip = (msg.match(/@'([^']+)'/) || [])[1];
    if (/ER_ACCESS_DENIED_ERROR|Access denied/i.test(msg)) {
        console.error("\n======================================================");
        console.error("A base de dados recusou a ligacao (Access denied).");
        console.error("Confirma a password e, sobretudo, se o teu IP esta");
        console.error("autorizado na IP Access List do TiDB Cloud.");
        if (ip) {
            console.error("\nO teu IP neste momento e: " + ip);
        }
        console.error("======================================================\n");
    }
    process.exit(1);
});

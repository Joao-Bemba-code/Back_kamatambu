const { Sequelize, sequelize } = require("../config/index.js");

// Módulo Comercial — Submenu 02: Proposta (ficha UN03-COM-F02)
const ComercialProposta = sequelize.define("ComercialProposta", {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    Numero: { type: Sequelize.STRING(50), allowNull: true },
    Data: { type: Sequelize.DATEONLY, allowNull: true },
    Validade_Dias: { type: Sequelize.INTEGER, allowNull: true, defaultValue: 30 },
    Unidade_Executora: { type: Sequelize.STRING(60), allowNull: true },
    Estado: { type: Sequelize.STRING(80), allowNull: true, defaultValue: "SUBMETIDA AO CLIENTE" },
    Cliente: { type: Sequelize.STRING(250), allowNull: false },
    Cliente_Codigo: { type: Sequelize.STRING(40), allowNull: true },
    NIF: { type: Sequelize.STRING(60), allowNull: true },
    Interlocutor: { type: Sequelize.STRING(200), allowNull: true },
    Objeto: { type: Sequelize.TEXT, allowNull: true },
    Fases: { type: Sequelize.JSON, allowNull: true },
    Orcamento_Vinculado: { type: Sequelize.STRING(50), allowNull: true },
    Valor_Unitario: { type: Sequelize.DECIMAL(15, 2), allowNull: true, defaultValue: 0 },
    Valor_Global: { type: Sequelize.DECIMAL(15, 2), allowNull: true, defaultValue: 0 },
    Condicoes: { type: Sequelize.TEXT, allowNull: true },
    Elaborado_Por: { type: Sequelize.STRING(150), allowNull: true },
    Validado_Por: { type: Sequelize.STRING(150), allowNull: true },
    Aprovado_Por: { type: Sequelize.STRING(150), allowNull: true }
}, {
    timestamps: true,
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    tableName: "ComercialPropostas"
});

module.exports = ComercialProposta;

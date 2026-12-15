const { Sequelize, sequelize } = require("../config/index.js");

// Módulo Comercial — Submenu 06: Acompanhamento (ficha UN03-COM-F06)
const ComercialAcompanhamento = sequelize.define("ComercialAcompanhamento", {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    Dossier: { type: Sequelize.STRING(50), allowNull: true },
    Fatura_Ref: { type: Sequelize.STRING(60), allowNull: true },
    Encomenda_Ref: { type: Sequelize.STRING(60), allowNull: true },
    Cliente: { type: Sequelize.STRING(250), allowNull: false },
    Cliente_Codigo: { type: Sequelize.STRING(40), allowNull: true },
    Estado: { type: Sequelize.STRING(80), allowNull: true, defaultValue: "EM MONITORIZAÇÃO" },
    Data_Protocolo: { type: Sequelize.DATEONLY, allowNull: true },
    Ciclo_Dias: { type: Sequelize.INTEGER, allowNull: true, defaultValue: 120 },
    Diligencias: { type: Sequelize.JSON, allowNull: true },
    Satisfacao: { type: Sequelize.INTEGER, allowNull: true, defaultValue: 5 },
    Dias_Decorridos: { type: Sequelize.INTEGER, allowNull: true, defaultValue: 0 },
    Estado_Credito: { type: Sequelize.STRING(100), allowNull: true },
    Oportunidade_CrossSell: { type: Sequelize.STRING(200), allowNull: true },
    Gestor_Conta: { type: Sequelize.STRING(150), allowNull: true },
    Controlo_Cobranca: { type: Sequelize.STRING(150), allowNull: true },
    Supervisao: { type: Sequelize.STRING(150), allowNull: true }
}, {
    timestamps: true,
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    tableName: "ComercialAcompanhamentos"
});

module.exports = ComercialAcompanhamento;

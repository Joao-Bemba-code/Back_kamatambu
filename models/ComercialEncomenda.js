const { Sequelize, sequelize } = require("../config/index.js");

// Módulo Comercial — Submenu 04: Encomenda (ficha UN03-COM-F04)
const ComercialEncomenda = sequelize.define("ComercialEncomenda", {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    Numero: { type: Sequelize.STRING(50), allowNull: true },
    Orcamento_Ref: { type: Sequelize.STRING(60), allowNull: true },
    Data_Adjudicacao: { type: Sequelize.DATEONLY, allowNull: true },
    Estado: { type: Sequelize.STRING(80), allowNull: true, defaultValue: "ADJUDICADA / EM PRODUÇÃO" },
    Cliente: { type: Sequelize.STRING(250), allowNull: false },
    Cliente_Codigo: { type: Sequelize.STRING(40), allowNull: true },
    Nota_Cabimentacao: { type: Sequelize.STRING(80), allowNull: true },
    Data_Doc_Publico: { type: Sequelize.DATEONLY, allowNull: true },
    Requisicao_Contrato: { type: Sequelize.STRING(100), allowNull: true },
    Sinal_Valor: { type: Sequelize.DECIMAL(15, 2), allowNull: true, defaultValue: 0 },
    Data_Limite_Entrega: { type: Sequelize.DATEONLY, allowNull: true },
    Itens: { type: Sequelize.JSON, allowNull: true },
    Entregas: { type: Sequelize.JSON, allowNull: true },
    Registado_Por: { type: Sequelize.STRING(150), allowNull: true },
    Recebido_Por: { type: Sequelize.STRING(150), allowNull: true },
    Aprovado_Por: { type: Sequelize.STRING(150), allowNull: true }
}, {
    timestamps: true,
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    tableName: "ComercialEncomendas"
});

module.exports = ComercialEncomenda;

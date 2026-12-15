const { Sequelize, sequelize } = require("../config/index.js");

// Módulo Comercial — Submenu 03: Orçamento (ficha UN03-COM-F03)
const ComercialOrcamento = sequelize.define("ComercialOrcamento", {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    Numero: { type: Sequelize.STRING(50), allowNull: true },
    Proposta_Ref: { type: Sequelize.STRING(60), allowNull: true },
    Data: { type: Sequelize.DATEONLY, allowNull: true },
    Estado: { type: Sequelize.STRING(80), allowNull: true, defaultValue: "APROVADO PARA ENVIO" },
    Cliente: { type: Sequelize.STRING(250), allowNull: false },
    Cliente_Codigo: { type: Sequelize.STRING(40), allowNull: true },
    NIF: { type: Sequelize.STRING(60), allowNull: true },
    Moeda: { type: Sequelize.STRING(30), allowNull: true, defaultValue: "Kwanza (AOA / Kz)" },
    Unidade_Custo: { type: Sequelize.STRING(150), allowNull: true },
    Validade: { type: Sequelize.DATEONLY, allowNull: true },
    Comercial: { type: Sequelize.STRING(150), allowNull: true },
    Itens: { type: Sequelize.JSON, allowNull: true },
    Custo_Estimado: { type: Sequelize.DECIMAL(15, 2), allowNull: true, defaultValue: 0 },
    Margem_Projetada: { type: Sequelize.STRING(50), allowNull: true },
    Alerta: { type: Sequelize.STRING(250), allowNull: true },
    Observacoes: { type: Sequelize.TEXT, allowNull: true },
    Desconto_Percentual: { type: Sequelize.DECIMAL(6, 2), allowNull: true, defaultValue: 0 },
    IVA_Percentual: { type: Sequelize.DECIMAL(6, 2), allowNull: true, defaultValue: 0 },
    Subtotal: { type: Sequelize.DECIMAL(15, 2), allowNull: true, defaultValue: 0 },
    IVA: { type: Sequelize.DECIMAL(15, 2), allowNull: true, defaultValue: 0 },
    Total: { type: Sequelize.DECIMAL(15, 2), allowNull: true, defaultValue: 0 },
    Elaborado_Por: { type: Sequelize.STRING(150), allowNull: true },
    Conferido_Por: { type: Sequelize.STRING(150), allowNull: true },
    Autorizado_Por: { type: Sequelize.STRING(150), allowNull: true }
}, {
    timestamps: true,
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    tableName: "ComercialOrcamentos"
});

module.exports = ComercialOrcamento;

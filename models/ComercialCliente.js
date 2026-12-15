const { Sequelize, sequelize } = require("../config/index.js");

// Módulo Comercial — Submenu 01: Cliente (ficha UN03-COM-F01)
const ComercialCliente = sequelize.define("ComercialCliente", {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    Codigo: { type: Sequelize.STRING(40), allowNull: true },
    Data_Abertura: { type: Sequelize.DATEONLY, allowNull: true },
    Gestor_Conta: { type: Sequelize.STRING(150), allowNull: true },
    Estado: { type: Sequelize.STRING(60), allowNull: true, defaultValue: "ATIVO / HOMOLOGADO" },
    Razo_Social: { type: Sequelize.STRING(250), allowNull: false },
    NIF: { type: Sequelize.STRING(60), allowNull: true },
    Natureza_Juridica: { type: Sequelize.STRING(250), allowNull: true },
    Codigo_SIGFE: { type: Sequelize.STRING(100), allowNull: true },
    Endereco: { type: Sequelize.STRING(300), allowNull: true },
    Telefone: { type: Sequelize.STRING(100), allowNull: true },
    Email: { type: Sequelize.STRING(150), allowNull: true },
    Pontos_Focais: { type: Sequelize.JSON, allowNull: true },
    Plafond_Credito: { type: Sequelize.DECIMAL(15, 2), allowNull: true, defaultValue: 0 },
    Prazo_Liquidacao: { type: Sequelize.STRING(100), allowNull: true },
    Modalidade_Preferencial: { type: Sequelize.STRING(150), allowNull: true },
    Unidades_Habilitadas: { type: Sequelize.STRING(150), allowNull: true },
    Volume_Acumulado: { type: Sequelize.DECIMAL(15, 2), allowNull: true, defaultValue: 0 },
    Saldo_Aberto: { type: Sequelize.DECIMAL(15, 2), allowNull: true, defaultValue: 0 },
    Faturas_Vencidas: { type: Sequelize.INTEGER, allowNull: true, defaultValue: 0 },
    Ultima_Interacao: { type: Sequelize.DATEONLY, allowNull: true },
    Documentos: { type: Sequelize.JSON, allowNull: true }
}, {
    timestamps: true,
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    tableName: "ComercialClientes"
});

module.exports = ComercialCliente;

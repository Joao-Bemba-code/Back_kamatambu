const { Sequelize, sequelize } = require("../config/index.js");

// Módulo Comercial — Submenu 05: Faturação (ficha UN03-COM-F05)
const ComercialFaturacao = sequelize.define("ComercialFaturacao", {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    Numero: { type: Sequelize.STRING(60), allowNull: true },
    Encomenda_Ref: { type: Sequelize.STRING(60), allowNull: true },
    Guia: { type: Sequelize.STRING(60), allowNull: true },
    Estado: { type: Sequelize.STRING(80), allowNull: true, defaultValue: "PROTOCOLADA NO CLIENTE" },
    Entidade: { type: Sequelize.STRING(250), allowNull: false },
    Cliente_Codigo: { type: Sequelize.STRING(40), allowNull: true },
    NIF: { type: Sequelize.STRING(60), allowNull: true },
    Data_Emissao: { type: Sequelize.DATEONLY, allowNull: true },
    Data_Protocolo: { type: Sequelize.DATEONLY, allowNull: true },
    Referencia_Cabimentacao: { type: Sequelize.STRING(150), allowNull: true },
    Previsao_Pagamento: { type: Sequelize.DATEONLY, allowNull: true },
    Certificacao_AGT: { type: Sequelize.STRING(100), allowNull: true },
    Itens: { type: Sequelize.JSON, allowNull: true },
    Total: { type: Sequelize.DECIMAL(15, 2), allowNull: true, defaultValue: 0 },
    Sinal_Pago: { type: Sequelize.DECIMAL(15, 2), allowNull: true, defaultValue: 0 },
    Saldo: { type: Sequelize.DECIMAL(15, 2), allowNull: true, defaultValue: 0 },
    Recibo_Ref: { type: Sequelize.STRING(60), allowNull: true },
    Recem_Nome: { type: Sequelize.STRING(150), allowNull: true },
    Recem_BI: { type: Sequelize.STRING(80), allowNull: true },
    Emitido_Por: { type: Sequelize.STRING(150), allowNull: true },
    Conferido_Por: { type: Sequelize.STRING(150), allowNull: true },
    Visto_Por: { type: Sequelize.STRING(150), allowNull: true }
}, {
    timestamps: true,
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    tableName: "ComercialFaturacoes"
});

module.exports = ComercialFaturacao;

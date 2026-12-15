const { Sequelize, sequelize } = require("../config/index.js");

// Pré-inscrição feita na página inicial do site.
// O admin e o pedagógico veem os pedidos no dashboard.
const PreInscricao = sequelize.define("PreInscricao", {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    uuid: {
        type: Sequelize.STRING(36),
        allowNull: true,
        unique: true
    },
    nome: {
        type: Sequelize.STRING(150),
        allowNull: false,
        validate: { notEmpty: { msg: "O nome é obrigatório" } }
    },
    whatsapp: {
        type: Sequelize.STRING(30),
        allowNull: false,
        validate: { notEmpty: { msg: "O WhatsApp é obrigatório" } }
    },
    email: {
        type: Sequelize.STRING(150),
        allowNull: true
    },
    curso_pretendido: {
        type: Sequelize.STRING(150),
        allowNull: false,
        validate: { notEmpty: { msg: "O curso pretendido é obrigatório" } }
    },
    observacao: {
        type: Sequelize.TEXT,
        allowNull: true
    },
    estado: {
        type: Sequelize.ENUM("novo", "contactado", "inscrito", "cancelado"),
        allowNull: false,
        defaultValue: "novo"
    }
}, {
    timestamps: true,
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    tableName: "PreInscricoes"
});

module.exports = PreInscricao;

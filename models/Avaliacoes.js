const { Sequelize, sequelize } = require("../config/index.js");

// Avaliações de satisfação submetidas pelo site institucional (escala 1 a 5).
const Avaliacoes = sequelize.define("Avaliacoes", {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    nota: {
        type: Sequelize.INTEGER,
        allowNull: false,
        validate: { min: 1, max: 5 }
    },
    comentario: {
        type: Sequelize.TEXT,
        allowNull: true
    }
}, {
    timestamps: true,
    createdAt: 'createdAt',
    updatedAt: 'updatedAt',
    tableName: 'Avaliacoes'
});

module.exports = Avaliacoes;

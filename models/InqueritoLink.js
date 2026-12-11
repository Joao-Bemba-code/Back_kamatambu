const { Sequelize, sequelize } = require("../config/index.js");

// Link de partilha do inquérito. Cada link tem um UUID próprio,
// para o admin poder provar de onde veio cada resposta.
const InqueritoLink = sequelize.define("InqueritoLink", {
    uuid: {
        type: Sequelize.STRING(36),
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4
    },
    nome: {
        type: Sequelize.STRING(120),
        allowNull: true
    }
}, {
    timestamps: true,
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    tableName: "InqueritoLinks"
});

module.exports = InqueritoLink;

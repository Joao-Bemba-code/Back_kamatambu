const { Sequelize, sequelize } = require("../config/index.js");

// Cada pessoa que abre um link de partilha do inquérito.
// Um registo por aparelho e por link (não conta a mesma pessoa duas vezes).
const InqueritoAcesso = sequelize.define("InqueritoAcesso", {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    link_uuid: {
        type: Sequelize.STRING(36),
        allowNull: false
    },
    dispositivo: {
        type: Sequelize.STRING(64),
        allowNull: false
    }
}, {
    timestamps: true,
    updatedAt: false,
    tableName: "InqueritoAcessos",
    indexes: [
        { unique: true, fields: ["link_uuid", "dispositivo"] }
    ]
});

module.exports = InqueritoAcesso;

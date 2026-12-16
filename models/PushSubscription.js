const { Sequelize, sequelize } = require("../config/index.js");

// Subscricao de notificacoes no aparelho (Web Push) de um utilizador do painel.
// Cada subscricao guarda o endpoint do navegador e as chaves de cifra.
const PushSubscription = sequelize.define("PushSubscription", {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    user_id: {
        type: Sequelize.INTEGER,
        allowNull: false
    },
    endpoint_hash: {
        type: Sequelize.STRING(64),
        allowNull: false,
        unique: true
    },
    endpoint: {
        type: Sequelize.TEXT,
        allowNull: false
    },
    p256dh: {
        type: Sequelize.TEXT,
        allowNull: false
    },
    auth: {
        type: Sequelize.TEXT,
        allowNull: false
    }
}, {
    timestamps: true,
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    tableName: "PushSubscriptions"
});

module.exports = PushSubscription;

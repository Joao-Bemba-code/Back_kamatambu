const { Sequelize, sequelize } = require("../config/index.js");

// Programa de formação criado pelos formadores.
// Os módulos ficam numa lista JSON dentro do próprio programa.
// O programa fica pendente até o admin ou o pedagógico aprovar.
const Programa = sequelize.define("Programa", {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    Codigo: {
        type: Sequelize.STRING(80),
        allowNull: true
    },
    Fase: {
        type: Sequelize.STRING(100),
        allowNull: true
    },
    Unidade: {
        type: Sequelize.STRING(150),
        allowNull: true
    },
    Emissao: {
        type: Sequelize.STRING(40),
        allowNull: true
    },
    Nome: {
        type: Sequelize.STRING(200),
        allowNull: false
    },
    Objetivo_Geral: {
        type: Sequelize.TEXT,
        allowNull: true
    },
    Categoria: {
        type: Sequelize.STRING(250),
        allowNull: true
    },
    Carga_Horaria: {
        type: Sequelize.STRING(60),
        allowNull: true
    },
    Vagas: {
        type: Sequelize.STRING(60),
        allowNull: true
    },
    Periodo: {
        type: Sequelize.STRING(200),
        allowNull: true
    },
    Horario: {
        type: Sequelize.STRING(80),
        allowNull: true
    },
    Local: {
        type: Sequelize.STRING(200),
        allowNull: true
    },
    Nota_Minima: {
        type: Sequelize.STRING(60),
        allowNull: true
    },
    Equipa: {
        type: Sequelize.STRING(250),
        allowNull: true
    },
    Modulos: {
        type: Sequelize.JSON,
        allowNull: true
    },
    Estado: {
        type: Sequelize.ENUM('pendente', 'aprovado', 'rejeitado'),
        allowNull: false,
        defaultValue: 'pendente'
    },
    Decidido_Por: {
        type: Sequelize.STRING(150),
        allowNull: true
    },
    Decidido_Em: {
        type: Sequelize.DATE,
        allowNull: true
    },
    Motivo: {
        type: Sequelize.TEXT,
        allowNull: true
    },
    Criado_Por: {
        type: Sequelize.STRING(150),
        allowNull: true
    },
    Autor_Id: {
        type: Sequelize.INTEGER,
        allowNull: true
    }
}, {
    timestamps: true,
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    tableName: "Programas"
});

module.exports = Programa;

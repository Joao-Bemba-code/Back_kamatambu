const { Sequelize, sequelize } = require("../config/index.js");

const Inquerito = sequelize.define("Inquerito", {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    uuid: {
        type: Sequelize.STRING(36),
        allowNull: true,
        unique: true,
        defaultValue: Sequelize.UUIDV4
    },
    // UUID do link de partilha por onde a pessoa respondeu.
    link_uuid: {
        type: Sequelize.STRING(36),
        allowNull: true
    },
    instituicao_ensino: {
        type: Sequelize.STRING(200),
        allowNull: false,
        validate: { notEmpty: { msg: "A instituição de ensino é obrigatória" } }
    },
    // Nível de ensino: superior ou médio.
    nivel_academico: {
        type: Sequelize.ENUM("superior", "medio"),
        allowNull: true
    },
    fase_academica: {
        type: Sequelize.ENUM("1_2_ano", "3_4_ano", "finalista", "recem_licenciado", "10_classe", "11_classe", "12_classe", "13_classe"),
        allowNull: false
    },
    aeupa_ib: {
        type: Sequelize.ENUM("sim", "elegivel", "nao_associado"),
        allowNull: false
    },
    oficinas_emp: {
        type: Sequelize.TEXT,
        allowNull: true
    },
    oficinas_tec: {
        type: Sequelize.TEXT,
        allowNull: true
    },
    interesse_curso_longo: {
        type: Sequelize.ENUM("sim", "talvez", "nao"),
        allowNull: false
    },
    area_preferida: {
        type: Sequelize.ENUM("admin_linguas", "tecnica_industrial"),
        allowNull: true
    },
    curso_pretendido: {
        // Pode ter varios cursos separados por virgula.
        type: Sequelize.STRING(500),
        allowNull: true
    },
    horario_local: {
        type: Sequelize.ENUM("sabados_cacuaco", "dias_uteis_poslaboral", "campus"),
        allowNull: false
    },
    nome: {
        type: Sequelize.STRING(150),
        allowNull: true
    },
    whatsapp: {
        type: Sequelize.STRING(30),
        allowNull: true
    },
    curso_universitario: {
        type: Sequelize.STRING(150),
        allowNull: true
    }
}, {
    timestamps: true,
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    tableName: "Inqueritos"
});

module.exports = Inquerito;

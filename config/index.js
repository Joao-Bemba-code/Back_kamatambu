var dotenv = require('dotenv');
var path = require('path');
dotenv.config({ path: path.join(__dirname, '..', '.env') });

var {Name_database, User_database, Pass_database, Host_database, Lang_database, CA_path} = process.env;

// Usa DB_Port para a porta da base de dados. A variavel PORT do sistema pode
// apontar para a porta web e nao para a base de dados.
var Port = process.env.DB_Port || process.env.DB_PORT || process.env.Port;

var Sequelize = require('sequelize');

var sequelize = new Sequelize(Name_database, User_database, Pass_database, {
    host: Host_database,
    dialect: Lang_database,
    port: Port ? parseInt(Port) : 4000,
    dialectOptions: {
        ssl: {
            minVersion: 'TLSv1.2',
            rejectUnauthorized: false,
            ...(CA_path && CA_path !== '<CA_PATH>' ? { ca: CA_path } : {})
        }
    },
    connectTimeout: 60000,
    pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
    }
});

sequelize.authenticate()
    .then(() => {
        console.log(" Conectado com sucesso ao banco!");
    })
    .catch((e) => {
        console.log(" Houve um erro ao conectar:", e.message);
        console.log("Detalhes:", e);
    });

module.exports = {
    Sequelize,
    sequelize
};
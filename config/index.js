var dotenv = require('dotenv');
var path = require('path');
dotenv.config({ path: path.join(__dirname, '..', '.env') });

var {Name_database, User_database, Pass_database, Host_database, Lang_database, CA_path} = process.env;

// Usa DB_Port para a porta da base de dados. A variavel PORT do sistema pode
// apontar para a porta web e nao para a base de dados.
var Port = process.env.DB_Port || process.env.DB_PORT || process.env.Port;

var Sequelize = require('sequelize');

// SSL: ligado por omissão para hosts remotos (ex.: TiDB Cloud) e desligado
// para bases de dados locais. Pode ser forçado com DB_SSL=true/false.
var hostLocal = /^(localhost|127\.0\.0\.1|::1)$/i.test(Host_database || '');
var usarSSL;
if (process.env.DB_SSL === 'true') usarSSL = true;
else if (process.env.DB_SSL === 'false') usarSSL = false;
else usarSSL = !hostLocal;

var dialectOptions = {};
if (usarSSL) {
    dialectOptions.ssl = {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: false,
        ...(CA_path && CA_path !== '<CA_PATH>' ? { ca: CA_path } : {})
    };
}

var sequelize = new Sequelize(Name_database, User_database, Pass_database, {
    host: Host_database,
    dialect: Lang_database,
    port: Port ? parseInt(Port) : 4000,
    dialectOptions: dialectOptions,
    connectTimeout: 60000,
    // Não imprimir SQL (nem valores) nos logs em produção.
    logging: process.env.NODE_ENV === 'production' ? false : console.log,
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
        if (e && e.parent && e.parent.code === 'ECONNREFUSED') {
            console.log("[DICA] A base de dados local parece estar desligada.");
            console.log("       Corre primeiro: npm run db:local:start");
        } else if (e && e.parent && e.parent.code === 'ER_ACCESS_DENIED_ERROR') {
            console.log("[DICA] Utilizador/password da base de dados recusados.");
            console.log("       Confirma Name_database/User_database/Pass_database no .env.");
        }
    });

module.exports = {
    Sequelize,
    sequelize
};
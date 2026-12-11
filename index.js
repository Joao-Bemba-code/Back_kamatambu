var express = require('express');
var dotenv = require('dotenv');
dotenv.config();

var cors = require("cors");
var path = require("path");
var { authenticate, requireAdmin } = require("./protect/index.js");

var router_auth = require("./routers/users.js");
var formadoresRoutes = require("./routers/formadores.js");
var matriculasRoutes = require("./routers/matriculas.js");
var turmasRoutes = require("./routers/turmas.js");
var cursosRoutes = require("./routers/cursos.js");
var pagamentosRoutes = require("./routers/pagamentos.js");
const statsRoutes = require("./routers/stats.js");
var academicoRoutes = require("./routers/academico.js");
var criteriosRoutes = require("./routers/criteriosAvaliacao.js");
var saidasRoutes = require("./routers/saidas.js");
var salasRoutes = require("./routers/salas.js");
var alugueresRoutes = require("./routers/alugueres.js");
var uploadRouter = require("./routers/upload.js");
var estoqueRoutes = require("./routers/estoque.js");
var inqueritoRoutes = require("./routers/inquerito.js");
var programasRoutes = require("./routers/programas.js");

var app = express();
var port = process.env.PORT || process.env.port || 8080;

app.use(express.json({ limit: '50mb' }));
app.use(cors());

// Servir ficheiros de upload estaticamente
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// LOG
app.use((req, res, next) => {
    console.log(` ${req.method} ${req.url}`);
    next();
});

// Rotas publicas (auth)
app.use("/auth", router_auth);

// Rotas do inquérito de diagnóstico (POST público, GET protegido no router)
app.use("/inquerito", inqueritoRoutes);
app.use("/api/inquerito", inqueritoRoutes);

// Rotas protegidas (token obrigatorio)
app.use("/api/formadores", authenticate, formadoresRoutes);
app.use("/api/matriculas", authenticate, matriculasRoutes);
app.use("/api/turmas", authenticate, turmasRoutes);
app.use("/api/cursos", authenticate, cursosRoutes);
app.use("/api/pagamentos", authenticate, pagamentosRoutes);
app.use("/api/stats", authenticate, statsRoutes);
app.use("/api/academico", authenticate, academicoRoutes);
app.use("/api/criterios-avaliacao", authenticate, criteriosRoutes);
app.use("/api/saidas", authenticate, saidasRoutes);
app.use("/api/salas", authenticate, salasRoutes);
app.use("/api/alugueres", authenticate, alugueresRoutes);
app.use("/api/upload", authenticate, uploadRouter);
app.use("/api/estoque", authenticate, estoqueRoutes);
app.use("/api/programas", authenticate, programasRoutes);

// Rotas protegidas sem prefixo /api (compatibilidade com frontend)
app.use("/formadores", authenticate, formadoresRoutes);
app.use("/matriculas", authenticate, matriculasRoutes);
app.use("/turmas", authenticate, turmasRoutes);
app.use("/cursos", authenticate, cursosRoutes);
app.use("/pagamentos", authenticate, pagamentosRoutes);
app.use("/stats", authenticate, statsRoutes);
app.use("/academico", authenticate, academicoRoutes);
app.use("/criterios-avaliacao", authenticate, criteriosRoutes);
app.use("/saidas", authenticate, saidasRoutes);
app.use("/salas", authenticate, salasRoutes);
app.use("/alugueres", authenticate, alugueresRoutes);
app.use("/upload", authenticate, uploadRouter);
app.use("/estoque", authenticate, estoqueRoutes);
app.use("/programas", authenticate, programasRoutes);

// Rotas publicas
app.get("/test", (req, res) => {
    console.log("Rota /test chamada!");
    res.status(200).json({ msg: "teste" });
});

app.get("/", (req, res) => {
    res.status(200).json({
        msg: "API está rodando!",
        port: port
    });
});

// 404
app.use((req, res) => {
    console.log(`Rota não encontrada: ${req.method} ${req.url}`);
    res.status(404).json({ error: "Rota não encontrada" });
});

app.listen(port, (e) => {
    if (e) {
        console.log('houve um erro ao executar server:', e);
    }
    console.log(`Server on na porta ${port}!`);
});

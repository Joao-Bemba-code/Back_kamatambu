var express = require('express');
var dotenv = require('dotenv');
dotenv.config();

var cors = require("cors");
var helmet = require("helmet");
var path = require("path");
var { authenticate, requireAdmin, requireModulo } = require("./protect/index.js");
var { sequelize } = require("./config/index.js");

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
var preinscricaoRoutes = require("./routers/preinscricao.js");
var programasRoutes = require("./routers/programas.js");
var pushRoutes = require("./routers/push.js");
var { migrar } = require("./migrations.js");
var avaliacoesRoutes = require("./routers/avaliacoes.js");
var metricasRoutes = require("./routers/metricas.js");
var comercialRoutes = require("./routers/comercial.js");

var app = express();
var port = process.env.PORT || process.env.port || 4000;

// Atrás de um proxy (Render, etc.) para obter o IP real nos rate limits.
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Cabeçalhos de segurança HTTP.
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false
}));

// Origem permitida configurável. Se CORS_ORIGINS não estiver definido,
// mantém-se compatível (aceita qualquer origem), mas recomenda-se definir
// CORS_ORIGINS=https://o-teu-frontend no .env de produção.
var origensPermitidas = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map(function (o) { return o.trim(); })
    .filter(Boolean);

app.use(cors({
    origin: function (origin, callback) {
        if (!origin) return callback(null, true); // curl / server-to-server
        if (origensPermitidas.length === 0) return callback(null, true);
        if (origensPermitidas.indexOf(origin) !== -1) return callback(null, true);
        return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Limite reduzido: as imagens são enviadas por multipart (/api/upload).
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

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

// Pré-inscrições (POST público, GET protegido no router)
app.use("/preinscricoes", preinscricaoRoutes);
app.use("/api/preinscricoes", preinscricaoRoutes);

// Notificações no aparelho (Web Push): chave pública é livre, o resto exige token
app.use("/api/push", pushRoutes);
app.use("/push", pushRoutes);

// Métricas do site e avaliações de satisfação (públicas)
app.use("/api/metricas", metricasRoutes);
app.use("/api/avaliacoes", avaliacoesRoutes);
app.use("/metricas", metricasRoutes);
app.use("/avaliacoes", avaliacoesRoutes);

// Rotas protegidas (token obrigatorio)
app.use("/api/formadores", authenticate, requireModulo("formadores"), formadoresRoutes);
app.use("/api/matriculas", authenticate, requireModulo("matriculas"), matriculasRoutes);
app.use("/api/turmas", authenticate, requireModulo("turmas"), turmasRoutes);
app.use("/api/cursos", authenticate, requireModulo("cursos"), cursosRoutes);
app.use("/api/pagamentos", authenticate, requireModulo("tesouraria"), pagamentosRoutes);
app.use("/api/stats", authenticate, requireModulo("dashboard"), statsRoutes);
app.use("/api/academico", authenticate, requireModulo("academico"), academicoRoutes);
app.use("/api/criterios-avaliacao", authenticate, requireModulo("academico"), criteriosRoutes);
app.use("/api/saidas", authenticate, requireModulo("tesouraria"), saidasRoutes);
app.use("/api/salas", authenticate, requireModulo("tesouraria"), salasRoutes);
app.use("/api/alugueres", authenticate, requireModulo("tesouraria"), alugueresRoutes);
app.use("/api/upload", authenticate, uploadRouter);
app.use("/api/estoque", authenticate, requireModulo("estoque"), estoqueRoutes);
app.use("/api/programas", authenticate, requireModulo("programas"), programasRoutes);
app.use("/api/comercial", authenticate, comercialRoutes);

// Rotas protegidas sem prefixo /api (compatibilidade com frontend)
app.use("/formadores", authenticate, requireModulo("formadores"), formadoresRoutes);
app.use("/matriculas", authenticate, requireModulo("matriculas"), matriculasRoutes);
app.use("/turmas", authenticate, requireModulo("turmas"), turmasRoutes);
app.use("/cursos", authenticate, requireModulo("cursos"), cursosRoutes);
app.use("/pagamentos", authenticate, requireModulo("tesouraria"), pagamentosRoutes);
app.use("/stats", authenticate, requireModulo("dashboard"), statsRoutes);
app.use("/academico", authenticate, requireModulo("academico"), academicoRoutes);
app.use("/criterios-avaliacao", authenticate, requireModulo("academico"), criteriosRoutes);
app.use("/saidas", authenticate, requireModulo("tesouraria"), saidasRoutes);
app.use("/salas", authenticate, requireModulo("tesouraria"), salasRoutes);
app.use("/alugueres", authenticate, requireModulo("tesouraria"), alugueresRoutes);
app.use("/upload", authenticate, uploadRouter);
app.use("/estoque", authenticate, requireModulo("estoque"), estoqueRoutes);
app.use("/programas", authenticate, requireModulo("programas"), programasRoutes);
app.use("/comercial", authenticate, comercialRoutes);

// Rota de saúde pública (sem expor detalhes internos)
app.get("/", (req, res) => {
    res.status(200).json({ msg: "API está rodando!" });
});

// 404
app.use((req, res) => {
    res.status(404).json({ error: "Rota não encontrada" });
});

// Tratamento central de erros: nunca devolver a stack trace ao cliente.
app.use((err, req, res, next) => {
    console.error("Erro não tratado:", err && err.message ? err.message : err);
    if (res.headersSent) return next(err);
    if (err && err.type === 'entity.too.large') {
        return res.status(413).json({ success: false, message: "Pedido demasiado grande" });
    }
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({ success: false, message: "JSON inválido" });
    }
    return res.status(500).json({ success: false, message: "Erro interno do servidor" });
});

function iniciarServidor() {
    var server = app.listen(port, () => {
        console.log(`API a correr na porta ${port} (${process.env.NODE_ENV || 'development'})`);
    });

    server.on('error', (err) => {
        if (err && err.code === 'EADDRINUSE') {
            console.error(`[ERRO] A porta ${port} ja esta em uso. Muda PORT no .env.`);
        } else {
            console.error('[ERRO] Nao consegui iniciar o servidor:', err && err.message ? err.message : err);
        }
        process.exit(1);
    });

    // Encerramento seguro (Docker/systemd/Kubernetes enviam SIGTERM).
    async function encerrar(sinal) {
        console.log(`[${sinal}] A encerrar o servidor...`);
        server.close(async () => {
            try { await sequelize.close(); } catch (_) {}
            process.exit(0);
        });
        // Se demorar demasiado, sai a forca.
        setTimeout(() => process.exit(1), 10000).unref();
    }

    process.on('SIGTERM', () => encerrar('SIGTERM'));
    process.on('SIGINT', () => encerrar('SIGINT'));
}

// As migracoes correm primeiro: as tabelas ficam prontas antes dos pedidos.
migrar()
    .then(() => iniciarServidor())
    .catch((err) => {
        console.error('[AVISO] Migracao falhou:', err && err.message ? err.message : err);
        console.error('[AVISO] A API arranca mesmo assim.');
        iniciarServidor();
    });

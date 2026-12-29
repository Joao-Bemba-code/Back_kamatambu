var jwt = require("jsonwebtoken");
var { JWT_SECRET } = require("../config/jwt.js");
var { Users } = require("../models/Users.js");

// Modulos do painel que um administrador pode dar a um utilizador.
var MODULOS = [
    'dashboard', 'matriculas', 'turmas', 'cursos', 'formadores',
    'programas', 'tesouraria', 'estoque', 'academico',
    'inqueritos', 'preinscricoes'
];

function parsePermissoes(valor) {
    if (valor === null || valor === undefined || valor === '') return null;
    if (Array.isArray(valor)) return valor;
    try {
        var lista = JSON.parse(valor);
        return Array.isArray(lista) ? lista : null;
    } catch (e) {
        return null;
    }
}

function podeAcederModulo(user, modulo) {
    if (!user) return false;
    if (user.eAdmin || user.tipo === 'admin') return true;
    var custom = parsePermissoes(user.permissoes);
    if (custom === null) return true; // sem lista propria: mantem o comportamento antigo
    return custom.indexOf(modulo) !== -1;
}

// Formador "normal" (sem permissoes proprias) so ve os seus proprios dados.
// Quando o administrador define permissoes proprias, essas permissoes mandam
// e o utilizador ve os dados completos dos modulos que lhe foram dados.
function restritoComoFormador(user) {
    return !!(user && user.tipo === 'formador' && parsePermissoes(user.permissoes) === null);
}

module.exports = {
    MODULOS: MODULOS,
    parsePermissoes: parsePermissoes,
    podeAcederModulo: podeAcederModulo,
    restritoComoFormador: restritoComoFormador,

    authenticate: async (req, res, next) => {
        var authHeader = req.headers["authorization"];

        if (!authHeader) {
            return res.status(401).json({
                success: false,
                message: "Token não fornecido"
            });
        }

        var token = authHeader.replace("Bearer ", "");

        try {
            var decoded = jwt.verify(token, JWT_SECRET);

            if (!decoded || !decoded.id) {
                return res.status(401).json({ success: false, message: "Token inválido" });
            }

            // Le os dados atuais do utilizador para que mudancas de tipo e
            // permissoes valham logo, sem esperar novo login.
            var atual = await Users.findByPk(decoded.id);
            var dados = atual ? {
                id: atual.id,
                email: atual.Email,
                telefone: atual.Telefone || null,
                formador_id: atual.formador_id || null,
                nome: atual.Nome,
                eAdmin: atual.eAdmin || false,
                tipo: atual.tipo || 'pendente',
                permissoes: parsePermissoes(atual.permissoes)
            } : {
                id: decoded.id,
                email: decoded.email,
                telefone: decoded.telefone || null,
                formador_id: decoded.formador_id || null,
                nome: decoded.nome,
                eAdmin: decoded.eAdmin || false,
                tipo: decoded.tipo || 'pendente',
                permissoes: null
            };

            if (dados.tipo === 'pendente') {
                return res.status(403).json({
                    success: false,
                    message: "Conta pendente de aprovação. Aguarde um administrador."
                });
            }

            req.user = dados;
            return next();

        } catch (err) {
            if (err.name === 'TokenExpiredError') {
                return res.status(401).json({ success: false, message: "Token expirado" });
            }
            return res.status(401).json({ success: false, message: "Token inválido" });
        }
    },

    // Exige acesso a um modulo. Admin passa sempre.
    // Utilizadores com lista propria de permissoes so passam se o modulo estiver nela.
    requireModulo: (modulo) => {
        return async (req, res, next) => {
            if (!req.user) {
                return res.status(401).json({ success: false, message: "Token não fornecido" });
            }
            if (!podeAcederModulo(req.user, modulo)) {
                return res.status(403).json({
                    success: false,
                    message: "Sem permissão para aceder a este módulo"
                });
            }
            return next();
        };
    },

    requireAdmin: async (req, res, next) => {
        if (!req.user || !req.user.eAdmin) {
            return res.status(403).json({
                success: false,
                message: "Acesso restrito a administradores"
            });
        }
        return next();
    },

    // Formadores, pedagogico e administradores podem criar programas de formação.
    requireFormadorOrAdmin: async (req, res, next) => {
        if (!req.user || !(req.user.eAdmin || req.user.tipo === 'formador' || req.user.tipo === 'pedagogico')) {
            return res.status(403).json({
                success: false,
                message: "Acesso restrito a formadores, pedagogico e administradores"
            });
        }
        return next();
    },

    requireAdminOrTesouraria: async (req, res, next) => {
        if (!req.user || !(req.user.eAdmin || req.user.tipo === 'tesouraria')) {
            return res.status(403).json({
                success: false,
                message: "Acesso restrito a administradores ou tesouraria"
            });
        }
        return next();
    }
};

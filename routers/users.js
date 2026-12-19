var express = require("express");
var router_auth = express.Router();
var bcrypt = require("bcryptjs");
var jwt = require("jsonwebtoken");
var { Sequelize } = require("../config/index.js");
var { Users } = require("../models/Users.js");
var PushSubscription = require("../models/PushSubscription.js");
var { JWT_SECRET } = require("../config/jwt.js");
var { authenticate, requireAdmin, MODULOS, parsePermissoes } = require("../protect/index.js");
var { createRateLimiter } = require("../middleware/rateLimit.js");

// Protecção contra força bruta nas rotas de autenticação.
var limiteLogin = createRateLimiter({ windowMs: 5 * 60 * 1000, max: 10 });
var limiteRegisto = createRateLimiter({ windowMs: 30 * 60 * 1000, max: 5 });
var limiteRecuperacao = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 5 });

var DEFAULT_FORMADOR_PASSWORD = "kamatambu1234";

async function criarOuAtualizarUserFormador(formador) {
    var salt = await bcrypt.genSalt(10);
    var hashedPassword = await bcrypt.hash(DEFAULT_FORMADOR_PASSWORD, salt);
    var telefone = formador.Telefone ? String(formador.Telefone).trim() : null;
    var email = formador.Email ? String(formador.Email).trim().toLowerCase() : null;

    var user = await Users.findOne({ where: { formador_id: formador.id } });
    if (!user && email) {
        user = await Users.findOne({ where: { Email: email } });
    }
    if (!user && telefone) {
        user = await Users.findOne({ where: { Telefone: telefone } });
    }

    if (user) {
        await user.update({
            Nome: formador.Nome ? formador.Nome.trim() : user.Nome,
            Email: email || user.Email,
            Telefone: telefone || user.Telefone,
            formador_id: formador.id,
            tipo: 'formador',
            eAdmin: false
        });
        return user;
    }

    return await Users.create({
        Nome: formador.Nome ? formador.Nome.trim() : '',
        Email: email || null,
        Telefone: telefone || null,
        Senha: hashedPassword,
        eAdmin: false,
        formador_id: formador.id,
        tipo: 'formador'
    });
}

router_auth.post("/register", limiteRegisto, async (req, res) => {
    try {
        var { Nome, Email, Senha } = req.body;

        if (!Nome || !Email || !Senha) {
            return res.status(400).json({
                success: false,
                message: "Todos os campos são obrigatórios"
            });
        }

        if (Nome.length < 3) {
            return res.status(400).json({
                success: false,
                message: "O nome deve ter pelo menos 3 caracteres"
            });
        }

        if (Senha.length < 6) {
            return res.status(400).json({
                success: false,
                message: "A senha deve ter pelo menos 6 caracteres"
            });
        }

        var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(Email)) {
            return res.status(400).json({
                success: false,
                message: "Email inválido"
            });
        }

        var emailNormalizado = Email.toLowerCase().trim();

        var userExists = await Users.findOne({ where: { Email: emailNormalizado } });

        if (userExists) {
            return res.status(409).json({
                success: false,
                message: "Este email já está cadastrado"
            });
        }

        var salt = await bcrypt.genSalt(10);
        var hashedPassword = await bcrypt.hash(Senha, salt);

        var newUser = await Users.create({
            Nome: Nome.trim(),
            Email: emailNormalizado,
            Senha: hashedPassword,
            eAdmin: false,
            tipo: 'pendente'
        });

        // IMPORTANTE: não emitir token para contas pendentes.
        // Antes era emitido um token com tipo 'pedagogico', o que dava
        // acesso imediato a um utilizador que ainda não tinha sido aprovado.
        return res.status(201).json({
            success: true,
            message: "Conta criada com sucesso. Aguarda a aprovação de um administrador.",
            user: {
                id: newUser.id,
                nome: newUser.Nome,
                email: newUser.Email,
                eAdmin: false,
                tipo: 'pendente'
            }
        });

    } catch (error) {
        console.error("Erro no registro:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

router_auth.post("/login", limiteLogin, async (req, res) => {
    try {
        var { Email, Senha } = req.body;

        if (!Email || !Senha) {
            return res.status(400).json({
                success: false,
                message: "Todos os campos são obrigatórios"
            });
        }

        var identificador = Email.toString().trim();
        var user = await Users.findOne({
            where: {
                [Sequelize.Op.or]: [
                    { Email: identificador.toLowerCase() },
                    { Telefone: identificador }
                ]
            }
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Email/Telefone ou senha incorretos"
            });
        }

        var isValidPassword = await bcrypt.compare(Senha, user.Senha);

        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                message: "Email/Telefone ou senha incorretos"
            });
        }

        if (user.tipo === 'pendente') {
            return res.status(403).json({
                success: false,
                message: "A sua conta ainda não foi ativada. Aguarde a aprovação de um administrador."
            });
        }

        var token = jwt.sign(
            { 
                id: user.id, 
                email: user.Email, 
                telefone: user.Telefone || null,
                formador_id: user.formador_id || null,
                nome: user.Nome, 
                eAdmin: user.eAdmin || false,
                tipo: user.tipo || 'pendente',
                permissoes: parsePermissoes(user.permissoes)
            },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        return res.status(200).json({
            success: true,
            message: "Login realizado com sucesso",
            token: token,
            user: {
                id: user.id,
                nome: user.Nome,
                email: user.Email,
                telefone: user.Telefone || null,
                formador_id: user.formador_id || null,
                eAdmin: user.eAdmin || false,
                tipo: user.tipo || 'pendente',
                permissoes: parsePermissoes(user.permissoes)
            }
        });

    } catch (error) {
        console.error("Erro no login:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

router_auth.post("/recuperar_senha", limiteRecuperacao, async (req, res) => {
    try {
        var { Email } = req.body;

        if (!Email) {
            return res.status(400).json({
                success: false,
                message: "O email é obrigatório"
            });
        }

        // Resposta genérica: não revela se o email existe (evita enumeração de contas)
        // e nunca devolve o token de recuperação na resposta HTTP.
        // TODO: integrar um serviço de email para enviar o link de recuperação.
        return res.status(200).json({
            success: true,
            message: "Se o email existir, receberás instruções de recuperação."
        });

    } catch (error) {
        console.error("Erro na recuperação de senha:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

router_auth.post("/resetar_senha", limiteRecuperacao, async (req, res) => {
    try {
        var { Token, NovaSenha } = req.body;

        if (!Token || !NovaSenha) {
            return res.status(400).json({
                success: false,
                message: "Token e nova senha são obrigatórios"
            });
        }

        if (NovaSenha.length < 6) {
            return res.status(400).json({
                success: false,
                message: "A senha deve ter pelo menos 6 caracteres"
            });
        }

        var decoded = jwt.verify(Token, JWT_SECRET);

        // Só aceita tokens emitidos especificamente para recuperação de senha.
        if (!decoded || decoded.purpose !== 'password_reset' || !decoded.id) {
            return res.status(401).json({
                success: false,
                message: "Token inválido ou expirado"
            });
        }

        var user = await Users.findByPk(decoded.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Usuário não encontrado"
            });
        }

        var salt = await bcrypt.genSalt(10);
        var hashedPassword = await bcrypt.hash(NovaSenha, salt);

        await user.update({
            Senha: hashedPassword
        });

        return res.status(200).json({
            success: true,
            message: "Senha alterada com sucesso"
        });

    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: "Token inválido ou expirado"
            });
        }

        console.error("Erro ao resetar senha:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

router_auth.get("/validar_token", async (req, res) => {
    try {
        var token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Token não fornecido"
            });
        }

        var decoded = jwt.verify(token, JWT_SECRET);

        var user = await Users.findByPk(decoded.id, {
            attributes: { exclude: ['Senha'] }
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Usuário não encontrado"
            });
        }

        if (user.tipo === 'pendente') {
            return res.status(403).json({
                success: false,
                message: "Conta pendente de aprovação"
            });
        }

        var userJson = user.toJSON();
        userJson.permissoes = parsePermissoes(user.permissoes);

        return res.status(200).json({
            success: true,
            user: userJson
        });

    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: "Token inválido"
            });
        }

        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: "Token expirado"
            });
        }

        console.error("Erro ao validar token:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

router_auth.post("/logout", async (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Logout realizado com sucesso"
    });
});

router_auth.get("/users", authenticate, requireAdmin, async (req, res) => {
    try {
        var users = await Users.findAll({
            attributes: { exclude: ['Senha'] },
            order: [['id', 'ASC']]
        });
        return res.status(200).json({ success: true, data: users });
    } catch (error) {
        console.error("Erro ao listar users:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

router_auth.put("/users/:id", authenticate, requireAdmin, async (req, res) => {
    try {
        var { id } = req.params;
        var { tipo, eAdmin, Nome, Email, permissoes } = req.body;
        var user = await Users.findByPk(id);
        if (!user) {
            return res.status(404).json({ success: false, message: "Utilizador não encontrado" });
        }
        var updates = {};
        if (Nome !== undefined) updates.Nome = Nome.trim();
        if (Email !== undefined) updates.Email = Email.trim();
        if (tipo !== undefined) updates.tipo = tipo;
        if (eAdmin !== undefined) updates.eAdmin = eAdmin;
        if (permissoes !== undefined) {
            if (permissoes === null) {
                // Repor as permissoes padrao do tipo.
                updates.permissoes = null;
            } else if (Array.isArray(permissoes)) {
                var validas = [];
                permissoes.forEach(function (m) {
                    if (MODULOS.indexOf(m) !== -1 && validas.indexOf(m) === -1) validas.push(m);
                });
                updates.permissoes = JSON.stringify(validas);
            } else {
                return res.status(400).json({ success: false, message: "Lista de permissões inválida" });
            }
        }
        await user.update(updates);
        return res.status(200).json({
            success: true,
            message: "Utilizador atualizado com sucesso",
            user: {
                id: user.id,
                nome: user.Nome,
                email: user.Email,
                eAdmin: user.eAdmin,
                tipo: user.tipo,
                permissoes: parsePermissoes(user.permissoes)
            }
        });
    } catch (error) {
        console.error("Erro ao atualizar user:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

router_auth.put("/users/:id/senha", authenticate, requireAdmin, async (req, res) => {
    try {
        var { id } = req.params;
        var { NovaSenha } = req.body;
        if (!NovaSenha || NovaSenha.length < 6) {
            return res.status(400).json({ success: false, message: "A senha deve ter pelo menos 6 caracteres" });
        }
        var user = await Users.findByPk(id);
        if (!user) {
            return res.status(404).json({ success: false, message: "Utilizador não encontrado" });
        }
        var salt = await bcrypt.genSalt(10);
        var hashedPassword = await bcrypt.hash(NovaSenha, salt);
        await user.update({ Senha: hashedPassword });
        return res.status(200).json({ success: true, message: "Senha alterada com sucesso" });
    } catch (error) {
        console.error("Erro ao alterar senha:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

router_auth.delete("/users/:id", authenticate, requireAdmin, async (req, res) => {
    try {
        var id = parseInt(req.params.id, 10);
        if (!id) {
            return res.status(400).json({ success: false, message: "Utilizador inválido" });
        }
        var user = await Users.findByPk(id);
        if (!user) {
            return res.status(404).json({ success: false, message: "Utilizador não encontrado" });
        }
        if (Number(req.user.id) === Number(id)) {
            return res.status(400).json({ success: false, message: "Não pode eliminar a sua própria conta" });
        }
        if (user.eAdmin || user.tipo === 'admin') {
            var totalAdmins = await Users.count({
                where: { [Sequelize.Op.or]: [{ eAdmin: true }, { tipo: 'admin' }] }
            });
            if (totalAdmins <= 1) {
                return res.status(400).json({ success: false, message: "Não é possível eliminar o último administrador" });
            }
        }
        await PushSubscription.destroy({ where: { user_id: id } });
        await user.destroy();
        return res.status(200).json({ success: true, message: "Utilizador eliminado com sucesso" });
    } catch (error) {
        console.error("Erro ao eliminar user:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

module.exports = router_auth;
module.exports.syncFormadorUser = criarOuAtualizarUserFormador;
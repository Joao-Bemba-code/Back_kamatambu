const express = require("express");
const router_metricas = express.Router();
const { Matriculas, Cursos, Formadores, Avaliacoes } = require("../models/index.js");
const { Sequelize } = require("../config/index.js");
const { createRateLimiter } = require("../middleware/rateLimit.js");

const limiteMetricas = createRateLimiter({ windowMs: 60 * 1000, max: 60, message: "Demasiados pedidos. Tente novamente mais tarde." });

// Métricas públicas do site institucional - sempre lidas da base de dados real.
router_metricas.get("/", limiteMetricas, async (req, res) => {
    try {
        const [totalFormandos, cursosAtivos, formadoresAtivos, concluidos] = await Promise.all([
            Matriculas.count(),
            Cursos.count({ where: { Status: 'Ativo' } }),
            Formadores.count({ where: { Status: 'Ativo' } }),
            Matriculas.count({ where: { Status: 'Concluido' } })
        ]);

        // A tabela de avaliações pode ainda não existir em instalações antigas.
        let satisfacao = { media: null, total: 0 };
        try {
            const resultado = await Avaliacoes.findOne({
                attributes: [
                    [Sequelize.fn('COUNT', Sequelize.col('id')), 'total'],
                    [Sequelize.fn('AVG', Sequelize.col('nota')), 'media']
                ],
                raw: true
            });
            satisfacao = {
                total: Number(resultado?.total) || 0,
                media: resultado && Number(resultado.total) > 0
                    ? Number(Number(resultado.media).toFixed(1))
                    : null
            };
        } catch (erro) {
            console.warn("Tabela de avaliações indisponível:", erro.message);
        }

        return res.status(200).json({
            success: true,
            data: {
                formandos: totalFormandos,
                cursosAtivos,
                taxaConclusao: totalFormandos > 0
                    ? Number(((concluidos / totalFormandos) * 100).toFixed(1))
                    : 0,
                formadoresAtivos,
                satisfacao
            }
        });
    } catch (error) {
        console.error("Erro ao buscar métricas públicas:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

module.exports = router_metricas;

// routers/pagamentos.js
const express = require("express");
const router_pagamentos = express.Router();
const { Pagamentos, Matriculas, Saidas, Cursos, Turmas } = require("../models/index.js");
const { Op } = require("sequelize");
const { sequelize } = require("../config/index.js");

// Pagamentos com valor efectivamente recebido (um pagamento parcial também é
// dinheiro entrado em caixa, apenas com saldo em dívida por liquidar).
const STATUS_RECEBIDOS = ['pago', 'parcial'];

// ===== Utilitários de datas/meses (usados nas dívidas e nas cobranças) =====
function pad2(n) {
    return String(n).padStart(2, '0');
}

function parseDateOnly(value) {
    if (!value) return null;
    if (value instanceof Date) {
        if (isNaN(value.getTime())) return null;
        return new Date(value.getFullYear(), value.getMonth(), value.getDate());
    }
    var s = String(value).slice(0, 10);
    var partes = s.split('-');
    if (partes.length !== 3) return null;
    var d = new Date(parseInt(partes[0]), parseInt(partes[1]) - 1, parseInt(partes[2]));
    return isNaN(d.getTime()) ? null : d;
}

function dateOnlyStr(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

function refKey(y, m) {
    return y + '-' + pad2(m);
}

function normalizeRef(value) {
    if (!value) return null;
    var s = String(value).slice(0, 7);
    return /^\d{4}-\d{2}$/.test(s) ? s : null;
}

function vencimentoDoMes(ano, mes, dia) {
    var ultimoDia = new Date(ano, mes, 0).getDate();
    var diaVenc = Math.min(dia, ultimoDia);
    return new Date(ano, mes - 1, diaVenc);
}

function labelDoMes(ano, mes) {
    return new Date(ano, mes - 1, 1).toLocaleString('pt-PT', { month: 'long', year: 'numeric' });
}

// Início da cobrança de um formando: o mais recente entre o início da turma
// e a data de matrícula.
function inicioCobranca(dataTurma, dataMatricula) {
    var dt = parseDateOnly(dataTurma);
    var dm = parseDateOnly(dataMatricula);
    var inicio = dt || dm || new Date();
    if (dm && dm > inicio) inicio = dm;
    return inicio;
}


// ========== LISTAR TODOS OS PAGAMENTOS ==========
router_pagamentos.get("/", async (req, res) => {
    try {
        var pagamentos = await Pagamentos.findAll({
            order: [['createdAt', 'DESC']]
        });

        return res.status(200).json({
            success: true,
            count: pagamentos.length,
            data: pagamentos
        });
    } catch (error) {
        console.error("Erro ao listar pagamentos:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

// ========== CRIAR NOVO PAGAMENTO ==========
router_pagamentos.post("/", async (req, res) => {
    try {
        var { 
            aluno, 
            aluno_id,
            curso, 
            turma,
            tipo, 
            forma_pagamento, 
            valor, 
            status,
            data_pagamento,
            data_vencimento,
            mes_referencia,
            observacao,
            comprovante,
            desconto,
            multa
        } = req.body;

        var ehVenda = (tipo || 'mensalidade') === 'venda';

        if (!ehVenda && !aluno) {
            return res.status(400).json({
                success: false,
                message: "O nome do aluno é obrigatório"
            });
        }

        if (!ehVenda && !curso) {
            return res.status(400).json({
                success: false,
                message: "O curso é obrigatório"
            });
        }

        if (!valor || parseFloat(valor) <= 0) {
            return res.status(400).json({
                success: false,
                message: "O valor deve ser maior que zero"
            });
        }

        if (aluno_id) {
            var matricula = await Matriculas.findByPk(aluno_id);
            if (!matricula) {
                return res.status(404).json({
                    success: false,
                    message: "Aluno não encontrado"
                });
            }
        }

        var newPagamento = await Pagamentos.create({
            aluno: aluno ? aluno.trim() : null,
            aluno_id: aluno_id || null,
            curso: curso ? curso.trim() : null,
            turma: turma || null,
            tipo: tipo || 'mensalidade',
            forma_pagamento: forma_pagamento || 'dinheiro',
            valor: parseFloat(valor),
            status: status || 'pendente',
            data_pagamento: data_pagamento || null,
            data_vencimento: data_vencimento || null,
            mes_referencia: normalizeRef(mes_referencia),
            observacao: observacao || null,
            comprovante: comprovante || null,
            desconto: desconto || 0,
            multa: multa || 0,
            usuario_criou: 'admin'
        });

        if (aluno_id && status === 'pago') {
            await Matriculas.update(
                { Status: 'Ativo' },
                { where: { id: aluno_id } }
            );
        }

        return res.status(201).json({
            success: true,
            message: "Pagamento registrado com sucesso",
            data: newPagamento
        });

    } catch (error) {
        console.error("Erro ao criar pagamento:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});


// ========== ATUALIZAR PAGAMENTO ==========
router_pagamentos.put("/:id", async (req, res) => {
    try {
        var { id } = req.params;
        var { 
            aluno, 
            aluno_id,
            curso, 
            turma,
            tipo, 
            forma_pagamento, 
            valor, 
            status,
            data_pagamento,
            data_vencimento,
            mes_referencia,
            observacao,
            comprovante,
            desconto,
            multa
        } = req.body;

        var pagamento = await Pagamentos.findByPk(id);

        if (!pagamento) {
            return res.status(404).json({
                success: false,
                message: "Pagamento não encontrado"
            });
        }

        var ehVendaAtualizacao = (tipo || pagamento.tipo) === 'venda';

        await pagamento.update({
            aluno: aluno ? aluno.trim() : (ehVendaAtualizacao ? null : pagamento.aluno),
            aluno_id: aluno_id || pagamento.aluno_id,
            curso: curso ? curso.trim() : (ehVendaAtualizacao ? null : pagamento.curso),
            turma: turma || pagamento.turma,
            tipo: tipo || pagamento.tipo,
            forma_pagamento: forma_pagamento || pagamento.forma_pagamento,
            valor: valor ? parseFloat(valor) : pagamento.valor,
            status: status || pagamento.status,
            data_pagamento: data_pagamento || pagamento.data_pagamento,
            data_vencimento: data_vencimento || pagamento.data_vencimento,
            mes_referencia: mes_referencia !== undefined ? normalizeRef(mes_referencia) : pagamento.mes_referencia,
            observacao: observacao || pagamento.observacao,
            comprovante: comprovante || pagamento.comprovante,
            desconto: desconto || pagamento.desconto,
            multa: multa || pagamento.multa,
            usuario_atualizou: 'admin'
        });

        if (pagamento.aluno_id && status === 'pago' && pagamento.status !== 'pago') {
            await Matriculas.update(
                { Status: 'Ativo' },
                { where: { id: pagamento.aluno_id } }
            );
        }

        return res.status(200).json({
            success: true,
            message: "Pagamento atualizado com sucesso",
            data: pagamento
        });

    } catch (error) {
        console.error("Erro ao atualizar pagamento:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

// ========== DELETAR PAGAMENTO ==========
router_pagamentos.delete("/:id", async (req, res) => {
    try {
        var { id } = req.params;
        var pagamento = await Pagamentos.findByPk(id);

        if (!pagamento) {
            return res.status(404).json({
                success: false,
                message: "Pagamento não encontrado"
            });
        }

        await pagamento.destroy();

        return res.status(200).json({
            success: true,
            message: "Pagamento deletado com sucesso"
        });

    } catch (error) {
        console.error("Erro ao deletar pagamento:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

// ========== ESTATÍSTICAS FINANCEIRAS ==========
router_pagamentos.get("/financeiro/stats", async (req, res) => {
    try {
        const totalArrecadado = await Pagamentos.sum('valor', {
            where: { status: { [Op.in]: STATUS_RECEBIDOS } }
        });

        // O "total em atraso"/dívida deve ser o que FALTA pagar pelo curso
        // (total do curso - valor já recebido) e não o valor que o formando
        // já pagou de forma parcial.
        const cursosAtraso = await Cursos.findAll({
            attributes: ['Nome', 'Valor_curso', 'Modulos', 'paga_mensal']
        });
        const cursosMapAtraso = {};
        const cursosMensaisSet = {};
        cursosAtraso.forEach(function (c) {
            const mensal = c.paga_mensal === 'sim';
            if (mensal) cursosMensaisSet[c.Nome] = true;
            cursosMapAtraso[c.Nome] = mensal
                ? (parseFloat(c.Valor_curso) || 0) * (parseInt(c.Modulos) || 1)
                : (parseFloat(c.Valor_curso) || 0);
        });

        // Total já recebido por formando/curso (pagamentos efectivos)
        const recebidoAtrasoRows = await Pagamentos.findAll({
            where: {
                tipo: { [Op.ne]: 'venda' },
                status: { [Op.in]: STATUS_RECEBIDOS }
            },
            attributes: [
                'aluno',
                'aluno_id',
                'curso',
                [sequelize.fn('SUM', sequelize.col('valor')), 'recebido']
            ],
            group: ['aluno', 'aluno_id', 'curso']
        });
        const recebidoAtrasoMap = {};
        recebidoAtrasoRows.forEach(function (r) {
            recebidoAtrasoMap[(r.aluno || '') + '\u0000' + (r.curso || '')] = parseFloat(r.get('recebido')) || 0;
        });

        // Inclui pagamentos 'pendente' e 'parcial' para identificar quem ainda
        // tem saldo em aberto. O valor da dívida é calculado abaixo como
        // (valor do curso - tudo o que já foi recebido), pelo que uma parcela
        // paga nunca é contada como dívida — apenas o que falta.
        const inadimplentesList = await Pagamentos.findAll({
            where: {
                tipo: { [Op.ne]: 'venda' },
                status: { [Op.in]: ['pendente', 'parcial'] },
                valor: { [Op.gt]: 0 }
            },
            attributes: [
                'aluno', 
                'aluno_id',
                'curso',
                [sequelize.fn('SUM', sequelize.col('valor')), 'debito_total'],
                [sequelize.fn('COUNT', sequelize.col('id')), 'qtd_pagamentos']
            ],
            group: ['aluno', 'aluno_id', 'curso'],
            order: [[sequelize.fn('SUM', sequelize.col('valor')), 'DESC']]
        });

        let totalAtrasoCalc = 0;
        const inadimplentesDetalhados = await Promise.all(inadimplentesList.map(async (item) => {
            // Cursos com pagamento mensal (ex.: Inglês) têm a dívida tratada no
            // separador "Dívidas" e ficam de fora do total em atraso.
            if (cursosMensaisSet[item.curso]) {
                return null;
            }

            const pagamentos = await Pagamentos.findAll({
                where: {
                    aluno: item.aluno,
                    curso: item.curso,
                    status: { [Op.in]: ['pendente', 'parcial'] }
                },
                attributes: ['valor', 'data_vencimento', 'status']
            });

            const chaveAtraso = (item.aluno || '') + '\u0000' + (item.curso || '');
            const totalCursoAtraso = cursosMapAtraso[item.curso];
            const recebidoAtraso = recebidoAtrasoMap[chaveAtraso] || 0;
            // Dívida = o que FALTA pagar pelo curso (valor do curso - o que já
            // recebeu, incluindo pagamentos parciais). Nunca a soma dos parciais.
            const debitoCurso = totalCursoAtraso !== undefined
                ? Math.max(0, totalCursoAtraso - recebidoAtraso)
                : pagamentos
                    .filter(p => p.status === 'pendente')
                    .reduce((sum, p) => sum + parseFloat(p.valor), 0);

            const diasAtraso = pagamentos.reduce((max, p) => {
                if (p.data_vencimento) {
                    const vencimento = new Date(p.data_vencimento);
                    const diff = Math.floor((new Date() - vencimento) / (1000 * 60 * 60 * 24));
                    return Math.max(max, diff);
                }
                return max;
            }, 0);

            totalAtrasoCalc += debitoCurso;

            return {
                id: item.aluno_id || item.id,
                nome: item.aluno,
                curso: item.curso,
                valor_curso: totalCursoAtraso === undefined ? null : totalCursoAtraso,
                recebido: recebidoAtraso,
                debito: debitoCurso,
                dias_atraso: diasAtraso,
                // Parcelas já pagas não são meses em dívida
                qtd_pagamentos: pagamentos.filter(function (p) { return p.status === 'pendente'; }).length
            };
        }));

        // Quem já desistiu deixa de ser cobrado: deixa de aparecer como
        // inadimplente mesmo que tenha pagamentos pendentes antigos.
        const statusMatriculas = await Matriculas.findAll({ attributes: ['Nome', 'Status'] });
        const desistentesSet = new Set();
        statusMatriculas.forEach(function (m) {
            if (String(m.Status || '').trim().toLowerCase().indexOf('desist') === 0) {
                desistentesSet.add(String(m.Nome || '').trim().toLowerCase());
            }
        });

        const inadimplentesValidos = inadimplentesDetalhados.filter(function (d) {
            if (!d || !(d.debito > 0)) return false;
            return !desistentesSet.has(String(d.nome || '').trim().toLowerCase());
        });
        const totalInadimplentes = inadimplentesValidos.length;

        const totalAtraso = totalAtrasoCalc;

        const inicioMes = new Date();
        inicioMes.setDate(1);
        const inicioMesStr = inicioMes.toISOString().split('T')[0];
        const fimMes = new Date();
        fimMes.setMonth(fimMes.getMonth() + 1);
        fimMes.setDate(0);
        const fimMesStr = fimMes.toISOString().split('T')[0];

        // ===== PREVISÃO DO MÊS =====
        // Soma apenas o que vence NESTE MÊS, considerando apenas turmas ATIVAS
        // (exclui concluídas, canceladas e pendentes) e formandos Inscrito/Admitido/Ativo.
        // - Cursos paga_mensal='sim': mensalidade do MÊS CORRENTE (Valor_curso)
        //   dos formandos que ainda não pagaram esse mês.
        // - Cursos paga_mensal='nao': pagamentos pendente/parcial com
        //   vencimento neste mês (o que ainda devemos receber período).
        let previsaoMesCurso = 0;
        try {
            const turmasPrevisao = await Turmas.findAll({
                where: { Status: 'Ativa' },
                attributes: ['Turma']
            });
            const nomesTurmasPrevisao = turmasPrevisao.map(t => t.Turma);

            const whereMatriculas = {
                Status: ['Inscrito', 'Admitido', 'Ativo']
            };
            if (nomesTurmasPrevisao.length > 0) {
                whereMatriculas.Turma = { [Op.in]: nomesTurmasPrevisao };
            } else {
                whereMatriculas.Turma = null;
            }

            const matriculasPrevisao = await Matriculas.findAll({ where: whereMatriculas });
            const cursos = await Cursos.findAll({
                where: { Status: 'Ativo' },
                attributes: ['Nome', 'Valor_curso', 'paga_mensal']
            });
            const cursosMapPrev = {};
            cursos.forEach(c => { cursosMapPrev[c.Nome] = c; });

            for (const m of matriculasPrevisao) {
                const curso = cursosMapPrev[m.Curso];
                if (!curso) continue;

                const whereAlunoPrev = {
                    [Op.or]: [
                        { aluno_id: m.id },
                        { aluno: m.Nome, aluno_id: null }
                    ]
                };

                if (curso.paga_mensal === 'sim') {
                    // O que já entrou (incluindo pagamentos parciais) abate a previsão
                    const recebidoMes = await Pagamentos.sum('valor', {
                        where: {
                            ...whereAlunoPrev,
                            tipo: 'mensalidade',
                            status: { [Op.in]: STATUS_RECEBIDOS },
                            data_pagamento: {
                                [Op.between]: [inicioMesStr, fimMesStr]
                            }
                        }
                    }) || 0;
                    const valorMensal = parseFloat(curso.Valor_curso) || 0;
                    if (recebidoMes < valorMensal) {
                        previsaoMesCurso += valorMensal - recebidoMes;
                    }
                } else {
                    const pendenteMes = await Pagamentos.sum('valor', {
                        where: {
                            ...whereAlunoPrev,
                            status: 'pendente',
                            tipo: { [Op.ne]: 'venda' },
                            data_vencimento: {
                                [Op.between]: [inicioMesStr, fimMesStr]
                            }
                        }
                    }) || 0;
                    if (pendenteMes > 0) {
                        previsaoMesCurso += parseFloat(pendenteMes);
                    }
                }
            }
        } catch (e) {
            console.warn("Erro ao calcular previsão do mês:", e.message);
        }

        const totalRecebido = await Pagamentos.sum('valor', {
            where: { status: { [Op.in]: STATUS_RECEBIDOS } }
        });
        const totalDinheiro = await Pagamentos.sum('valor', {
            where: {
                status: { [Op.in]: STATUS_RECEBIDOS },
                [Op.or]: [
                    { forma_pagamento: 'dinheiro' },
                    { forma_pagamento: null },
                    { forma_pagamento: '' }
                ]
            }
        });
        const totalCancelado = await Pagamentos.sum('valor', {
            where: { status: 'cancelado' }
        });

        let totalSaidas = 0;
        try {
            totalSaidas = await Saidas.sum('valor', {
                where: { status: 'pago' }
            }) || 0;
        } catch (e) {
            console.warn("Tabela Saidas não encontrada:", e.message);
            totalSaidas = 0;
        }

        const saldoCaixa = (totalRecebido || 0) - (totalCancelado || 0) - totalSaidas;

        const totalAlunos = await Matriculas.count({
            where: { Status: ['Inscrito', 'Admitido', 'Ativo'] }
        });
        const taxaInadimplencia = totalAlunos > 0 
            ? ((totalInadimplentes / totalAlunos) * 100).toFixed(1)
            : 0;

        const meses = [];
        for (let i = 5; i >= 0; i--) {
            const data = new Date();
            data.setMonth(data.getMonth() - i);
            meses.push(data);
        }

        const graficoReceitas = await Promise.all(meses.map(async (mes) => {
            const mesStr = mes.toISOString().split('T')[0].substring(0, 7);
            const inicioMes2 = `${mesStr}-01`;
            const fimMes2 = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).toISOString().split('T')[0];

            const receita = await Pagamentos.sum('valor', {
                where: {
                    status: { [Op.in]: STATUS_RECEBIDOS },
                    data_pagamento: {
                        [Op.between]: [inicioMes2, fimMes2]
                    }
                }
            });

            return {
                mes: mes.toLocaleString('pt-PT', { month: 'short' }).toUpperCase(),
                receita: receita || 0,
                previsao: Math.round((receita || 0) * 1.1)
            };
        }));

        return res.status(200).json({
            success: true,
            data: {
                totalArrecadado: totalArrecadado || 0,
                totalDinheiro: totalDinheiro || 0,
                totalAtraso: totalAtraso || 0,
                inadimplentes: totalInadimplentes,
                inadimplentesList: inadimplentesValidos,
                previsaoMes: previsaoMesCurso || 0,
                saldoCaixa: saldoCaixa || 0,
                totalSaidas: totalSaidas,
                taxaInadimplencia: parseFloat(taxaInadimplencia),
                graficoReceitas: graficoReceitas
            }
        });

    } catch (error) {
        console.error("Erro ao buscar estatísticas financeiras:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

// ========== PAGAMENTOS POR ALUNO ==========
router_pagamentos.get("/aluno/:aluno", async (req, res) => {
    try {
        var { aluno } = req.params;
        var pagamentos = await Pagamentos.findAll({
            where: { 
                [Op.or]: [
                    { aluno: { [Op.like]: `%${aluno}%` } },
                    { aluno_id: aluno }
                ]
            },
            order: [['createdAt', 'DESC']]
        });

        return res.status(200).json({
            success: true,
            count: pagamentos.length,
            data: pagamentos
        });

    } catch (error) {
        console.error("Erro ao buscar pagamentos por aluno:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

// ========== PAGAMENTOS POR STATUS ==========
router_pagamentos.get("/status/:status", async (req, res) => {
    try {
        var { status } = req.params;
        var pagamentos = await Pagamentos.findAll({
            where: { status: status },
            order: [['createdAt', 'DESC']]
        });

        return res.status(200).json({
            success: true,
            count: pagamentos.length,
            data: pagamentos
        });

    } catch (error) {
        console.error("Erro ao buscar pagamentos por status:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

// ========== DÍVIDAS POR CURSO ==========
// Lista os formandos de cursos com paga_mensal = 'sim' que têm mensalidades
// em aberto. Regras:
// - A cobrança começa no mais recente entre o início da turma e a data de
//   matrícula (quem entra a meio não deve meses anteriores).
// - A primeira mensalidade é a do mês SEGUINTE ao início da formação: quem
//   começa em Setembro só paga a partir de Outubro.
// - Os meses automáticos vão do mês seguinte ao início da cobrança até ao mês corrente,
//   limitados ao número de módulos (meses) do curso.
// - O vencimento é no dia X do mês, onde X é o dia do início da formação.
// - A mensalidade passa a dívida a partir do dia 15 do mês seguinte ao do
//   vencimento (ex.: Outubro só conta como dívida a partir de 15 de
//   Novembro). Assim o mês corrente nunca aparece em dívida.
// - Acréscimo de ACRESCIMO_ATRASO (Kz) quando a mensalidade passa a dívida.
// - O valor recebido (pago/parcial) abate os meses indicados em
//   mes_referencia; os pagamentos antigos (sem mês) abatem os meses mais
//   antigos primeiro. Quem já pagou deixa de aparecer em dívida.
// - Turmas concluídas continuam a ser cobradas.
var ACRESCIMO_ATRASO = 3000;
router_pagamentos.get("/dividas", async (req, res) => {
    try {
        var hoje = parseDateOnly(dateOnlyStr(new Date())) || new Date();
        var diaAtual = hoje.getDate();
        var mesAtual = hoje.getMonth() + 1;
        var anoAtual = hoje.getFullYear();

        // Uma mensalidade do mês (ano/mes) passa a dívida a partir do dia 15
        // do mês seguinte. Ex.: Outubro/2026 -> dívida a partir de 15/11/2026.
        function passouDia15Seguinte(ano, mes) {
            var sy = ano, sm = mes + 1;
            if (sm > 12) { sm = 1; sy++; }
            return (sy < anoAtual) ||
                (sy === anoAtual && (sm < mesAtual || (sm === mesAtual && diaAtual >= 15)));
        }

        // Turmas activas ou concluídas (as canceladas/pendentes não geram dívida)
        var turmasRelevantes = await Turmas.findAll({
            where: { Status: { [Op.in]: ['Ativa', 'Concluída'] } },
            attributes: ['Turma', 'Data_INIC', 'Status']
        });
        var nomesTurmas = turmasRelevantes.map(function (t) { return t.Turma; });
        var turmaInfo = {};
        turmasRelevantes.forEach(function (t) { turmaInfo[t.Turma] = t.Data_INIC; });

        // Cursos com paga_mensal = 'sim'
        var cursos = await Cursos.findAll({
            where: { paga_mensal: 'sim' },
            attributes: ['Nome', 'Modulos', 'Valor_curso']
        });
        var cursoInfo = {};
        cursos.forEach(function (c) {
            cursoInfo[c.Nome] = {
                Modulos: parseInt(c.Modulos) || 1,
                Valor_curso: c.Valor_curso
            };
        });

        // Formandos admitidos, activos ou já concluídos. Inscritos (que ainda
        // não foram admitidos) e desistentes ficam de fora para não gerar
        // cobranças indevidas.
        var whereMatriculas = {
            Status: { [Op.in]: ['Admitido', 'Ativo', 'Concluido'] }
        };
        if (nomesTurmas.length > 0) {
            whereMatriculas.Turma = { [Op.in]: nomesTurmas };
        } else {
            whereMatriculas.Turma = null;
        }
        var matriculas = await Matriculas.findAll({
            where: whereMatriculas
        });
        // Garantia extra: qualquer estado que indique desistência deixa de gerar dívida.
        matriculas = matriculas.filter(function (m) {
            return String(m.Status || '').trim().toLowerCase().indexOf('desist') !== 0;
        });

        // Apenas formandos em cursos com paga_mensal = 'sim'
        var matriculasComMensalidade = matriculas.filter(function (m) {
            return cursoInfo[m.Curso];
        });

        var dividas = await Promise.all(matriculasComMensalidade.map(async function (m) {
            var info = cursoInfo[m.Curso];
            var modulos = info ? info.Modulos : 1;
            var valorMensal = parseFloat(info.Valor_curso) || 0;

            var dataInicio = inicioCobranca(turmaInfo[m.Turma], m.Data_Matricula);
            var diaInicio = dataInicio.getDate();

            // Meses automáticos: do mês seguinte ao início da formação até ao
            // mês corrente, limitados ao número de módulos (meses) do curso.
            // Ex.: começar em Setembro/2026 -> primeira mensalidade Outubro/2026.
            var refsAuto = [];
            var cy = dataInicio.getFullYear();
            var cm = dataInicio.getMonth() + 2;
            if (cm > 12) { cm = 1; cy++; }
            while ((cy < anoAtual || (cy === anoAtual && cm <= mesAtual)) && refsAuto.length < modulos) {
                refsAuto.push(refKey(cy, cm));
                cm++;
                if (cm > 12) { cm = 1; cy++; }
            }

            // Pagamentos de mensalidade deste formando (casa por aluno_id ou
            // pelo nome, porque os registos antigos quase sempre têm
            // aluno_id nulo).
            var pagamentos = await Pagamentos.findAll({
                where: {
                    [Op.or]: [
                        { aluno_id: m.id },
                        { aluno: m.Nome }
                    ],
                    tipo: 'mensalidade'
                },
                attributes: ['id', 'data_pagamento', 'data_vencimento', 'valor', 'status', 'mes_referencia']
            });

            var recebidoPorRef = {};
            var saldoAntigo = 0;

            pagamentos.forEach(function (p) {
                if (p.status !== 'pago' && p.status !== 'parcial') return;
                var v = parseFloat(p.valor) || 0;
                var ref = normalizeRef(p.mes_referencia);
                if (ref) {
                    recebidoPorRef[ref] = (recebidoPorRef[ref] || 0) + v;
                } else {
                    // Pagamento antigo sem mês de referência: abate os meses
                    // mais antigos primeiro.
                    saldoAntigo += v;
                }
            });

            // Meses automáticos + meses com pagamento explícito.
            var refs = refsAuto.slice();
            Object.keys(recebidoPorRef).forEach(function (ref) {
                if (refs.indexOf(ref) === -1) refs.push(ref);
            });
            refs.sort();

            // 1) Aplicar pagamentos com mês explícito ao respectivo mês. O
            //    excedente passa para os meses mais antigos.
            var estado = {};
            refs.forEach(function (ref) {
                var recebido = recebidoPorRef[ref] || 0;
                var aplicado = Math.min(recebido, valorMensal);
                saldoAntigo += Math.max(0, recebido - aplicado);
                estado[ref] = { base: valorMensal, aplicado: aplicado };
            });

            // 2) Pagamentos antigos (sem mês) abatem os meses mais antigos.
            refs.forEach(function (ref) {
                var e = estado[ref];
                if (!e) return;
                var falta = Math.max(0, e.base - e.aplicado);
                if (saldoAntigo > 0 && falta > 0) {
                    var usar = Math.min(saldoAntigo, falta);
                    saldoAntigo -= usar;
                    e.aplicado += usar;
                }
            });

            var meses = [];
            refs.forEach(function (ref) {
                var e = estado[ref];
                var partes = ref.split('-');
                var y = parseInt(partes[0]);
                var mo = parseInt(partes[1]);
                var venc = vencimentoDoMes(y, mo, diaInicio);
                var vencStr = dateOnlyStr(venc);
                var pago = e.aplicado >= (e.base - 0.01);
                var falta = Math.max(0, e.base - e.aplicado);
                var vencida = !pago && passouDia15Seguinte(y, mo);
                var acrescimo = vencida ? ACRESCIMO_ATRASO : 0;
                var valorMes = falta + acrescimo;

                if (pago || !vencida) return;

                meses.push({
                    ref_mes: ref,
                    label: labelDoMes(y, mo),
                    data_vencimento: vencStr,
                    valor: parseFloat(valorMes.toFixed(2)),
                    valor_base: parseFloat(e.base.toFixed(2)),
                    valor_pago: parseFloat(e.aplicado.toFixed(2)),
                    acrescimo: acrescimo,
                    status: 'vencida',
                    pago: false,
                    vencida: true,
                    // Chave única por formando/mês (evita keys `null` repetidas no React)
                    id: ref
                });
            });

            if (meses.length === 0) return null;

            var totalDivida = meses.reduce(function (s, mm) { return s + mm.valor; }, 0);

            return {
                id: m.id,
                aluno: m.Nome,
                aluno_id: m.id,
                curso: m.Curso,
                turma: m.Turma,
                telefone: m.Telefone,
                modulos_curso: modulos,
                total_meses_devidos: meses.length,
                total_divida: parseFloat(totalDivida.toFixed(2)),
                meses: meses,
                pagamentos: pagamentos.map(function (p) { return p.get({ plain: true }); })
            };
        }));

        var data = dividas.filter(Boolean);

        var totalDevedores = data.length;
        var mesesSet = {};
        data.forEach(function (d) {
            (d.meses || []).forEach(function (m) { mesesSet[m.ref_mes] = true; });
        });
        var totalMesesDivida = Object.keys(mesesSet).length;
        var totalValorDivida = data.reduce(function (s, d) { return s + d.total_divida; }, 0);

        return res.status(200).json({
            success: true,
            total_devedores: totalDevedores,
            total_meses_divida: totalMesesDivida,
            total_valor_divida: parseFloat(totalValorDivida.toFixed(2)),
            data: data
        });
    } catch (error) {
        console.error("Erro ao buscar dívidas:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

// ========== BUSCAR PAGAMENTO POR ID ==========
router_pagamentos.get("/:id", async (req, res) => {
    try {
        var { id } = req.params;
        var pagamento = await Pagamentos.findByPk(id);

        if (!pagamento) {
            return res.status(404).json({
                success: false,
                message: "Pagamento não encontrado"
            });
        }

        return res.status(200).json({
            success: true,
            data: pagamento
        });
    } catch (error) {
        console.error("Erro ao buscar pagamento:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

module.exports = router_pagamentos;
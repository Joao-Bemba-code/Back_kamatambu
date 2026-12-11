// Limitador de pedidos simples, em memória, sem dependências externas.
// Serve para travar ataques de força bruta no login/registo/recuperação.
// Nota: em produção com várias instâncias, usar Redis ou um serviço dedicado.

function obterIp(req) {
    var forwarded = req.headers['x-forwarded-for'];
    if (forwarded) return String(forwarded).split(',')[0].trim();
    return req.ip || req.connection?.remoteAddress || 'desconhecido';
}

function createRateLimiter(options) {
    var config = options || {};
    var windowMs = config.windowMs || 60 * 1000;
    var max = config.max || 10;
    var message = config.message || 'Demasiadas tentativas. Tenta novamente mais tarde.';
    var registos = new Map();

    // Limpeza periódica para não crescer indefinidamente.
    var timer = setInterval(function () {
        var agora = Date.now();
        for (var entry of registos.entries()) {
            var chave = entry[0];
            var dados = entry[1];
            if (agora - dados.inicio > windowMs) registos.delete(chave);
        }
    }, windowMs);
    if (timer.unref) timer.unref();

    return function rateLimit(req, res, next) {
        var chave = obterIp(req);
        var agora = Date.now();
        var dados = registos.get(chave);

        if (!dados || agora - dados.inicio > windowMs) {
            dados = { inicio: agora, total: 0 };
            registos.set(chave, dados);
        }

        dados.total += 1;

        if (dados.total > max) {
            var restante = Math.ceil((windowMs - (agora - dados.inicio)) / 1000);
            res.set('Retry-After', String(Math.max(restante, 1)));
            return res.status(429).json({ success: false, message: message });
        }

        return next();
    };
}

module.exports = { createRateLimiter: createRateLimiter };

var express = require("express");
var router_upload = express.Router();
var multer = require("multer");
var path = require("path");
var fs = require("fs");

var UPLOAD_DIR = path.join(__dirname, "..", "uploads");
try { fs.mkdirSync(UPLOAD_DIR, { recursive: true }); } catch (_) {}

var EXTENSOES_PERMITIDAS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif"
};

var storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOAD_DIR);
  },
  filename: function (req, file, cb) {
    var ext = EXTENSOES_PERMITIDAS[file.mimetype] || ".bin";
    var name = Date.now() + "-" + Math.round(Math.random() * 1e9) + ext;
    cb(null, name);
  }
});

var upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: function (req, file, cb) {
    if (!EXTENSOES_PERMITIDAS[file.mimetype]) {
      return cb(new Error("Apenas imagens (JPG, PNG, WEBP, GIF) são permitidas"));
    }
    cb(null, true);
  }
});

router_upload.post("/", upload.single("image"), function (req, res) {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "Nenhuma imagem enviada" });
  }
  // BASE_URL deve apontar para o endereço público desta API (ex.: https://api.exemplo.com).
  // Em desenvolvimento, cai para o host real do pedido.
  var baseUrl = (process.env.BASE_URL || (req.protocol + "://" + req.get("host"))).replace(/\/$/, "");
  var url = baseUrl + "/uploads/" + req.file.filename;
  return res.status(200).json({ success: true, url: url });
});

router_upload.use(function (err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ success: false, message: "Imagem demasiado grande (máx. 5MB)" });
    }
    return res.status(400).json({ success: false, message: "Erro no upload da imagem" });
  }
  if (err) {
    return res.status(400).json({ success: false, message: err.message || "Erro no upload" });
  }
  next();
});

module.exports = router_upload;

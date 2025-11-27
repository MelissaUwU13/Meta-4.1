const jwt = require("jsonwebtoken");

// Rutas públicas que no requieren token
const RUTAS_PUBLICAS = [
  "/auth/google/login",
  "/auth/google/callback",
  "/public/service",
];

function autorizacionMiddleware(req, res, next) {
  try {
    const rutaActual = req.path;

    // Permitir rutas públicas
    if (RUTAS_PUBLICAS.some(ruta => rutaActual.startsWith(ruta))) {
      return next();
    }

    // Obtener token en cookie (nombre correcto)
    const tokenSesion = req.cookies?.access_token;

    if (!tokenSesion) {
      return res.status(401).json({ error: "Falta el token de sesión" });
    }

    // Leer encabezado CSRF correctamente
    const csrfHeader = req.get("x-csrf-token");

    if (!csrfHeader) {
      return res.status(403).json({ error: "Falta el encabezado CSRF" });
    }

    let datosToken;

    try {
      datosToken = jwt.verify(tokenSesion, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ error: "Token inválido o expirado" });
    }

    if (datosToken.csrfToken !== csrfHeader) {
      return res.status(403).json({ error: "CSRF token inválido" });
    }

    req.usuario = datosToken;
    next();
  } catch (err) {
    console.error("Error en el middleware de autorización:", err);
    res.status(500).json({ error: "Error de autorización" });
  }
}

module.exports = autorizacionMiddleware;

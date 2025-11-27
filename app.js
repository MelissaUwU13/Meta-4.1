require("dotenv").config();

const express = require("express");
const cookieParser = require("cookie-parser");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const { google } = require("googleapis");
const autorizacionMiddleware = require("./middleware/autorizacion");

// Rutas
const directorsRoutes = require("./routes/directors");
const actorsRoutes = require("./routes/actors");
const movieActorsRoutes = require("./routes/movieActors");
const movieRoutes = require("./routes/movies");

// Base de datos
const db = require("./models");
db.sequelize.sync();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

// ================================
//   GOOGLE OAUTH - RUTAS PÚBLICAS
// ================================

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URL
);

console.log("REDIRECT CONFIG = ", process.env.GOOGLE_REDIRECT_URL);


// CSRF
function generarTokenCSRF() {
  return crypto.randomBytes(32).toString("hex");
}

app.get("/auth/google/login", (req, res) => {
  const csrfToken = generarTokenCSRF();

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: "offline",
    scope: [
      "https://www.googleapis.com/auth/userinfo.profile",
      "https://www.googleapis.com/auth/userinfo.email",
    ],
    state: csrfToken,
  });

  res.cookie("oauth_csrf", csrfToken, {
    httpOnly: true,
    sameSite: "lax",
  });

  res.redirect(authUrl);
});

// CALLBACK
app.get("/auth/google/callback", async (req, res) => {
  try {
    const { code, state } = req.query;

    if (state !== req.cookies.oauth_csrf) {
      return res.status(400).json({ error: "CSRF token inválido." });
    }

    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
    const { data } = await oauth2.userinfo.get();

    // ⬇️ IMPORTANTE: cargar modelo
    const { AllowedUsers } = require("./models");

    // ⬇️ BUSCAR SI EL CORREO ESTÁ PERMITIDO
    const permitido = await AllowedUsers.findOne({
      where: { email: data.email }
    });

    if (!permitido) {
      return res.status(403).send("Acceso denegado ❌");
    }

    // Si está permitido → generar tokens
    const nuevoTokenCSRF = generarTokenCSRF();

    const tokenAcceso = jwt.sign(
      {
        email: data.email,
        name: data.name,
        csrfToken: nuevoTokenCSRF,
      },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    res.cookie("access_token", tokenAcceso, {
      httpOnly: true,
      sameSite: "lax",
    });

    res.cookie("csrf_token", nuevoTokenCSRF, {
      httpOnly: false,
      sameSite: "lax",
    });

    res.send("Acceso concedido ✔️ Bienvenido: " + data.email);
  } catch (error) {
    console.error("Error en callback de Google:", error);
    res.status(500).json({ error: "Error en autenticación" });
  }
});

// =====================================
//   AHORA SI APLICAMOS EL MIDDLEWARE
// =====================================
app.use(autorizacionMiddleware);

// rutas privadas API
app.use("/api/movies", movieRoutes);
app.use("/api/directors", directorsRoutes);
app.use("/api/actors", actorsRoutes);
app.use("/api/movie-actors", movieActorsRoutes);

// Home
app.get("/", (req, res) => {
  res.json({ message: "CineBase API - alive 🎬" });
});

// Server
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Servidor en http://localhost:${PORT}`);
});

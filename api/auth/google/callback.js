import { google } from "googleapis";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

// Solo para verificar:
console.log("REDIRECT URL:", process.env.GOOGLE_REDIRECT_URL);
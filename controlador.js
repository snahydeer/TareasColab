// =============================
// 🟢 CONFIGURACIÓN SERVIDOR HTTPS + HTTP
// =============================

const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const express = require('express');

const app = express();

// =============================
// 📁 SERVIR ARCHIVOS ESTÁTICOS
// =============================
// Ajusta estas rutas según tus carpetas
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use('/vista', express.static(path.join(__dirname, 'vista')));

// =============================
// 📄 RUTA PRINCIPAL
// =============================
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// =============================
// 🔐 SERVIDOR HTTPS PRINCIPAL
// =============================
// Usa los certificados generados por mkcert
const httpsOptions = {
  key: fs.readFileSync(path.join(__dirname, 'localhost-key.pem')),
  cert: fs.readFileSync(path.join(__dirname, 'localhost.pem'))
};

// Crear servidor HTTPS en el puerto 3001
https.createServer(httpsOptions, app).listen(3001, () => {
  console.log('✅ Servidor HTTPS activo en https://localhost:3001');
});

// =============================
// 🌐 SERVIDOR HTTP → REDIRECCIÓN A HTTPS
// =============================
// Este pequeño servidor escucha en HTTP (3000)
// y redirige todas las peticiones hacia HTTPS (3001)
const httpApp = express();

httpApp.use((req, res) => {
  const host = req.headers.host.replace(/:\d+$/, ''); // elimina el puerto actual
  const redirectUrl = `https://${host}:3001${req.url}`;
  console.log(`🔁 Redirigiendo: ${req.protocol}://${req.headers.host}${req.url} → ${redirectUrl}`);
  res.redirect(301, redirectUrl); // redirección permanente
});

http.createServer(httpApp).listen(3000, () => {
  console.log('➡️  Servidor HTTP redirigiendo de http://localhost:3000 → https://localhost:3001');
});

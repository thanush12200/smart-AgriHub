const { Server } = require('socket.io');
const { isAllowedOrigin } = require('../config/allowedOrigins');

let io;

const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
      methods: ['GET', 'POST']
    },
    // Browsers do not apply the CORS rules to a WebSocket, so the server has to refuse it itself.
    allowRequest: (req, callback) => callback(null, isAllowedOrigin(req.headers.origin))
  });

  io.on('connection', (socket) => {
    socket.on('join_region', (region) => {
      if (region) socket.join(`region:${region.toLowerCase()}`);
    });
  });

  return io;
};

const emitWeatherAlerts = (region, alerts) => {
  if (!io || !alerts?.length) return;
  io.to(`region:${region.toLowerCase()}`).emit('weather_alerts', alerts);
};

module.exports = { initSocket, emitWeatherAlerts };

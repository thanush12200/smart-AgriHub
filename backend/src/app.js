require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const { StatusCodes } = require('http-status-codes');
const swaggerSpec = require('./config/swagger');
const { isAllowedOrigin } = require('./config/allowedOrigins');

const authRoutes = require('./routes/authRoutes');
const cropRoutes = require('./routes/cropRoutes');
const fertilizerRoutes = require('./routes/fertilizerRoutes');
const chatRoutes = require('./routes/chatRoutes');
const weatherRoutes = require('./routes/weatherRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const adminRoutes = require('./routes/adminRoutes');
const governmentSchemeRoutes = require('./routes/governmentSchemeRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const predictionRoutes = require('./routes/predictionRoutes');
const journalRoutes = require('./routes/journalRoutes');
const announcementRoutes = require('./routes/announcementRoutes');

const { notFound, errorHandler } = require('./middleware/errorHandler');
const ApiError = require('./utils/ApiError');

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"]
      }
    }
  })
);
app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) return callback(null, true);
      return callback(new ApiError(StatusCodes.FORBIDDEN, `Origin not allowed: ${origin}`));
    }
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false
  })
);

const healthCheck = (req, res) => {
  res.status(200).json({ status: 'ok', service: 'smart-agri-backend' });
};
app.get('/health', healthCheck);
app.get('/api/v1/health', healthCheck);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/crop', cropRoutes);
app.use('/api/v1/fertilizer', fertilizerRoutes);
app.use('/api/v1/chatbot', chatRoutes);
app.use('/api/v1/weather', weatherRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/schemes', governmentSchemeRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/predictions', predictionRoutes);
app.use('/api/v1/journal', journalRoutes);
app.use('/api/v1/announcements', announcementRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;

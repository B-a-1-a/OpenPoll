const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const rateLimit = require('express-rate-limit');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: (process.env.RATE_LIMIT_WINDOW_MINUTES || 1) * 60 * 1000,
  max: process.env.RATE_LIMIT_MAX_REQUESTS || 5,
  message: 'Too many requests from this IP, please try again later.'
});

app.use('/api/', limiter);

// Import routes
const presenceRoutes = require('./routes/presence');
const uniquenessRoutes = require('./routes/uniqueness');
const pollPassRoutes = require('./routes/pollPass');

// Use routes
app.use('/api', presenceRoutes);
app.use('/api', uniquenessRoutes);
app.use('/api', pollPassRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: Date.now() });
});

app.listen(PORT, () => {
  console.log(`OpenPoll Verification Service running on port ${PORT}`);
});


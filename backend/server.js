import dotenv from 'dotenv';
dotenv.config({ override: true });

// Global catch-all for unhandled promises and exceptions (Prevents Node.js from crashing)
process.on('uncaughtException', (err) => {
  console.error('🔥 UNCAUGHT EXCEPTION: Node process would have crashed. Error:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('🔥 UNHANDLED REJECTION: Node process would have crashed. Reason:', reason);
});

import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.js';
import transactionRoutes from './routes/transaction.js';
import budgetRoutes from './routes/budget.js';
import savingsRoutes from './routes/savings.js';
import categoryRoutes from './routes/category.js';
import recurringRoutes from './routes/recurring.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;

app.set('trust proxy', 1);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const allowed = [
      'http://localhost:3000',
      'http://localhost:5173',
      process.env.FRONTEND_URL
    ].filter(Boolean);
    if (allowed.includes(origin) || origin.endsWith('.vercel.app')) {
      return callback(null, true);
    }
    return callback(null, true);
  },
  credentials: true
}));
app.use(cookieParser());
app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/transaction', transactionRoutes);
app.use('/api/budget', budgetRoutes);
app.use('/api/savings', savingsRoutes);
app.use('/api/category', categoryRoutes);
app.use('/api/recurring', recurringRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'Budget Buddy API' });
});

// Serve static frontend assets when running as a monolithic server
if (!process.env.VERCEL) {
  const frontendDist = path.resolve(__dirname, '..', 'frontend', 'dist');
  app.use(express.static(frontendDist));

  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

// Global Error Handler Middleware
app.use((err, req, res, next) => {
  console.error('🔥 EXPRESS ERROR:', err.stack || err.message || err);
  res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went critically wrong'
  });
});

if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Budget Buddy Server running on port ${PORT}`);
  });
}

export default app;

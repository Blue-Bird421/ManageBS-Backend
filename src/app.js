import express from 'express';
import cors from 'cors';
import transactionRoutes from './routes/transactions.js';

const app = express();

// app.use(cors({
//   origin: 'https://managebs-frontend.onrender.com'
// }));
app.use(cors());
app.use(express.json());

app.use('/api/transactions', transactionRoutes);

export default app;
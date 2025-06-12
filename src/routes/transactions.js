import { Router } from 'express';
import { TransactionController } from '../controllers/TransactionController.js';
import { authMiddleware } from '../middlewares/auth.js';
import multer from 'multer';

const router = Router();
const transactionController = new TransactionController();
const upload = multer({ storage: multer.memoryStorage() });

// router.use(authMiddleware);

router.post('/statement', upload.single('file'), transactionController.uploadStatement);
// router.get('/', transactionController.getTransactions);
// router.post('/:transactionId/bill', transactionController.uploadBill);
// router.delete('/:transactionId/bill', transactionController.deleteBill);
router.get('/test', transactionController.test);

export default router;
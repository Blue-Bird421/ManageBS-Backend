import { TransactionService } from '../services/TransactionService.js';
import { supabase } from '../config/supabase.js';

const transactionService = new TransactionService();

export class TransactionController {
  async uploadStatement(req, res) {
    try {
      const { fileName, userId, statementId } = req.body;
      await transactionService.uploadStatement(fileName, userId, statementId);
      res.status(200).json({ message: 'Statement uploaded successfully'});
    } catch (error) {
      console.error(`Error in uploadStatement: ${error.message}`);
      res.status(500).json({ error: 'Failed to upload statement' });
    }
  }
  
  test(req, res) {
    res.json({ message: 'Test endpoint' });
  }
}
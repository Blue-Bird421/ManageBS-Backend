import { TransactionService } from '../services/TransactionService.js';
import { supabase } from '../config/supabase.js';

const transactionService = new TransactionService();

export class TransactionController {
  async uploadStatement(req, res) {
    try {
      // console.log(req.file);
      const userId = req.body.userId;
      // const userId = "7e398ee8-760e-41df-9b95-73f3c3576c07";

      // if (!req.file) {
      //   return res.status(400).json({ error: 'No file provided' });
      // }

      const transactions = await transactionService.uploadStatement(userId, req.body.fileName);
      // res.status(200).json(transactions);
      res.status(200).json({ message: 'Statement uploaded successfully'});
    } catch (error) {
      console.error(`Error in uploadStatement: ${error.message}`);
      res.status(500).json({ error: 'Failed to upload statement' });
    }
  }

  /* 
  async getTransactions(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const transactions = await transactionService.getTransactions(userId);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch transactions' });
    }
  }
  
  async uploadBill(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { transactionId } = req.params;
      const { bill } = req.body;

      await transactionService.uploadBill(transactionId, userId, bill);
      res.json({ message: 'Bill uploaded successfully' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to upload bill' });
    }
  }

  async deleteBill(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { transactionId } = req.params;
      await transactionService.deleteBill(transactionId, userId);
      res.json({ message: 'Bill deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete bill' });
    }
  } 
  */
  
  test(req, res) {
    res.json({ message: 'Test endpoint' });
  }
}
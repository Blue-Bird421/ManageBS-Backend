import { supabase } from '../config/supabase.js';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

// Function to run a Python script for a given PDF file
function runGeminiScript(userId) {
  const __dirname = import.meta.dirname;
  const scriptPath = path.resolve(__dirname, `../util/parser/gemini.py`);

  return new Promise((resolve, reject) => {
    const process = spawn("python", [scriptPath, userId]);

    process.stdout.on("data", (data) => {
      console.log(`Output for ${userId}: ${data}`);
    });

    process.stderr.on("data", (data) => {
      console.error(`Error for ${userId}: ${data}`);
    });

    process.on("close", (code) => {
      if (code === 0) {
        resolve(`Process for ${userId} completed successfully.`);
      } else {
        reject(`Process for ${userId} exited with code ${code}.`);
      }
    });
  });
}


export class TransactionService {
  async uploadStatement(userId, file) {
    // Define the file path
    const filePath = path.resolve('src/util/parser', `${userId}.pdf`);
    // console.log(`File path: ${filePath}`, userId);
    
    try {
      // Save the file to a temporary location
      fs.writeFileSync(filePath, file.buffer);
      console.log(`File saved to ${filePath}`);
      
      // Run the Python script and get the result
      const scriptResponse = await runGeminiScript(userId);
      console.log(scriptResponse);
      
      const json_file_path = path.resolve('src/util/parser', `${userId}.json`);
      const json_result = fs.readFileSync(json_file_path, 'utf8');
      
      if (fs.existsSync(json_file_path)) {
        fs.unlinkSync(json_file_path);
        console.log(`Temporary file ${json_file_path} deleted.`);
      }
      
      return JSON.parse(json_result);
    } catch (error) {
      console.error(`Error in uploadStatement: ${error.message}`);
      
      // Handle specific errors
      if (error.code === 'ENOENT') {
        throw new Error('Failed to save the file. Directory does not exist.');
      } else if (error.message.includes('Process for')) {
        throw new Error('Failed to process the PDF file using the Python script.');
      } else {
        throw new Error('An unexpected error occurred while uploading the statement.');
      }
    } finally {
      // Clean up the temporary file
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log(`Temporary file ${filePath} deleted.`);
      }
    }
  }
  
  /* async getTransactions(userId) {
    const query = supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: true });

    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  async uploadBill(transactionId, userId, bill) {
    const { error } = await supabase
      .from('transactions')
      .update({ bill })
      .eq('id', transactionId)
      .eq('user_id', userId);

    if (error) throw error;
  }

  async deleteBill(transactionId, userId) {
    const { error } = await supabase
      .from('transactions')
      .update({ bill: null })
      .eq('id', transactionId)
      .eq('user_id', userId);

    if (error) throw error;
  } */
}
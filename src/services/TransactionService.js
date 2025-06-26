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

async function testSupabaseConnection() {
  const { data, error } = await supabase.storage.listBuckets();
  if (error) {
    console.log('Supabase connection failed:', error);
  } else {
    console.log('Supabase connection successful. Buckets:', data);
  }
}



export class TransactionService {
  async uploadStatement(fileName, userId, statementId) {
    // Define the file path
    const filePath = path.resolve('src/util/parser', `${userId}.pdf`);

    await testSupabaseConnection();

    const { data, error } = await supabase.storage
      .from('statements')
      .download(`${userId}/${fileName}`);
    if (error) {
      throw new Error('File not found in storage: ', error);
    }
    if (!data) {
      throw new Error('No data returned from Supabase storage download.');
    }

    // Convert Blob to Buffer
    const arrayBuffer = await data.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Write the downloaded file to filePath
    fs.writeFileSync(filePath, buffer);
    console.log(`File saved to ${filePath}`);

    try {
      // Run the Python script and get the result
      const scriptResponse = await runGeminiScript(userId);
      console.log(scriptResponse);

      const json_file_path = path.resolve('src/util/parser', `${userId}.json`);
      const json_result = fs.readFileSync(json_file_path, 'utf8');

      if (fs.existsSync(json_file_path)) {
        fs.unlinkSync(json_file_path);
        console.log(`Temporary file ${json_file_path} deleted.`);
      }

      const statementData = JSON.parse(json_result);
      const filteredData = statementData.filter(
        (item) => item.date != null
      );
      const { error: insertError } = await supabase
        .from('transactions')
        .insert(
          filteredData.map((item) => {
            const numericAmount = parseFloat(item.amount.replace('.', ',').replace(',', '.'));
            return {
              user_id: userId,
              date: item.date,
              description: item.description,
              amount: numericAmount,
              statement_id: statementId
            };
          })
        );
      if (insertError) {
        console.error('Error inserting transactions:', insertError);
        throw insertError;
      }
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
      
      // Delete the file from Supabase storage
      const { error: deleteError } = await supabase.storage
        .from('statements')
        .remove([`${userId}/${fileName}`]);
      if (deleteError) {
        console.error('Error deleting file from storage: ', deleteError);
      } else {
        console.log(`File ${fileName} deleted from storage.`);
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

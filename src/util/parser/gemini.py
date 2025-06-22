import fitz  # PyMuPDF
import json
import os
import re
import sys  # Import sys for command-line arguments
from google import genai
from dotenv import load_dotenv  # Import dotenv
import shutil  # Import shutil for directory removal

# Load environment variables from .env file
load_dotenv()

# Initialize the Gemini client with the API key from the .env file
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

def extract_json(text):
    """Extracts JSON content from a string using regex."""
    match = re.search(r'\[.*\]', text, re.DOTALL)
    if match:
        return match.group(0)
    return None

def split_pdf_and_process(pdf_path, dirname):
    # Delete directory if already exists
    if os.path.exists(dirname):
        shutil.rmtree(dirname)
        print(f"Deleted existing directory: {dirname}")
    os.makedirs(dirname)

    doc = fitz.open(pdf_path)
    extracted_transactions = []
    temp_files = []
    
    for page_num in range(len(doc)):
        single_page_pdf = os.path.join(dirname, f"temp_page_{page_num + 1}.pdf")
        temp_files.append(single_page_pdf)
        
        # Save each page as a separate PDF file
        pdf_writer = fitz.open()
        pdf_writer.insert_pdf(doc, from_page=page_num, to_page=page_num)
        pdf_writer.save(single_page_pdf)
        pdf_writer.close()
        
        # Upload the single page PDF to Gemini
        uploaded_file = client.files.upload(file=single_page_pdf)
        
        # Prepare prompt for Gemini
        # prompt = '''Extract all transactions from this document. 
        #             Return JSON with keys 'date', 'description', 'amount'. Use iso format for date (YYYY-MM-DD).
        #             Make sure the sign of 'amount' is correct whether + or -.
        #             Amounts should be formatted as per the EUR currency system, using two decimal places with a comma (,) as the decimal separator and a period (.) for thousand separators, e.g., '1.500,75 EUR'.
        #             If there's a summary of all the transactions combined at the end of the document, ignore it.
        #         '''
        
        # prompt  = '''Extract all transactions from this document. 
        #             Return JSON with keys 'date', 'description', 'amount'.Read the date in the format of DD-MM-YYYY and output format as YYYY-MM-DD(ISO format).
        #             Make sure the sign of 'amount' is correct whether + or -.
        #             Amounts should be formatted as per the EUR currency system, using two decimal places with a comma (,) as the decimal separator and a period (.) for thousand separators, e.g., '1.500,75 EUR'.
        #             If there's a summary of all the transactions combined at the end of the document, ignore it.
        #             example output format- [{'date' : "YYYY-MM-DD", 'description' : "description", 'amount' : "x.xxx,xx"}]. where x is a numeric character.
        #     '''

        prompt = '''Extract all transactions from this document. 
                    Return JSON with keys 'date', 'description', 'amount'. 
                    The document uses DD-MM-YYYY format for transactions.
                    'date'(in json) should be in YYYY-MM-DD format strictly(ISO format).
                    Make sure the sign of 'amount' is correct whether + or -. Amount should be in string format.
                    Amounts should be formatted as per the EUR currency system, using two decimal places with a comma (,) as the decimal separator and a period (.) for thousand separators, e.g., '1.500,75 EUR'.
                    If there's a summary of all the transactions combined at the end of the document, ignore it.
                '''

        # Send the request to Gemini API
        response = client.models.generate_content(
            model="gemini-1.5-flash",
            contents=[uploaded_file, prompt]
        )
        
        if not response.text:
            print(f"Warning: Empty response for page {page_num+1}")
            continue
        
        json_text = extract_json(response.text)
        if not json_text:
            print(f"Warning: No valid JSON found in response for page {page_num+1}")
            continue
        
        try:
            transactions = json.loads(json_text)  # Convert response to JSON
            if isinstance(transactions, list):
                extracted_transactions.extend(transactions)  # Merge transactions
        except json.JSONDecodeError as e:
            print(f"Failed to parse JSON for page {page_num+1}: {e}")
    
    # Clean up temporary PDF files and delete the directory
    if os.path.exists(dirname):
        shutil.rmtree(dirname)
        print(f"Temporary directory {dirname} and its contents have been deleted.")
    
    return extracted_transactions

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python gemini.py <pdf_path>")
        sys.exit(1)
    
    username = sys.argv[1]

    current_path = os.path.abspath('src/util/parser') + "/"
    pdf_path = current_path +  username  + ".pdf"

    if not os.path.exists(pdf_path):
        print(f"Error: File '{pdf_path}' does not exist.")
        sys.exit(1)
    
    transactions = split_pdf_and_process(pdf_path, username)

    output_file = username + ".json"
    output_file_path = current_path + output_file

    with open(output_file_path, "w", encoding="utf-8") as file:
        json.dump(transactions, file, ensure_ascii=False, indent=2)
    
    print(f"Transactions have been saved to {output_file}")
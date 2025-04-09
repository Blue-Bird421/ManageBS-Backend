export class Transaction {
  constructor({ id, user_id, date, description, amount, merchant_name, bill, created_at }) {
    this.id = id;
    this.user_id = user_id;
    this.date = date;
    this.description = description;
    this.amount = amount;
    this.merchant_name = merchant_name;
    this.bill = bill;
    this.created_at = created_at;
  }

  static fromSupabase(data) {
    return new Transaction({
      id: data.id,
      user_id: data.user_id,
      date: data.date,
      description: data.description,
      amount: data.amount,
      merchant_name: data.merchant_name,
      bill: data.bill,
      created_at: data.created_at,
    });
  }
}
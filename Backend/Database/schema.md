Schema:
1. customers        (customer_id, name, age, job_type, region, segment, is_active)
2. accounts         (account_id, customer_id, type, balance, open_date, status)
3. transactions     (transaction_id, account_id, date, datetime, amount, category, merchant)
4. support_tickets  (ticket_id, customer_id, account_id, issue_type, sentiment, resolution_time)
5. data_dictionary  (metric_name, table, formula_definition, description, notes)

Relationships:
- accounts.customer_id links to customers.customer_id
- transactions.account_id links to accounts.account_id
- support_tickets.customer_id links to customers.customer_id
- support_tickets.account_id links to accounts.account_id (nullable — ~22% are NULL)

Rules:
- Use only the tables provided.
- Return ONLY the SQL query. No markdown, no explanations.
- Ensure the query is valid SQLite.
- Always LEFT JOIN support_tickets to accounts (account_id is nullable).
- Always LEFT JOIN customers to accounts (not all customers have accounts).
- Never JOIN data_dictionary — it is a reference/metadata table only.
- amount is always positive; use category to determine credit vs debit.
- category = 'Salary' is income; all other categories are expenditure.
- resolution_time unit is hours (range: 1–120).
- For time-of-day filtering, use the datetime column (format: YYYY-MM-DD HH:MM).
- To reach transactions from customers, always go customers → accounts → transactions.
- Negative sentiment tickets always belong to customers with Frozen or Under Review accounts.
- segment values: Platinum, Gold, Silver — do not derive from other columns.
- status values: Active, Frozen, Under Review.
- account type values: Savings, Checking, Credit Card.
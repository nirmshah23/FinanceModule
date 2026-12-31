# Store linked finance records together

Claims and Invoice Processing previously had independent browser databases and resets. Keep Claims, Finance Ledger and Invoice Processing in one database so each settlement or reversal can update all affected records in one transaction. Reset the linked demo records together to prevent orphaned invoices or incorrect outstanding balances.

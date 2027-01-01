# Finance Management

Finance tracks what the payer owes each payee and what it can recover from that payee.

## Language

**Finance Ledger**:
The record of claim amounts that enter Finance when claims reach Ready to Pay.

**Ledger Entry**:
The record of one claim in the **Finance Ledger**. A claim can have only one outstanding entry.

**Available Claim**:
A claim in the **Finance Ledger** that can be added to a **Draft Invoice**. Selecting the claim alone leaves it available.

**Cleared**:
The claim status reached at invoice posting. A partially recovered claim remains Cleared while its remaining balance becomes available again.

**Remittance Ready**:
The claim status indicating that remittance advice is ready to send after full settlement, including settlement without disbursement.

**Recovery Allocation**:
The amount from one positive claim applied to one negative claim on the same invoice.

**Claim Payable Amount**:
The signed amount available for settlement on a claim. A positive amount is owed to the payee and a negative amount represents a recovery.

**Claim Invoice**:
A group of claims for one **Payee**, possibly across multiple health plans, presented together for settlement.

**Payee**:
The person or organization identified by a single Payee ID across Claims, the **Finance Ledger** and Invoice Processing. Each payee has a preferred payment method.

**Received Date**:
The date the payer first received the claim. Partial recovery leaves this date unchanged.

**Original Claim Amount**:
The signed claim amount before any settlement or recovery.

**Outstanding Payable Amount**:
The portion of the **Original Claim Amount** still open for settlement. This is the **Claim Payable Amount** used on the next invoice.

**Draft Invoice**:
An editable invoice that reserves its claims exclusively until removal, deletion or posting.

**Posted Invoice**:
An invoice with a fixed record of the amounts submitted for settlement.

**Manual Invoice**:
An invoice entered directly in Invoice Processing without underlying claims.

**Invoice Net Amount**:
The sum of the **Claim Payable Amount** for each claim included in a **Claim Invoice**.

import {MaintenanceDebt} from './maintenance-debt-v137.mjs';
export class ReconciledDebt extends MaintenanceDebt{
 reconcile(result){if(!Number.isSafeInteger(result.removed)||!Number.isSafeInteger(result.bytes)||result.removed<this.debt.removed||result.bytes<this.debt.bytes)throw Error('receipt regression');this.debt.removed=result.removed;this.debt.bytes=result.bytes;this.save();}
}

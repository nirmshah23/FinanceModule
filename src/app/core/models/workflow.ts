import type { Invoice } from './invoice';
﻿export type WorkItem = {
  id: string;
  queueId: string;
  days: number;
  healthPlan: string;
  paymentDueDate: string;
} & (
  | {
      payee: string;
      payeeId?: string;
      receivedDate?: string;
      ledger?: { balance: number; reserved?: string; settled?: boolean };
      transitions?: { status: string; invoice: string; date: string }[];
      member?: never;
      paymentAmountCents: number;
      paymentDate: string | null;
      fundTransferDate: string | null;
      remittanceSent: boolean;
    }
  | {
      member: string;
      payee?: never;
      paymentDueCents: number;
      paymentReceivedCents: number;
      isAdjustment: boolean;
      validated: boolean;
      posted: boolean;
    }
);
export type GoalDirection = 'higher' | 'lower';
export interface Plan {
  direction?: GoalDirection;
  goal?: number;
}
export interface TaskDetails {
  description: string;
  dueDate: string;
  assigneeId: string;
}
export interface QueueTask extends TaskDetails {
  id: string;
  key: string;
  title: string;
  done: boolean;
}
export interface WorkflowState {
  drafts: Invoice[];
  tasks: QueueTask[];
  items: WorkItem[];
  plans: Record<string, Plan>;
}

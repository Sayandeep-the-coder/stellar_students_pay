import { create } from 'zustand';

export type PaymentStep =
  | 'idle'
  | 'resolving'
  | 'entering_amount'
  | 'entering_pin'
  | 'processing'
  | 'success'
  | 'failed';

interface ReceiverInfo {
  stellar_address: string;
  account_id: string;
  name?: string;
  college?: string;
}

interface PaymentState {
  step: PaymentStep;
  receiver: ReceiverInfo | null;
  amountINR: number;
  amountXLM: number;
  memo: string;
  txHash: string | null;
  error: string | null;
  setStep: (step: PaymentStep) => void;
  setReceiver: (receiver: ReceiverInfo | null) => void;
  setAmount: (inr: number, xlm: number) => void;
  setMemo: (memo: string) => void;
  setTxHash: (hash: string | null) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const usePaymentStore = create<PaymentState>((set) => ({
  step: 'idle',
  receiver: null,
  amountINR: 0,
  amountXLM: 0,
  memo: '',
  txHash: null,
  error: null,
  setStep: (step) => set({ step }),
  setReceiver: (receiver) => set({ receiver }),
  setAmount: (amountINR, amountXLM) => set({ amountINR, amountXLM }),
  setMemo: (memo) => set({ memo }),
  setTxHash: (txHash) => set({ txHash }),
  setError: (error) => set({ error }),
  reset: () => set({
    step: 'idle',
    receiver: null,
    amountINR: 0,
    amountXLM: 0,
    memo: '',
    txHash: null,
    error: null
  }),
}));

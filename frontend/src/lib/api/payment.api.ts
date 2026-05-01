import api from './axios';

export const paymentApi = {
  pay: (data: { receiverStellarId: string; amountINR: number; walletPassword: string; memo?: string }) => 
    api.post('/pay', data),
  payQr: (data: { qrContent: string; amountINR: number; walletPassword: string; memo?: string }) => 
    api.post('/pay/qr', data),
};

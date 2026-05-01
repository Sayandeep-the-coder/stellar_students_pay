import { useEffect } from 'react';
import { toast } from 'sonner';
import { useWebSocketStore } from '../stores/websocket.store';
import { useAuthStore } from '../stores/auth.store';
import { useQueryClient } from '@tanstack/react-query';

export const useWebSocket = () => {
  const { token, user } = useAuthStore();
  const { connect, disconnect, socket } = useWebSocketStore();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (token) {
      connect(token);
    } else {
      disconnect();
    }
  }, [token]);

  useEffect(() => {
    if (!socket) return;

    socket.on('payment:received', (data) => {
      toast.success(`₹${data.amountINR} received from ${data.senderStellarId}`, {
        description: `${data.amountXLM} XLM settled on chain`,
      });
      queryClient.invalidateQueries({ queryKey: ['balance'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    });

    socket.on('cashback:earned', (data) => {
      toast(`🎉 +${data.xlmEarned} XLM cashback earned!`, {
        style: { background: '#FFD700', color: '#000' },
        description: data.message,
      });
      queryClient.invalidateQueries({ queryKey: ['balance'] });
    });

    socket.on('bonus:signup', (data) => {
      toast.success(`🎁 Signup Bonus: ${data.xlmEarned} XLM!`, {
        description: data.message,
      });
      queryClient.invalidateQueries({ queryKey: ['balance'] });
    });

    return () => {
      socket.off('payment:received');
      socket.off('cashback:earned');
      socket.off('bonus:signup');
    };
  }, [socket, queryClient]);
};

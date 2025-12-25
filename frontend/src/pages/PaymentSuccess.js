import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const sessionId = searchParams.get('session_id');
  const [status, setStatus] = useState('checking');
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (!sessionId) {
      navigate('/dashboard');
      return;
    }

    pollPaymentStatus();
  }, [sessionId]);

  const pollPaymentStatus = async () => {
    const maxAttempts = 5;
    const pollInterval = 2000;

    try {
      const response = await axios.get(
        `${API}/payments/checkout/status/${sessionId}`,
        { withCredentials: true }
      );

      if (response.data.payment_status === 'paid') {
        setStatus('success');
        return;
      }

      if (attempts < maxAttempts) {
        setAttempts(attempts + 1);
        setTimeout(pollPaymentStatus, pollInterval);
      } else {
        setStatus('timeout');
      }
    } catch (error) {
      console.error('Error checking payment status:', error);
      setStatus('error');
    }
  };

  if (status === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="p-12 text-center max-w-md">
          <Loader2 className="h-16 w-16 animate-spin text-primary mx-auto mb-6" />
          <h2 className="text-2xl font-bold text-foreground mb-3 font-sans">جارٍ التحقق من الدفع...</h2>
          <p className="text-muted-foreground font-body">الرجاء الانتظار</p>
        </Card>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="p-12 text-center max-w-md">
            <div className="mb-6">
              <div className="inline-flex p-4 rounded-full bg-green-100">
                <CheckCircle className="h-16 w-16 text-green-600" />
              </div>
            </div>
            <h2 className="text-3xl font-bold text-foreground mb-4 font-sans">تم الدفع بنجاح!</h2>
            <p className="text-lg text-muted-foreground mb-8 font-body">
              تم تأكيد حجزك وسيتم التواصل معك قريباً
            </p>
            <div className="space-y-3">
              <Button
                size="lg"
                onClick={() => navigate('/dashboard')}
                className="w-full bg-primary hover:bg-primary/90"
                data-testid="go-to-dashboard-button"
              >
                عودة إلى لوحتي
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate('/services')}
                className="w-full"
                data-testid="browse-more-services-button"
              >
                تصفح خدمات أخرى
              </Button>
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <Card className="p-12 text-center max-w-md">
        <h2 className="text-2xl font-bold text-foreground mb-3 font-sans">يرجى التحقق</h2>
        <p className="text-muted-foreground mb-6 font-body">حدث خطأ في التحقق من حالة الدفع</p>
        <Button onClick={() => navigate('/dashboard')} data-testid="back-dashboard-button">
          عودة إلى لوحتي
        </Button>
      </Card>
    </div>
  );
}

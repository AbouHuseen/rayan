import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { XCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function PaymentCancel() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="p-12 text-center max-w-md">
          <div className="mb-6">
            <div className="inline-flex p-4 rounded-full bg-red-100">
              <XCircle className="h-16 w-16 text-red-600" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-foreground mb-4 font-sans">تم إلغاء الدفع</h2>
          <p className="text-lg text-muted-foreground mb-8 font-body">
            لم يتم إتمام عملية الدفع. يمكنك المحاولة مرة أخرى.
          </p>
          <div className="space-y-3">
            <Button
              size="lg"
              onClick={() => navigate('/services')}
              className="w-full bg-primary hover:bg-primary/90"
              data-testid="try-again-button"
            >
              حاول مرة أخرى
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate('/dashboard')}
              className="w-full"
              data-testid="back-home-button"
            >
              عودة إلى لوحتي
            </Button>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}

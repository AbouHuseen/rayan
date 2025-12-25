import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Wrench, Zap, Paintbrush, Truck, Settings, Sparkles, Loader2 } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const iconMap = {
  wrench: Wrench,
  zap: Zap,
  paintbrush: Paintbrush,
  truck: Truck,
  settings: Settings,
  sparkles: Sparkles,
};

export default function ServiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    scheduled_date: '',
    address: '',
    phone: '',
    notes: ''
  });

  useEffect(() => {
    fetchService();
  }, [id]);

  const fetchService = async () => {
    try {
      const response = await axios.get(`${API}/services/${id}`);
      setService(response.data);
    } catch (error) {
      toast.error('فشل تحميل الخدمة');
      navigate('/services');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      // Check if user is authenticated
      const response = await axios.post(
        `${API}/bookings`,
        {
          service_id: id,
          ...formData
        },
        { withCredentials: true }
      );

      const booking = response.data;
      toast.success('تم إنشاء الحجز بنجاح!');

      // Proceed to payment
      const paymentResponse = await axios.post(
        `${API}/payments/checkout/session`,
        {
          booking_id: booking.booking_id,
          origin_url: window.location.origin
        },
        { withCredentials: true }
      );

      // Redirect to Stripe checkout
      window.location.href = paymentResponse.data.url;
    } catch (error) {
      if (error.response?.status === 401) {
        toast.error('يجب تسجيل الدخول أولاً');
        // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
        const redirectUrl = window.location.origin + '/dashboard';
        window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
      } else {
        toast.error('فشل إنشاء الحجز');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!service) return null;

  const IconComponent = iconMap[service.icon] || Settings;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-border/60">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="text-2xl font-bold text-primary cursor-pointer font-sans" onClick={() => navigate('/')}>
            منجز
          </div>
          <Button variant="ghost" onClick={() => navigate('/services')} data-testid="back-services-button">
            عودة للخدمات
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-6 py-12 max-w-5xl">
        <div className="grid md:grid-cols-2 gap-12">
          {/* Service Info */}
          <div>
            <Card className="p-8 sticky top-24">
              <div className="p-4 rounded-xl bg-primary/10 inline-block mb-6">
                <IconComponent className="w-16 h-16 text-primary" />
              </div>
              <h1 className="text-3xl font-bold text-foreground mb-4 font-sans">{service.name_ar}</h1>
              <p className="text-lg text-muted-foreground mb-6 leading-relaxed font-body">
                {service.description_ar}
              </p>
              <div className="p-6 rounded-xl bg-primary/5 border border-primary/20">
                <div className="text-sm text-muted-foreground mb-2 font-body">السعر يبدأ من</div>
                <div className="text-4xl font-bold text-primary">${service.price}</div>
              </div>
            </Card>
          </div>

          {/* Booking Form */}
          <div>
            <Card className="p-8">
              <h2 className="text-2xl font-bold text-foreground mb-6 font-sans">احجز خدمتك</h2>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <Label htmlFor="scheduled_date" className="font-body">التاريخ والوقت</Label>
                  <Input
                    id="scheduled_date"
                    type="datetime-local"
                    required
                    value={formData.scheduled_date}
                    onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })}
                    className="mt-2"
                    data-testid="scheduled-date-input"
                  />
                </div>

                <div>
                  <Label htmlFor="address" className="font-body">العنوان</Label>
                  <Input
                    id="address"
                    type="text"
                    required
                    placeholder="أدخل عنوانك بالكامل"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="mt-2"
                    data-testid="address-input"
                  />
                </div>

                <div>
                  <Label htmlFor="phone" className="font-body">رقم الهاتف</Label>
                  <Input
                    id="phone"
                    type="tel"
                    required
                    placeholder="مثال: +123456789"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="mt-2"
                    data-testid="phone-input"
                  />
                </div>

                <div>
                  <Label htmlFor="notes" className="font-body">ملاحظات إضافية (اختياري)</Label>
                  <Textarea
                    id="notes"
                    placeholder="أي ملاحظات أو تفاصيل تريد إضافتها"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="mt-2 min-h-[100px]"
                    data-testid="notes-input"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  size="lg"
                  className="w-full text-lg py-6 rounded-xl bg-accent hover:bg-accent/90"
                  data-testid="submit-booking-button"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      جارٍ المعالجة...
                    </>
                  ) : (
                    'احجز وادفع'
                  )}
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

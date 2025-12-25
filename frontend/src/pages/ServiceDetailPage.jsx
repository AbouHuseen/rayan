import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import Navbar from '@/components/Navbar';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ServiceDetailPage = ({ user }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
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
      console.error('Error fetching service:', error);
      toast.error('فشل في تحميل الخدمة');
    } finally {
      setLoading(false);
    }
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    
    if (!user) {
      toast.error('يجب تسجيل الدخول أولاً');
      // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
      const redirectUrl = window.location.origin + '/dashboard';
      window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
      return;
    }

    setBooking(true);
    
    try {
      const bookingResponse = await axios.post(
        `${API}/bookings`,
        {
          service_id: id,
          ...formData
        },
        { withCredentials: true }
      );

      const bookingId = bookingResponse.data.booking_id;
      
      // Create payment session
      const paymentResponse = await axios.post(
        `${API}/payments/checkout/session`,
        {
          booking_id: bookingId,
          origin_url: window.location.origin
        },
        { withCredentials: true }
      );

      // Redirect to Stripe
      window.location.href = paymentResponse.data.url;
    } catch (error) {
      console.error('Booking error:', error);
      toast.error('فشل في إنشاء الحجز');
      setBooking(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} />
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} />
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-muted-foreground">الخدمة غير موجودة</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />
      
      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-2 gap-12">
          {/* Service Info */}
          <div>
            <h1 className="font-sans font-bold text-4xl text-foreground mb-4">
              {service.name_ar}
            </h1>
            <p className="font-body text-lg text-muted-foreground leading-relaxed mb-6">
              {service.description_ar}
            </p>
            <div className="flex items-baseline gap-2 mb-8">
              <span className="font-bold text-4xl text-primary">${service.price}</span>
              <span className="text-muted-foreground">للخدمة</span>
            </div>

            <Card className="p-6 bg-primary/5 border-primary/20">
              <h3 className="font-bold text-lg mb-3">ما يتضمن:</h3>
              <ul className="space-y-2 font-body text-foreground">
                <li>• فريق محترف ومعتمد</li>
                <li>• جودة عالية في التنفيذ</li>
                <li>• ضمان على الخدمة</li>
                <li>• سرعة في الإنجاز</li>
              </ul>
            </Card>
          </div>

          {/* Booking Form */}
          <Card className="p-8">
            <h2 className="font-sans font-bold text-2xl text-foreground mb-6">
              احجز الخدمة
            </h2>
            
            <form onSubmit={handleBooking} className="space-y-6">
              <div>
                <Label htmlFor="scheduled_date">تاريخ الخدمة</Label>
                <Input
                  id="scheduled_date"
                  type="datetime-local"
                  required
                  value={formData.scheduled_date}
                  onChange={(e) => setFormData({...formData, scheduled_date: e.target.value})}
                  className="mt-2"
                  data-testid="booking-date-input"
                />
              </div>

              <div>
                <Label htmlFor="address">العنوان</Label>
                <Input
                  id="address"
                  type="text"
                  required
                  placeholder="أدخل عنوانك بالكامل"
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                  className="mt-2"
                  data-testid="booking-address-input"
                />
              </div>

              <div>
                <Label htmlFor="phone">رقم الهاتف</Label>
                <Input
                  id="phone"
                  type="tel"
                  required
                  placeholder="مثل: +963 xxx xxx xxx"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="mt-2"
                  data-testid="booking-phone-input"
                />
              </div>

              <div>
                <Label htmlFor="notes">ملاحظات إضافية (اختياري)</Label>
                <Textarea
                  id="notes"
                  placeholder="أي تفاصيل إضافية تريد إضافتها"
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  className="mt-2"
                  rows={4}
                  data-testid="booking-notes-input"
                />
              </div>

              <Button 
                type="submit" 
                className="w-full bg-accent hover:bg-accent/90 text-lg py-6 rounded-full"
                disabled={booking}
                data-testid="confirm-booking-button"
              >
                {booking ? (
                  <>
                    <Loader2 className="ml-2 h-5 w-5 animate-spin" />
                    جارٍ المعالجة...
                  </>
                ) : (
                  `احجز وادفع $${service.price}`
                )}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ServiceDetailPage;
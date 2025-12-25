import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Navbar from '@/components/Navbar';
import { Calendar, MapPin, Phone, DollarSign, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const statusMap = {
  pending: { label: 'قيد الانتظار', color: 'bg-yellow-100 text-yellow-800' },
  confirmed: { label: 'مؤكد', color: 'bg-blue-100 text-blue-800' },
  in_progress: { label: 'قيد التنفيذ', color: 'bg-purple-100 text-purple-800' },
  completed: { label: 'مكتمل', color: 'bg-green-100 text-green-800' },
  cancelled: { label: 'ملغى', color: 'bg-red-100 text-red-800' },
};

const paymentStatusMap = {
  pending: { label: 'معلق', color: 'bg-gray-100 text-gray-800' },
  paid: { label: 'مدفوع', color: 'bg-green-100 text-green-800' },
  failed: { label: 'فشل', color: 'bg-red-100 text-red-800' },
};

export default function DashboardPage({ user }) {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await axios.get(`${API}/bookings`, { withCredentials: true });
      setBookings(response.data);
    } catch (error) {
      toast.error('فشل تحميل الحجوزات');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <div className="container mx-auto px-6 py-12 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2 font-sans">مرحباً {user?.name}</h1>
          <p className="text-lg text-muted-foreground font-body">إليك ملخص حجوزاتك</p>
        </div>

        {/* CTA for new booking */}
        <Card className="p-8 mb-8 bg-gradient-to-br from-primary to-primary/80 text-white border-0">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div>
              <h2 className="text-2xl font-bold mb-2 font-sans">تحتاج خدمة جديدة؟</h2>
              <p className="text-white/90 font-body">تصفح خدماتنا واحجز الآن</p>
            </div>
            <Button
              size="lg"
              onClick={() => navigate('/services')}
              className="bg-accent hover:bg-accent/90 rounded-full px-8"
              data-testid="browse-new-services-button"
            >
              تصفح الخدمات
            </Button>
          </div>
        </Card>

        {/* Bookings */}
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-6 font-sans">حجوزاتي</h2>
          
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
          ) : bookings.length === 0 ? (
            <Card className="p-12 text-center">
              <p className="text-muted-foreground text-lg font-body">لم تقم بأي حجوزات بعد</p>
            </Card>
          ) : (
            <div className="space-y-4">
              {bookings.map((booking) => (
                <Card key={booking.booking_id} className="p-6 hover:shadow-lg" data-testid={`booking-card-${booking.booking_id}`}>
                  <div className="flex flex-col md:flex-row justify-between gap-6">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-3">
                        <h3 className="text-xl font-bold text-foreground font-sans">حجز #{booking.booking_id.slice(-6)}</h3>
                        <Badge className={statusMap[booking.status]?.color || 'bg-gray-100'}>
                          {statusMap[booking.status]?.label || booking.status}
                        </Badge>
                        <Badge className={paymentStatusMap[booking.payment_status]?.color || 'bg-gray-100'}>
                          {paymentStatusMap[booking.payment_status]?.label || booking.payment_status}
                        </Badge>
                      </div>
                      
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          <span className="font-body">{new Date(booking.scheduled_date).toLocaleString('ar')}</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          <span className="font-body">{booking.address}</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="h-4 w-4" />
                          <span className="font-body" dir="ltr">{booking.phone}</span>
                        </div>
                      </div>

                      {booking.notes && (
                        <div className="pt-2 border-t border-border">
                          <p className="text-sm text-muted-foreground font-body">
                            <span className="font-medium">ملاحظات:</span> {booking.notes}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

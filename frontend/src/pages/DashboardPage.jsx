import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Navbar from '@/components/Navbar';
import { Calendar, MapPin, Phone, Package, Loader2, Star } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const statusColors = {
  pending: 'bg-yellow-500',
  confirmed: 'bg-blue-500',
  in_progress: 'bg-purple-500',
  completed: 'bg-green-500',
  cancelled: 'bg-red-500'
};

const statusLabels = {
  pending: 'معلق',
  confirmed: 'مؤكد',
  in_progress: 'قيد التنفيذ',
  completed: 'مكتمل',
  cancelled: 'ملغي'
};

const DashboardPage = ({ user }) => {
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState({});
  const [loading, setLoading] = useState(true);
  const [reviewDialog, setReviewDialog] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  useEffect(() => {
    fetchBookings();
    fetchServices();
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await axios.get(`${API}/bookings`, { withCredentials: true });
      setBookings(response.data);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      toast.error('فشل في تحميل الحجوزات');
    } finally {
      setLoading(false);
    }
  };

  const fetchServices = async () => {
    try {
      const response = await axios.get(`${API}/services`);
      const servicesMap = {};
      response.data.forEach(service => {
        servicesMap[service.service_id] = service;
      });
      setServices(servicesMap);
    } catch (error) {
      console.error('Error fetching services:', error);
    }
  };

  const handleReview = async () => {
    try {
      await axios.post(
        `${API}/reviews`,
        {
          booking_id: selectedBooking.booking_id,
          rating,
          comment
        },
        { withCredentials: true }
      );
      toast.success('تم إضافة التقييم بنجاح');
      setReviewDialog(false);
      setComment('');
      setRating(5);
    } catch (error) {
      console.error('Error submitting review:', error);
      toast.error('فشل في إضافة التقييم');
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

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />
      
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-sans font-bold text-4xl text-foreground mb-2">
            مرحباً {user?.name}
          </h1>
          <p className="font-body text-muted-foreground">
            إليك جميع حجوزاتك
          </p>
        </div>

        {/* Bookings */}
        {bookings.length === 0 ? (
          <Card className="p-12 text-center">
            <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="font-bold text-xl text-foreground mb-2">لا توجد حجوزات بعد</h3>
            <p className="text-muted-foreground mb-6">ابدأ بحجز خدمتك الأولى</p>
            <Button onClick={() => window.location.href = '/services'}>
              تصفح الخدمات
            </Button>
          </Card>
        ) : (
          <div className="grid gap-6">
            {bookings.map((booking) => {
              const service = services[booking.service_id];
              
              return (
                <Card key={booking.booking_id} className="p-6" data-testid={`booking-card-${booking.booking_id}`}>
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-4">
                        <h3 className="font-sans font-bold text-2xl text-foreground">
                          {service?.name_ar || 'جارٍ التحميل...'}
                        </h3>
                        <Badge className={`${statusColors[booking.status]} text-white`}>
                          {statusLabels[booking.status]}
                        </Badge>
                        {booking.payment_status === 'paid' && (
                          <Badge className="bg-green-600 text-white">مدفوع</Badge>
                        )}
                      </div>
                      
                      <div className="space-y-2 font-body text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <span>{new Date(booking.scheduled_date).toLocaleString('ar-SY')}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          <span>{booking.address}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4" />
                          <span>{booking.phone}</span>
                        </div>
                        {booking.notes && (
                          <p className="text-sm mt-2">ملاحظات: {booking.notes}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-3">
                      <div className="font-bold text-2xl text-primary">
                        ${service?.price || 0}
                      </div>
                      
                      {booking.status === 'completed' && (
                        <Dialog open={reviewDialog} onOpenChange={setReviewDialog}>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              className="gap-2"
                              onClick={() => setSelectedBooking(booking)}
                              data-testid={`review-button-${booking.booking_id}`}
                            >
                              <Star className="h-4 w-4" />
                              قيّم الخدمة
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>قيّم الخدمة</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                              <div>
                                <Label>التقييم</Label>
                                <div className="flex gap-2 mt-2">
                                  {[1, 2, 3, 4, 5].map((value) => (
                                    <button
                                      key={value}
                                      onClick={() => setRating(value)}
                                      className={`text-2xl ${value <= rating ? 'text-yellow-400' : 'text-gray-300'}`}
                                    >
                                      ★
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <Label htmlFor="comment">تعليقك</Label>
                                <Textarea
                                  id="comment"
                                  value={comment}
                                  onChange={(e) => setComment(e.target.value)}
                                  placeholder="اكتب تعليقك هنا..."
                                  rows={4}
                                  className="mt-2"
                                />
                              </div>
                              <Button onClick={handleReview} className="w-full">
                                إرسال التقييم
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
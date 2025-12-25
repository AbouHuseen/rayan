import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Wrench, Zap, Paintbrush, Truck, Settings, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const services = [
  { icon: Wrench, name: 'سباكة', color: '#1D7874' },
  { icon: Zap, name: 'كهرباء', color: '#F39C12' },
  { icon: Paintbrush, name: 'دهان', color: '#E74C3C' },
  { icon: Truck, name: 'نقل أثاث', color: '#3498DB' },
  { icon: Settings, name: 'صيانة عامة', color: '#9B59B6' },
  { icon: Sparkles, name: 'تنظيف', color: '#1ABC9C' },
];

export default function LandingPage() {
  const navigate = useNavigate();

  const handleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + '/dashboard';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/20">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-border/60">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <motion.div 
            className="text-2xl font-bold text-primary font-sans"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            منجز
          </motion.div>
          <motion.div 
            className="flex gap-4"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Button 
              variant="ghost" 
              onClick={() => navigate('/services')}
              data-testid="services-link"
            >
              الخدمات
            </Button>
            <Button 
              onClick={handleLogin}
              className="rounded-full shadow-lg hover:scale-105 active:scale-95"
              data-testid="login-button"
            >
              تسجيل الدخول
            </Button>
          </motion.div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6">
        <div className="container mx-auto max-w-6xl">
          <motion.div 
            className="text-center mb-16"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground mb-6 font-sans leading-tight">
              خدمات منزلية محترفة
              <br />
              <span className="text-primary">بضغطة زر واحدة</span>
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground mb-8 font-body max-w-2xl mx-auto leading-relaxed">
              منصة منجز توفر لك أفضل المحترفين لخدمات السباكة، الكهرباء، الدهان والصيانة، مع ضمان الجودة والسعر المناسب
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg" 
                onClick={() => navigate('/services')}
                className="rounded-full text-lg px-8 py-6 shadow-xl hover:scale-105 active:scale-95 bg-accent hover:bg-accent/90"
                data-testid="browse-services-button"
              >
                تصفح الخدمات
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={handleLogin}
                className="rounded-full text-lg px-8 py-6 hover:bg-primary/5"
                data-testid="get-started-button"
              >
                ابدأ الآن
              </Button>
            </div>
          </motion.div>

          {/* Services Grid */}
          <motion.div 
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 mt-16"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
          >
            {services.map((service, index) => (
              <motion.div
                key={index}
                whileHover={{ scale: 1.05, y: -5 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <Card className="p-6 text-center cursor-pointer border-border/60 hover:border-primary/50 hover:shadow-lg bg-white/50 backdrop-blur-sm">
                  <service.icon 
                    className="w-12 h-12 mx-auto mb-3" 
                    style={{ color: service.color }}
                  />
                  <p className="text-sm font-medium text-foreground">{service.name}</p>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white/60 backdrop-blur-sm">
        <div className="container mx-auto px-6 max-w-6xl">
          <motion.h2 
            className="text-3xl md:text-4xl font-bold text-center mb-12 font-sans text-foreground"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            لماذا تختار منجز؟
          </motion.h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { title: 'محترفون موثوقون', desc: 'جميع مقدمي الخدمات معتمدون وذوي خبرة عالية' },
              { title: 'حجز سريع وسهل', desc: 'احجز خدمتك في دقائق معدودة عبر منصتنا' },
              { title: 'دفع آمن', desc: 'مدفوعات إلكترونية آمنة ومضمونة' },
            ].map((feature, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.2 }}
              >
                <Card className="p-8 h-full hover:shadow-lg border-border/60 bg-white/80">
                  <h3 className="text-xl font-bold mb-3 text-foreground font-sans">{feature.title}</h3>
                  <p className="text-muted-foreground leading-relaxed font-body">{feature.desc}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-br from-primary to-primary/80 text-white">
        <div className="container mx-auto px-6 text-center max-w-4xl">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-6 font-sans">جاهز لحجز خدمتك؟</h2>
            <p className="text-lg mb-8 opacity-90 font-body">انضم إلى آلاف العملاء الراضين</p>
            <Button 
              size="lg"
              onClick={handleLogin}
              className="rounded-full bg-accent text-white hover:bg-accent/90 text-lg px-10 py-6 shadow-2xl hover:scale-105 active:scale-95"
              data-testid="cta-register-button"
            >
              سجل مجاناً الآن
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-foreground/5 py-8">
        <div className="container mx-auto px-6 text-center text-muted-foreground font-body">
          <p>&copy; 2025 منجز. جميع الحقوق محفوظة.</p>
        </div>
      </footer>
    </div>
  );
}

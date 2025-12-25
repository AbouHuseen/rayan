import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Wrench, Zap, Paintbrush, Truck, Settings, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

const LandingPage = () => {
  const navigate = useNavigate();

  // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
  const handleLogin = () => {
    const redirectUrl = window.location.origin + '/dashboard';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  const services = [
    { icon: Wrench, name: 'سباكة', color: 'from-blue-500 to-cyan-500' },
    { icon: Zap, name: 'كهرباء', color: 'from-yellow-500 to-orange-500' },
    { icon: Paintbrush, name: 'دهان', color: 'from-pink-500 to-rose-500' },
    { icon: Truck, name: 'نقل', color: 'from-green-500 to-emerald-500' },
    { icon: Settings, name: 'صيانة', color: 'from-purple-500 to-indigo-500' },
    { icon: Sparkles, name: 'تنظيف', color: 'from-teal-500 to-cyan-500' },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-secondary/5"></div>
        
        <div className="relative max-w-7xl mx-auto px-6 py-20 md:py-32">
          <div className="text-center space-y-8">
            {/* Logo */}
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center justify-center"
            >
              <div className="h-20 w-20 rounded-2xl bg-primary flex items-center justify-center text-primary-foreground font-bold text-4xl shadow-lg shadow-primary/20">
                م
              </div>
            </motion.div>

            {/* Hero Text */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <h1 className="font-sans font-bold text-5xl md:text-6xl lg:text-7xl text-foreground tracking-tight leading-tight">
                منصة <span className="text-primary">مُنجِز</span>
              </h1>
              <p className="mt-6 text-xl md:text-2xl text-muted-foreground font-body max-w-3xl mx-auto leading-relaxed">
                احجز خدماتك المنزلية والمهنية بسهولة واحترافية
                <br />
                <span className="text-primary font-medium">سباكة • كهرباء • دهان • نقل • صيانة • تنظيف</span>
              </p>
            </motion.div>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4"
            >
              <Button 
                onClick={handleLogin}
                size="lg"
                className="bg-accent hover:bg-accent/90 text-accent-foreground rounded-full px-12 py-6 text-lg font-bold shadow-lg shadow-accent/20 hover:scale-105 active:scale-95 transition-all duration-200"
                data-testid="login-button"
              >
                ابدأ الآن
              </Button>
              
              <Button 
                onClick={() => navigate('/services')}
                variant="outline"
                size="lg"
                className="rounded-full px-12 py-6 text-lg font-bold hover:bg-primary/10 border-2 hover:border-primary transition-all duration-200"
                data-testid="browse-services-button"
              >
                تصفح الخدمات
                <ArrowLeft className="mr-2 h-5 w-5" />
              </Button>
            </motion.div>
          </div>

          {/* Services Grid */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.6 }}
            className="mt-24 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6"
          >
            {services.map((service, index) => {
              const Icon = service.icon;
              return (
                <motion.div
                  key={service.name}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, delay: 0.7 + index * 0.1 }}
                  whileHover={{ scale: 1.05, y: -5 }}
                  className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-xl border border-border/60 transition-all duration-300 cursor-pointer group"
                  onClick={() => navigate('/services')}
                >
                  <div className={`h-14 w-14 rounded-xl bg-gradient-to-br ${service.color} flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-200`}>
                    <Icon className="h-7 w-7 text-white" />
                  </div>
                  <p className="text-center font-body font-medium text-foreground">{service.name}</p>
                </motion.div>
              );
            })}
          </motion.div>

          {/* Features Section */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 1.2 }}
            className="mt-32 grid md:grid-cols-3 gap-12"
          >
            <div className="text-center space-y-4">
              <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
                <span className="text-3xl">⚡</span>
              </div>
              <h3 className="font-sans font-bold text-xl text-foreground">حجز سريع</h3>
              <p className="font-body text-muted-foreground">احجز خدمتك في دقائق معدودة</p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
                <span className="text-3xl">✅</span>
              </div>
              <h3 className="font-sans font-bold text-xl text-foreground">فريق محترف</h3>
              <p className="font-body text-muted-foreground">خبراء معتمدون في خدمتك</p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
                <span className="text-3xl">Ὃ3</span>
              </div>
              <h3 className="font-sans font-bold text-xl text-foreground">دفع آمن</h3>
              <p className="font-body text-muted-foreground">دفع إلكتروني مؤمن بالكامل</p>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-border bg-card/50 py-8 mt-20">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="font-body text-muted-foreground">
            © 2025 <span className="font-bold text-primary">مُنجِز</span> - جميع الحقوق محفوظة
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
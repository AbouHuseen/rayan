import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Navbar from '@/components/Navbar';
import { Wrench, Zap, Paintbrush, Truck, Settings, Sparkles, ArrowLeft, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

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

const ServicesPage = () => {
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      const response = await axios.get(`${API}/services`);
      setServices(response.data);
    } catch (error) {
      console.error('Error fetching services:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="font-sans font-bold text-4xl md:text-5xl text-foreground mb-4">
            خدماتنا
          </h1>
          <p className="font-body text-lg text-muted-foreground max-w-2xl mx-auto">
            نوفر لك أفضل الخدمات المنزلية والمهنية بجودة عالية وأسعار منافسة
          </p>
        </div>

        {/* Services Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((service, index) => {
            const Icon = iconMap[service.icon] || Settings;
            
            return (
              <motion.div
                key={service.service_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
              >
                <Card 
                  className="p-8 hover:border-primary/50 transition-all duration-300 cursor-pointer hover:shadow-xl group"
                  onClick={() => navigate(`/services/${service.service_id}`)}
                  data-testid={`service-card-${service.service_id}`}
                >
                  <div className="flex items-start gap-6">
                    <div className="h-16 w-16 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-200">
                      <Icon className="h-8 w-8 text-primary" />
                    </div>
                    
                    <div className="flex-1">
                      <h3 className="font-sans font-bold text-2xl text-foreground mb-2">
                        {service.name_ar}
                      </h3>
                      <p className="font-body text-muted-foreground leading-relaxed mb-4">
                        {service.description_ar}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-2xl text-primary">
                          ${service.price}
                        </span>
                        <Button 
                          size="sm" 
                          className="rounded-full"
                          data-testid={`book-button-${service.service_id}`}
                        >
                          احجز الآن
                          <ArrowLeft className="mr-2 h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ServicesPage;
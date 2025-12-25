import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { LogOut, Home, Briefcase, LayoutDashboard } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Navbar = ({ user }) => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await axios.post(`${API}/auth/logout`, {}, { withCredentials: true });
      toast.success('تم تسجيل الخروج بنجاح');
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('فشل تسجيل الخروج');
    }
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-white/20 shadow-sm">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group" data-testid="logo-link">
            <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg group-hover:scale-110 transition-transform duration-200">
              م
            </div>
            <span className="font-sans font-bold text-2xl text-foreground">منجز</span>
          </Link>

          <div className="flex items-center gap-4">
            <Link to="/" data-testid="nav-home-link">
              <Button variant="ghost" className="gap-2">
                <Home className="h-4 w-4" />
                <span>الرئيسية</span>
              </Button>
            </Link>
            
            <Link to="/services" data-testid="nav-services-link">
              <Button variant="ghost" className="gap-2">
                <Briefcase className="h-4 w-4" />
                <span>الخدمات</span>
              </Button>
            </Link>

            {user && (
              <>
                <Link to="/dashboard" data-testid="nav-dashboard-link">
                  <Button variant="ghost" className="gap-2">
                    <LayoutDashboard className="h-4 w-4" />
                    <span>لوحتي</span>
                  </Button>
                </Link>

                <Button 
                  onClick={handleLogout} 
                  variant="outline" 
                  className="gap-2"
                  data-testid="logout-button"
                >
                  <LogOut className="h-4 w-4" />
                  <span>خروج</span>
                </Button>

                <div className="flex items-center gap-2 pr-4 border-r border-border">
                  {user.picture && (
                    <img 
                      src={user.picture} 
                      alt={user.name} 
                      className="h-8 w-8 rounded-full" 
                    />
                  )}
                  <span className="font-body text-sm text-foreground">{user.name}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
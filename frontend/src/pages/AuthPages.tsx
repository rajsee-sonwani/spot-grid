import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, ChevronRight, User, Eye, EyeOff, CheckCircle2, Phone, Car, Sparkles, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const [email, setEmail] = useState('demo@spotgrid.app');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim()) {
      setErrorMessage("Enter your email.");
      return;
    }
    if (!email.includes('@') || !email.includes('.')) {
      setErrorMessage("Enter a valid email address.");
      return;
    }
    if (!password) {
      setErrorMessage("Enter your password.");
      return;
    }

    setIsAuthenticating(true);

    // Simulate network authentication latency
    setTimeout(() => {
      setIsAuthenticating(false);

      if (email.includes('operator')) {
        login(email, 'AI_OPERATOR');
        navigate('/ai-command');
      } else if (email.includes('admin')) {
        login(email, 'ADMIN');
        navigate('/ai-command');
      } else {
        login(email, 'DRIVER');
        navigate('/driver');
      }
    }, 600);
  };

  const handleDemoLogin = (role: 'DRIVER' | 'AI_OPERATOR' = 'DRIVER') => {
    setIsAuthenticating(true);
    setTimeout(() => {
      setIsAuthenticating(false);
      if (role === 'AI_OPERATOR') {
        login('operator@spotgrid.app', 'AI_OPERATOR');
        navigate('/ai-command');
      } else {
        login('demo@spotgrid.app', 'DRIVER');
        navigate('/driver');
      }
    }, 400);
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row bg-slate-950 min-h-screen text-slate-100">
      
      {/* Left Side: Brand Value Proposition & Animated Visual */}
      <div className="w-full md:w-1/2 p-8 md:p-16 flex flex-col justify-between relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-950 to-blue-950/40 border-b md:border-b-0 md:border-r border-slate-800">
        
        {/* Glow Spheres */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/15 rounded-full blur-[120px] pointer-events-none"></div>
        <div className="absolute bottom-10 right-10 w-80 h-80 bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none"></div>

        {/* Top Logo */}
        <div className="relative z-10">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center font-black text-2xl text-white shadow-[0_0_25px_rgba(37,99,235,0.6)]">
              P
            </div>
            <span className="text-2xl font-black tracking-tight text-white">Spot Grid</span>
          </Link>
        </div>

        {/* Hero Copy */}
        <div className="relative z-10 my-12 md:my-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/30 rounded-full text-blue-400 text-xs font-bold uppercase tracking-widest mb-6">
            <Sparkles className="w-3.5 h-3.5" /> Next-Gen AI Parking Platform
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-white leading-tight tracking-tight mb-4">
            Find parking <br /><span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">before you reach it.</span>
          </h1>
          <p className="text-slate-400 text-base leading-relaxed max-w-md mb-8">
            Real-time AI parking intelligence, turn-by-turn indoor guidance, and smart slot discovery designed for modern urban mobility.
          </p>

          {/* Feature Badges */}
          <div className="grid grid-cols-2 gap-3 max-w-md">
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 backdrop-blur">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-xs font-semibold text-slate-200">Live Parking Availability</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 backdrop-blur">
              <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="text-xs font-semibold text-slate-200">AI Slot Intelligence</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 backdrop-blur">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="text-xs font-semibold text-slate-200">Smart Turn Navigation</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 backdrop-blur">
              <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
              <span className="text-xs font-semibold text-slate-200">Privacy-First Architecture</span>
            </div>
          </div>
        </div>

        {/* Footer Credit */}
        <div className="relative z-10 text-xs text-slate-500 font-medium">
          Spot Grid • Personal Project
        </div>
      </div>

      {/* Right Side: Login Form Card */}
      <div className="w-full md:w-1/2 p-6 md:p-12 flex items-center justify-center relative">
        <div className="w-full max-w-md space-y-6">
          
          <div className="text-left">
            <h2 className="text-2xl font-bold text-white mb-1">Welcome Back</h2>
            <p className="text-xs text-slate-400">Sign in to continue to Spot Grid</p>
          </div>

          {/* Validation Error Alert */}
          {errorMessage && (
            <div className="bg-rose-950/60 border border-rose-500/50 rounded-xl p-3.5 text-rose-300 text-xs flex items-center gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Quick Demo Login Buttons */}
          <div className="bg-slate-900 p-3.5 rounded-2xl border border-slate-800 space-y-2">
            <span className="text-[10px] uppercase font-black tracking-widest text-slate-400 block px-1">
              🚀 Demo Quick Login
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => handleDemoLogin('DRIVER')}
                disabled={isAuthenticating}
                className="py-2.5 px-3 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
              >
                <User className="w-3.5 h-3.5" /> Demo Driver
              </button>
              <button 
                onClick={() => handleDemoLogin('AI_OPERATOR')}
                disabled={isAuthenticating}
                className="py-2.5 px-3 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/40 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> AI Operator Console
              </button>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Email / Mobile Number</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
                <input 
                  type="text" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="demo@spotgrid.app"
                  className="w-full bg-slate-900 border border-slate-800 text-white rounded-xl py-3 pl-11 pr-4 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900 border border-slate-800 text-white rounded-xl py-3 pl-11 pr-11 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                />
                <button 
                  type="button" 
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-700 bg-slate-900 accent-blue-500" 
                />
                <span className="text-xs text-slate-400">Remember me</span>
              </label>
              <a href="#" onClick={(e) => { e.preventDefault(); alert("For prototype demo, use demo@spotgrid.app password123"); }} className="text-xs font-bold text-blue-400 hover:text-blue-300">
                Forgot Password?
              </a>
            </div>

            <button 
              type="submit" 
              disabled={isAuthenticating}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl shadow-[0_0_25px_rgba(37,99,235,0.4)] flex items-center justify-center gap-2 transition-all text-sm"
            >
              {isAuthenticating ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  Authenticating...
                </span>
              ) : (
                <>
                  SIGN IN <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="relative text-center my-4">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-800"></div></div>
            <span className="relative bg-slate-950 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest">OR</span>
          </div>

          <button 
            type="button"
            onClick={() => handleDemoLogin('DRIVER')}
            className="w-full bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold py-3 rounded-xl border border-slate-800 transition-colors text-xs flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z"/>
              <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"/>
              <path fill="#FBBC05" d="M5.6 14.8c-.3-.8-.4-1.8-.4-2.8s.1-2 .4-2.8L1.9 6.3C.7 8.7 0 10.3 0 12s.7 3.3 1.9 5.7l3.7-2.9z"/>
              <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.4-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z"/>
            </svg>
            Continue with Google
          </button>

          <div className="text-center border-t border-slate-800/80 pt-4">
            <p className="text-xs text-slate-400">
              Don't have an account? <Link to="/register" className="text-blue-400 font-bold hover:text-blue-300">Create Account</Link>
            </p>
          </div>

        </div>
      </div>

    </div>
  );
}

export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleType, setVehicleType] = useState('Car');
  const [fuelType, setFuelType] = useState('EV');
  const [agreed, setAgreed] = useState(true);
  const [success, setSuccess] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      alert("Passwords do not match!");
      return;
    }
    if (!agreed) {
      alert("Please agree to the Terms & Privacy Policy");
      return;
    }
    setSuccess(true);
    setTimeout(() => {
      login(email || 'newuser@spotgrid.app', 'DRIVER');
      navigate('/driver');
    }, 800);
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-slate-950 p-6 min-h-screen">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden my-8">
        
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white">P</div>
            <span className="text-xl font-black text-white">Spot Grid</span>
          </Link>
          <h1 className="text-2xl font-bold text-white mb-1">Create Account</h1>
          <p className="text-xs text-slate-400">Join Spot Grid for AI-powered smart parking discovery</p>
        </div>

        {success ? (
          <div className="bg-emerald-950/60 border border-emerald-500/50 rounded-2xl p-6 text-center my-8 animate-in zoom-in-95">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
            <h3 className="text-xl font-bold text-white mb-1">Account Created Successfully!</h3>
            <p className="text-xs text-emerald-300">Authenticating and launching Spot Grid Customer Portal...</p>
          </div>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input 
                    type="text" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Rahul Sharma"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl py-2.5 pl-10 pr-3 text-xs focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rahul@example.com"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl py-2.5 pl-10 pr-3 text-xs focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Mobile Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input 
                    type="tel" 
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl py-2.5 pl-10 pr-3 text-xs focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Vehicle Number</label>
                <div className="relative">
                  <Car className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input 
                    type="text" 
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value)}
                    placeholder="GJ 06 AB 1234"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl py-2.5 pl-10 pr-3 text-xs focus:outline-none focus:border-blue-500 uppercase"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Vehicle Type</label>
                <select 
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-blue-500"
                >
                  <option value="Car">Car / SUV</option>
                  <option value="Bike">Two-Wheeler / Bike</option>
                  <option value="EV">Electric Vehicle (EV)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Fuel Type</label>
                <select 
                  value={fuelType}
                  onChange={(e) => setFuelType(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-blue-500"
                >
                  <option value="EV">Electric (EV)</option>
                  <option value="PETROL">Petrol</option>
                  <option value="DIESEL">Diesel</option>
                  <option value="CNG">CNG</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Password</label>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Confirm Password</label>
                <input 
                  type="password" 
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-blue-500"
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input 
                type="checkbox" 
                id="terms"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-950 accent-blue-500" 
              />
              <label htmlFor="terms" className="text-xs text-slate-400">
                I agree to the <span className="text-blue-400 font-semibold">Terms & Privacy Policy</span>
              </label>
            </div>

            <button 
              type="submit" 
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3.5 rounded-xl shadow-[0_0_20px_rgba(37,99,235,0.4)] transition-all text-xs uppercase tracking-wider mt-2"
            >
              CREATE ACCOUNT
            </button>
          </form>
        )}

        <div className="mt-6 text-center border-t border-slate-800/80 pt-4">
          <p className="text-xs text-slate-400">
            Already have an account? <Link to="/login" className="text-blue-400 font-bold hover:text-blue-300">Sign in</Link>
          </p>
        </div>

      </div>
    </div>
  );
}

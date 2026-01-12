import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Input, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui';
import { apiService } from '../services/apiService';
import { UserRole } from '../types';
import { Heart, Lock, Eye, EyeOff } from 'lucide-react';
import { INDIAN_CITIES } from '../constants';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    mobile: '',
    city: '',
    password: '',
    role: UserRole.USER
  });
  const [adminCode, setAdminCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [mobileError, setMobileError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Password Strength Logic
  const getPasswordStrength = (pwd: string) => {
    let score = 0;
    if (!pwd) return 0;
    if (pwd.length >= 8) score += 1;
    if (pwd.length >= 12) score += 1;
    if (/[A-Z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    return score; // Max 5
  };

  const strengthScore = getPasswordStrength(formData.password);

  const getStrengthColor = (score: number) => {
    if (score <= 2) return 'bg-red-500';
    if (score <= 3) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const getStrengthLabel = (score: number) => {
    if (score === 0) return '';
    if (score <= 2) return 'Weak';
    if (score <= 3) return 'Moderate';
    return 'Strong';
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    // Mobile number validation (only numeric)
    if (name === 'mobile') {
      if (!/^\d*$/.test(value)) return; // Only allow digits
      if (value.length > 10) return;   // Max 10 digits
      setMobileError('');
    }

    if (name === 'email') setEmailError('');
    if (name === 'password') setPasswordError('');

    setFormData({ ...formData, [name]: value });
  };

  const setRole = (role: UserRole) => {
    setFormData({ ...formData, role });
  };

  const validateForm = (): boolean => {
    let isValid = true;

    // Password Validation
    const hasLength = formData.password.length >= 12;
    const hasUpper = /[A-Z]/.test(formData.password);
    const hasLower = /[a-z]/.test(formData.password);
    const hasSpecial = /[^A-Za-z0-9]/.test(formData.password);

    if (!hasLength) {
      setPasswordError('Password must be at least 12 characters long.');
      isValid = false;
    } else if (!hasUpper) {
      setPasswordError('Password must contain at least one uppercase letter.');
      isValid = false;
    } else if (!hasLower) {
      setPasswordError('Password must contain at least one lowercase letter.');
      isValid = false;
    } else if (!hasSpecial) {
      setPasswordError('Password must contain at least one special character.');
      isValid = false;
    }

    // Mobile Validation
    if (formData.mobile.length !== 10) {
      setMobileError('Mobile number must be exactly 10 digits.');
      isValid = false;
    }

    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setEmailError('');
    setMobileError('');

    if (!validateForm()) {
      setIsLoading(false);
      return;
    }

    try {
      const response = await apiService.register({
        fullName: formData.fullName,
        email: formData.email,
        mobile: formData.mobile,
        city: formData.city,
        password: formData.password,
        adminCode: adminCode || undefined, // Send admin code if provided
      });

      // Redirect to email verification page
      navigate('/verify-email', {
        state: { email: formData.email }
      });
    } catch (error: any) {
      const message = error.message || 'Registration failed';
      if (message.toLowerCase().includes('email')) {
        setEmailError(message);
      } else if (message.toLowerCase().includes('mobile')) {
        setMobileError(message);
      } else {
        alert(message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-8 font-sans dark:bg-slate-950 transition-colors duration-300">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex justify-center mb-4">
            <div className="rounded-full bg-blue-100 p-3 dark:bg-blue-900/40">
              <Heart className="h-6 w-6 text-blue-600 fill-blue-600 dark:text-blue-500" />
            </div>
          </div>
          <CardTitle className="text-2xl text-center">Create an account</CardTitle>
          <CardDescription className="text-center">
            Enter your details below to create your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
              <label className="block text-sm font-medium text-slate-700 mb-3 dark:text-slate-300">I want to register as:</label>

              <div className="flex gap-6">
                {/* Custom Radio for Donor */}
                <div
                  onClick={() => setRole(UserRole.USER)}
                  className="flex items-center gap-2 cursor-pointer group"
                >
                  <div className={`h-5 w-5 rounded-full border border-slate-900 flex items-center justify-center transition-colors dark:border-slate-400 ${formData.role === UserRole.USER ? 'bg-slate-900 dark:bg-slate-200' : 'bg-white dark:bg-slate-800'}`}>
                    {formData.role === UserRole.USER && <div className="h-2 w-2 rounded-full bg-white dark:bg-slate-900" />}
                  </div>
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Donor</span>
                </div>

                {/* Custom Radio for Administrator */}
                <div
                  onClick={() => setRole(UserRole.ADMIN)}
                  className="flex items-center gap-2 cursor-pointer group"
                >
                  <div className={`h-5 w-5 rounded-full border border-slate-900 flex items-center justify-center transition-colors dark:border-slate-400 ${formData.role === UserRole.ADMIN ? 'bg-slate-900 dark:bg-slate-200' : 'bg-white dark:bg-slate-800'}`}>
                    {formData.role === UserRole.ADMIN && <div className="h-2 w-2 rounded-full bg-white dark:bg-slate-900" />}
                  </div>
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Administrator</span>
                </div>
              </div>

              {/* Conditional Admin Code Input */}
              {formData.role === UserRole.ADMIN && (
                <div className="mt-3 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <Input
                      placeholder="Enter Secret Code"
                      type="password"
                      className="pl-9"
                      value={adminCode}
                      onChange={(e) => setAdminCode(e.target.value)}
                      required
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">Access code is required for admin privileges.</p>
                </div>
              )}
            </div>

            <Input
              label="Full Name"
              name="fullName"
              placeholder="John Doe"
              required
              value={formData.fullName}
              onChange={handleChange}
            />

            <Input
              label="Email"
              type="email"
              name="email"
              placeholder="john@example.com"
              required
              value={formData.email}
              onChange={handleChange}
              error={emailError}
            />

            {/* Custom Mobile Input with +91 Prefix */}
            <div className="w-full space-y-2">
              <label className="text-sm font-medium leading-none text-slate-700 dark:text-slate-200">Mobile Number</label>
              <div className="relative">
                <div className="absolute left-0 top-0 bottom-0 flex items-center px-3 border-r border-slate-200 bg-slate-50 rounded-l-md text-slate-500 text-sm font-medium dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400">
                  +91
                </div>
                <input
                  type="tel"
                  name="mobile"
                  className={`flex h-10 w-full rounded-md border border-slate-200 bg-white pl-14 pr-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-50 dark:placeholder:text-slate-400 dark:ring-offset-slate-950 dark:focus-visible:ring-slate-300 ${mobileError ? 'border-red-500 focus-visible:ring-red-500 dark:border-red-900' : ''}`}
                  placeholder="9876543210"
                  required
                  value={formData.mobile}
                  onChange={handleChange}
                  maxLength={10}
                />
              </div>
              {mobileError && <p className="text-xs text-red-500 font-medium">{mobileError}</p>}
            </div>

            <div className="w-full space-y-2">
              <label className="text-sm font-medium leading-none text-slate-700 dark:text-slate-200">
                City
              </label>
              <select
                name="city"
                required
                value={formData.city}
                onChange={handleChange}
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-50 dark:ring-offset-slate-950 dark:focus-visible:ring-slate-300"
              >
                <option value="" disabled>Select your city</option>
                {INDIAN_CITIES.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  error={passwordError}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-9 text-slate-400 hover:text-slate-600 focus:outline-none dark:text-slate-500 dark:hover:text-slate-300"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {/* Strength Indicator */}
              {formData.password && (
                <div className="space-y-1 mt-1">
                  <div className="h-1 w-full bg-slate-200 rounded-full overflow-hidden dark:bg-slate-800">
                    <div
                      className={`h-full transition-all duration-300 ${getStrengthColor(strengthScore)}`}
                      style={{ width: `${(strengthScore / 5) * 100}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      Strength: <span className="font-medium">{getStrengthLabel(strengthScore)}</span>
                    </span>
                  </div>
                </div>
              )}

              <p className="text-[10px] text-slate-500 mt-1 dark:text-slate-400">
                Must be at least 12 characters, include uppercase, lowercase, and a special character.
              </p>
            </div>

            <Button type="submit" className="w-full mt-2" isLoading={isLoading}>
              Create account
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex justify-center border-t pt-6 dark:border-slate-800">
          <div className="text-sm text-slate-500 dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-600 hover:text-blue-800 font-medium dark:text-blue-400 dark:hover:text-blue-300">
              Sign in
            </Link>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};
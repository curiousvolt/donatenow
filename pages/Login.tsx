import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Input, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui';
import { apiService } from '../services/apiService';
import { UserRole } from '../types';
import { Heart } from 'lucide-react';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resetMode, setResetMode] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const user = await apiService.login(email, password);
      if (user.role === UserRole.ADMIN) {
        navigate('/admin');
      } else {
        navigate('/user');
      }
    } catch (err: any) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      await apiService.requestPasswordReset(email);
      alert('A new password has been sent to your email. Please check your inbox.');
      setResetMode(false);
      setEmail('');
    } catch (err: any) {
      setError(err.message || 'Failed to send password reset email');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 font-sans dark:bg-slate-950 transition-colors duration-300">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex justify-center mb-4">
            <div className="rounded-full bg-blue-100 p-3 dark:bg-blue-900/40">
              <Heart className="h-6 w-6 text-blue-600 fill-blue-600 dark:text-blue-500" />
            </div>
          </div>
          <CardTitle className="text-2xl text-center">
            {resetMode ? 'Reset Password' : 'Welcome back'}
          </CardTitle>
          <CardDescription className="text-center">
            {resetMode ? 'Enter your email to receive a reset link' : 'Enter your email to sign in to your account'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={resetMode ? handleReset : handleLogin}>
            <Input
              label="Email"
              type="email"
              placeholder="name@example.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            {!resetMode && (
              <Input
                label="Password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}

            {error && <div className="text-red-500 text-sm font-medium bg-red-50 p-3 rounded-md border border-red-200 dark:bg-red-900/20 dark:border-red-900">{error}</div>}

            <Button type="submit" className="w-full" isLoading={isLoading}>
              {resetMode ? 'Send Reset Link' : 'Sign in'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col space-y-4 border-t pt-6 dark:border-slate-800">
          <div className="flex items-center justify-between w-full text-sm">
            <button onClick={() => { setResetMode(!resetMode); setError(''); }} className="text-slate-500 hover:text-slate-900 transition-colors dark:text-slate-400 dark:hover:text-slate-200">
              {resetMode ? 'Back to Login' : 'Forgot password?'}
            </button>
            <Link to="/register" className="text-blue-600 hover:text-blue-800 font-medium dark:text-blue-400 dark:hover:text-blue-300">
              Create account
            </Link>
          </div>
          <div className="text-xs text-center text-slate-400">
            <Link to="/" className="hover:underline">Back to Home</Link>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};
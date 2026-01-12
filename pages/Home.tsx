import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, CardContent, CardHeader, CardTitle, Progress } from '../components/ui';
import { apiService } from '../services/apiService';
import { Donation, DonationStatus, User, UserRole } from '../types';
import { Heart, Users, ShieldCheck, MapPin, Sun, Moon, ChevronLeft, ChevronRight, Quote } from 'lucide-react';

export const Home: React.FC = () => {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [totalRaised, setTotalRaised] = useState(0);
  const [goal, setGoal] = useState(100000);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Local theme state for Home page since it's outside Layout
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('theme')) {
      return localStorage.getItem('theme') || 'light';
    }
    return 'light';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        // Use public endpoints that don't require authentication
        const [recentDonations, publicStats] = await Promise.all([
          apiService.getPublicRecentDonations(),
          apiService.getPublicStats()
        ]);
        const user = apiService.getCurrentUser();

        // Map recent donations to the format expected by the UI
        const donationsWithUserInfo = recentDonations.map(d => ({
          amount: d.amount,
          status: DonationStatus.SUCCESS,
          timestamp: d.timestamp,
          note: d.note,
          userInfo: {
            city: d.city
          }
        }));

        setDonations(donationsWithUserInfo as any);
        setTotalRaised(publicStats.totalAmount);
        setGoal(publicStats.goal);
        setCurrentUser(user);

        // Create mock users array with just the count for the stats display
        const mockUsers = Array(publicStats.totalUsers).fill({ role: UserRole.USER });
        setUsers(mockUsers as any);
      } catch (error) {
        console.error('Failed to load home data:', error);
      }
    };

    loadHomeData();
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const container = scrollRef.current;
      // Scroll by one card width (approximate or calculate from first child)
      const cardWidth = container.firstElementChild?.clientWidth || 320;
      const scrollAmount = direction === 'left' ? -(cardWidth + 24) : (cardWidth + 24); // +24 for gap
      container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Get recent successful donations with user details
  const recentDonors = donations
    .filter(d => d.status === DonationStatus.SUCCESS && d.userInfo)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 9)
    .map(donation => ({
      amount: donation.amount,
      city: donation.userInfo?.city || 'Unknown Location',
      date: donation.timestamp,
      note: donation.note
    }));

  const progressPercentage = Math.min((totalRaised / goal) * 100, 100);

  return (
    <div className="flex flex-col min-h-screen font-sans bg-white dark:bg-slate-950 transition-colors duration-300">
      {/* Navbar (Simplified for Landing) */}
      <header className="px-4 lg:px-6 h-16 flex items-center border-b bg-white dark:bg-slate-900 dark:border-slate-800 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <Heart className="h-6 w-6 text-blue-600 fill-blue-600 dark:text-blue-500" />
          <span className="font-bold text-xl tracking-tight text-gray-900 dark:text-white">DonateNow</span>
        </div>
        <nav className="ml-auto flex gap-2 sm:gap-6 items-center">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-full text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors focus:outline-none mr-2"
            aria-label="Toggle Dark Mode"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          {currentUser ? (
            <Link to={currentUser.role === UserRole.ADMIN ? '/admin' : '/user'}>
              <Button size="sm" className="sm:h-10 sm:px-4">Go to Dashboard</Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm" className="sm:h-10 sm:px-4">Log In</Button>
              </Link>
              <Link to="/register">
                <Button size="sm" className="sm:h-10 sm:px-4">Get Started</Button>
              </Link>
            </>
          )}
        </nav>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48 bg-white dark:bg-slate-950">
          <div className="container px-4 md:px-6 mx-auto">
            <div className="flex flex-col items-center space-y-4 text-center">
              <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl lg:text-6xl/none text-slate-900 dark:text-white">
                  Empower Change with <span className="text-blue-600 dark:text-blue-500">Every Rupee</span>
                </h1>
                <p className="mx-auto max-w-[700px] text-gray-500 md:text-xl dark:text-slate-400">
                  Join our community of changemakers. Your contribution, big or small, helps us build a better future together.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto px-4 sm:px-0">
                {currentUser ? (
                  <Link to={currentUser.role === UserRole.ADMIN ? '/admin' : '/user'} className="w-full sm:w-auto">
                    <Button size="lg" className="h-12 px-8 w-full sm:w-auto">Go to Dashboard</Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/register" className="w-full sm:w-auto">
                      <Button size="lg" className="h-12 px-8 w-full sm:w-auto">Start Donating Now</Button>
                    </Link>
                    <Link to="/login" className="w-full sm:w-auto">
                      <Button variant="outline" size="lg" className="h-12 px-8 w-full sm:w-auto">Dashboard Login</Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Goal Section */}
        <section className="w-full py-12 md:py-24 bg-slate-50 dark:bg-slate-900">
          <div className="container px-4 md:px-6 mx-auto">
            <div className="grid gap-10 lg:grid-cols-2 items-center">
              <div className="space-y-4">
                <div className="inline-block rounded-lg bg-blue-100 px-3 py-1 text-sm text-blue-700 font-medium dark:bg-blue-900/30 dark:text-blue-300">
                  Live Campaign Status
                </div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl text-slate-900 dark:text-white">Help Us Reach Our Goal</h2>
                <p className="max-w-[600px] text-gray-500 md:text-lg/relaxed lg:text-base/relaxed xl:text-lg/relaxed dark:text-slate-400">
                  We are raising funds for education and healthcare infrastructure. Every donation brings us closer to the target.
                </p>
                <div className="space-y-2 pt-4">
                  <div className="flex justify-between text-sm font-medium text-slate-900 dark:text-slate-200">
                    <span>Raised: ₹{totalRaised.toLocaleString()}</span>
                    <span>Goal: ₹{goal.toLocaleString()}</span>
                  </div>
                  <Progress value={progressPercentage} className="h-3" />
                  <p className="text-sm text-gray-500 text-right dark:text-slate-400">{progressPercentage.toFixed(1)}% Funded</p>
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <Card className="dark:bg-slate-950 dark:border-slate-800">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Donors</CardTitle>
                    <Users className="h-4 w-4 text-gray-500 dark:text-slate-400" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{users.filter(u => u.role === UserRole.USER).length}</div>
                    <p className="text-xs text-gray-500 dark:text-slate-500">Registered members</p>
                  </CardContent>
                </Card>
                <Card className="dark:bg-slate-950 dark:border-slate-800">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Verified Impact</CardTitle>
                    <ShieldCheck className="h-4 w-4 text-green-500" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">100%</div>
                    <p className="text-xs text-gray-500 dark:text-slate-500">Secure payments</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials / Recent Activity */}
        <section className="w-full py-12 md:py-24 bg-white dark:bg-slate-950 overflow-hidden">
          <div className="container px-4 md:px-6 mx-auto relative">
            <div className="flex flex-col items-center justify-center space-y-4 text-center mb-10">
              <div className="space-y-2">
                <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl text-slate-900 dark:text-white">Recent Heroes</h2>
                <p className="max-w-[900px] text-gray-500 dark:text-slate-400">
                  See who is making a difference right now from cities across the country. Swipe to explore.
                </p>
              </div>
            </div>

            <div className="relative max-w-6xl mx-auto">
              {/* Navigation Buttons for Desktop */}
              <button
                onClick={() => scroll('left')}
                className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 lg:-translate-x-12 z-20 hidden md:flex h-12 w-12 items-center justify-center rounded-full bg-white dark:bg-slate-800 shadow-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:scale-105 transition-transform"
                aria-label="Previous testimonials"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                onClick={() => scroll('right')}
                className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 lg:translate-x-12 z-20 hidden md:flex h-12 w-12 items-center justify-center rounded-full bg-white dark:bg-slate-800 shadow-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:scale-105 transition-transform"
                aria-label="Next testimonials"
              >
                <ChevronRight className="h-6 w-6" />
              </button>

              {/* Carousel Container */}
              <div
                ref={scrollRef}
                className="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-8 pt-4 px-4 -mx-4 no-scrollbar scroll-smooth"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {recentDonors.length > 0 ? (
                  recentDonors.map((donor, idx) => (
                    <div key={idx} className="flex-none w-full md:w-[calc(50%-1.5rem)] lg:w-[calc(33.333%-1.5rem)] snap-center">
                      <Card className="h-full bg-slate-50 border-slate-100 hover:shadow-lg transition-all dark:bg-slate-900 dark:border-slate-800 flex flex-col">
                        <CardHeader className="pb-3">
                          <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-lg dark:bg-blue-900/40 dark:text-blue-300 shrink-0">
                              {donor.city.charAt(0)}
                            </div>
                            <div className="min-w-0">
                              <CardTitle className="text-base truncate">Donor from {donor.city}</CardTitle>
                              <p className="text-xs text-gray-500 flex items-center gap-1 dark:text-slate-400 mt-1">
                                <MapPin className="w-3 h-3" /> {donor.city}
                              </p>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="flex-1 flex flex-col justify-between">
                          <div className="mb-4">
                            <Quote className="w-8 h-8 text-blue-200 dark:text-blue-900 mb-2 fill-current" />
                            <p className="text-sm text-gray-600 italic dark:text-slate-300 leading-relaxed min-h-[3rem]">
                              "{donor.note || "Happy to support this wonderful cause."}"
                            </p>
                          </div>
                          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Donated</span>
                            <span className="text-xl font-bold text-slate-900 dark:text-white">₹{donor.amount.toLocaleString()}</span>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  ))
                ) : (
                  <div className="w-full text-center text-gray-500 py-10 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 rounded-lg border border-dashed border-slate-200 dark:border-slate-800">
                    <p>No donations yet. Be the first hero!</p>
                  </div>
                )}
              </div>
            </div>

            {/* Mobile Scroll Indicator Hint */}
            <div className="md:hidden flex justify-center gap-1 mt-2">
              <div className="text-xs text-slate-400 dark:text-slate-500 animate-pulse">Swipe for more &rarr;</div>
            </div>
          </div>
        </section>
      </main>

      <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t dark:border-slate-800 bg-white dark:bg-slate-900">
        <p className="text-xs text-gray-500 dark:text-slate-400">© 2026 DonateNow. All rights reserved.</p>
        <nav className="sm:ml-auto flex gap-4 sm:gap-6">
          <Link className="text-xs hover:underline underline-offset-4 text-gray-500 dark:text-slate-400" to="#">
            Terms of Service
          </Link>
          <Link className="text-xs hover:underline underline-offset-4 text-gray-500 dark:text-slate-400" to="#">
            Privacy
          </Link>
        </nav>
      </footer>
    </div>
  );
};
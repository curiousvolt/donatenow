import React, { useState, useEffect } from 'react';
import { PayPalButtons } from '@paypal/react-paypal-js';
import { apiService } from '../services/apiService';
import { Donation, DonationStatus, User } from '../types';
import { Button, Input, Card, CardHeader, CardTitle, CardContent, Badge, CardDescription } from '../components/ui';
import { Download, History, Heart, CheckCircle2, MapPin, Phone, Mail, Edit2, X, Wallet, CreditCard, Lock } from 'lucide-react';
import { format } from 'date-fns';
import { jsPDF } from "jspdf";
import { INDIAN_CITIES } from '../constants';
import { ChangePasswordModal } from '../components/ChangePasswordModal';

const PRESET_AMOUNTS = [500, 1000, 2000, 5000];

export const UserDashboard: React.FC = () => {
    const [user, setUser] = useState<User | null>(apiService.getCurrentUser());
    const [donations, setDonations] = useState<Donation[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Donation Form State
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');

    // Modals State
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [showEditProfileModal, setShowEditProfileModal] = useState(false);
    const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
    const [currentDonationId, setCurrentDonationId] = useState<string | null>(null);
    const [isProcessingPayment, setIsProcessingPayment] = useState(false);

    // Edit Profile Form State
    const [editFormData, setEditFormData] = useState({
        fullName: '',
        mobile: '',
        city: ''
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setIsLoading(true);
            const currentUser = apiService.getCurrentUser();
            setUser(currentUser);
            if (currentUser) {
                const allDonations = await apiService.getDonations();
                setDonations(allDonations.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
                setEditFormData({
                    fullName: currentUser.fullName,
                    mobile: currentUser.mobile,
                    city: currentUser.city
                });
            }
        } catch (error) {
            console.error('Failed to load data:', error);
            alert('Failed to load dashboard data. Please refresh the page.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleInitiateDonation = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        if (!amount || Number(amount) <= 0) {
            alert("Please enter a valid amount");
            return;
        }

        try {
            // Create donation with PENDING status (no transaction ID yet)
            const newDonation = await apiService.addDonation({
                amount: Number(amount),
                note: note
            });

            setCurrentDonationId(newDonation.id);
            loadData();
            setShowPaymentModal(true);
        } catch (error) {
            alert('Failed to create donation. Please try again.');
        }
    };

    const closePaymentModal = () => {
        setShowPaymentModal(false);
        setCurrentDonationId(null);
        setIsProcessingPayment(false);
    };

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        const updatedUser: User = {
            ...user,
            fullName: editFormData.fullName,
            mobile: editFormData.mobile,
            city: editFormData.city
        };

        try {
            await apiService.updateUser(user.id, updatedUser);
            await loadData();
            setShowEditProfileModal(false);
            alert('Profile updated successfully!');
        } catch (error) {
            alert('Failed to update profile. Please try again.');
        }
    };

    const downloadReceipt = (donation: Donation) => {
        // Helper function to format numbers for PDF (avoiding toLocaleString issues with jsPDF)
        const formatAmount = (amount: number): string => {
            return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        };

        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        // ========== ELEGANT BACKGROUND ==========
        // Soft gradient background (light cream to white)
        doc.setFillColor(255, 253, 247); // warm-50
        doc.rect(0, 0, pageWidth, pageHeight, 'F');

        // ========== HEADER SECTION - Elegant Gradient ==========
        // Primary gradient bar
        doc.setFillColor(30, 58, 138); // blue-900
        doc.rect(0, 0, pageWidth, 55, 'F');

        // Accent gradient overlay - using lighter blue for visual depth
        doc.setFillColor(59, 130, 246); // blue-500
        doc.rect(0, 40, pageWidth, 15, 'F');

        // Logo/Brand Area
        doc.setFillColor(255, 255, 255);
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(28);
        doc.setFont('helvetica', 'bold');
        doc.text('DonateNow', 20, 25);

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(219, 234, 254); // blue-200
        doc.text('Official Donation Receipt', 20, 38);

        // Receipt Info in Header (Right Side)
        doc.setFontSize(9);
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.text('RECEIPT NO.', pageWidth - 20, 20, { align: 'right' });
        doc.setFont('helvetica', 'normal');
        doc.text(`#${donation.id.substring(0, 8).toUpperCase()}`, pageWidth - 20, 28, { align: 'right' });

        doc.setFont('helvetica', 'bold');
        doc.text('DATE', pageWidth - 20, 38, { align: 'right' });
        doc.setFont('helvetica', 'normal');
        doc.text(format(new Date(donation.timestamp), 'dd MMM yyyy'), pageWidth - 20, 46, { align: 'right' });

        // ========== DONOR INFORMATION SECTION ==========
        let yPos = 75;

        // Section Title
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 58, 138); // blue-900
        doc.text('DONOR INFORMATION', 20, yPos);

        // Decorative underline
        doc.setDrawColor(59, 130, 246); // blue-500
        doc.setLineWidth(1.5);
        doc.line(20, yPos + 2, 75, yPos + 2);

        yPos += 12;

        // Elegant donor info box with subtle border
        const donorBoxHeight = 52;
        doc.setDrawColor(203, 213, 225); // slate-300
        doc.setLineWidth(0.5);
        doc.setFillColor(248, 250, 252); // slate-50
        doc.roundedRect(15, yPos - 5, pageWidth - 30, donorBoxHeight, 3, 3, 'FD');

        // 2-Column Grid for Donor Details
        const leftCol = 25;
        const rightCol = pageWidth / 2 + 5;
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100, 116, 139); // slate-500

        // Left Column - Name & Email
        doc.text('FULL NAME', leftCol, yPos + 5);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(15, 23, 42); // slate-900
        doc.text(user?.fullName || 'N/A', leftCol, yPos + 12);

        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100, 116, 139);
        doc.text('EMAIL ADDRESS', leftCol, yPos + 23);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(15, 23, 42);
        doc.text(user?.email || 'N/A', leftCol, yPos + 30);

        // Right Column - Phone & City
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100, 116, 139);
        doc.text('PHONE NUMBER', rightCol, yPos + 5);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(15, 23, 42);
        doc.text(user?.mobile || 'N/A', rightCol, yPos + 12);

        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100, 116, 139);
        doc.text('CITY', rightCol, yPos + 23);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(15, 23, 42);
        doc.text(user?.city || 'N/A', rightCol, yPos + 30);

        yPos += donorBoxHeight + 18;

        // ========== TRANSACTION DETAILS SECTION ==========
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 58, 138);
        doc.text('TRANSACTION DETAILS', 20, yPos);

        doc.setDrawColor(59, 130, 246);
        doc.setLineWidth(1.5);
        doc.line(20, yPos + 2, 85, yPos + 2);

        yPos += 12;

        // Transaction box with gradient accent
        const transBoxHeight = 70;
        doc.setFillColor(239, 246, 255); // blue-50
        doc.roundedRect(15, yPos - 5, pageWidth - 30, transBoxHeight, 3, 3, 'F');

        // Left accent bar
        doc.setFillColor(59, 130, 246);
        doc.rect(15, yPos - 5, 4, transBoxHeight, 'F');

        // Amount - Prominent Display
        doc.setFontSize(36);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 58, 138);
        const formattedAmount = `Rs. ${formatAmount(donation.amount)}`;
        doc.text(formattedAmount, pageWidth / 2, yPos + 20, { align: 'center' });

        // Status Badge - Centered
        doc.setFontSize(9);
        const badgeWidth = 40;
        const badgeX = (pageWidth - badgeWidth) / 2;

        if (donation.status === 'SUCCESS') {
            doc.setFillColor(34, 197, 94); // green-500
            doc.setTextColor(255, 255, 255);
        } else if (donation.status === 'FAILED') {
            doc.setFillColor(239, 68, 68); // red-500
            doc.setTextColor(255, 255, 255);
        } else {
            doc.setFillColor(234, 179, 8); // yellow-500
            doc.setTextColor(255, 255, 255);
        }
        doc.roundedRect(badgeX, yPos + 27, badgeWidth, 9, 2, 2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.text(donation.status, pageWidth / 2, yPos + 33, { align: 'center' });

        // Transaction ID & Date in grid
        yPos += 45;
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100, 116, 139);
        doc.text('TRANSACTION ID', leftCol, yPos);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(15, 23, 42);
        doc.text(donation.transactionId || 'N/A', leftCol, yPos + 6);

        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100, 116, 139);
        doc.text('PAYMENT DATE', rightCol, yPos);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(15, 23, 42);
        doc.text(format(new Date(donation.timestamp), 'dd MMM yyyy, hh:mm a'), rightCol, yPos + 6);

        yPos += transBoxHeight - 30;

        // ========== NOTE SECTION (If Present) ==========
        if (donation.note) {
            yPos += 10;
            doc.setFontSize(11);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(30, 58, 138);
            doc.text('MESSAGE', 20, yPos);

            doc.setDrawColor(59, 130, 246);
            doc.setLineWidth(1.5);
            doc.line(20, yPos + 2, 50, yPos + 2);

            yPos += 8;

            doc.setFillColor(254, 252, 232); // yellow-50
            doc.setDrawColor(251, 191, 36); // amber-400
            doc.setLineWidth(0.5);
            doc.roundedRect(15, yPos, pageWidth - 30, 20, 3, 3, 'FD');

            doc.setFontSize(9);
            doc.setFont('helvetica', 'italic');
            doc.setTextColor(120, 53, 15); // amber-900

            // Word wrap for long notes
            const maxWidth = pageWidth - 50;
            const noteLines = doc.splitTextToSize(donation.note, maxWidth);
            doc.text(noteLines, 25, yPos + 8);

            yPos += 28;
        }

        // ========== FOOTER SECTION ==========
        const footerY = pageHeight - 50;

        // Decorative separator
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.3);
        doc.line(20, footerY, pageWidth - 20, footerY);

        // Thank you message
        doc.setFontSize(13);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 58, 138);
        doc.text('Thank You for Your Generous Support!', pageWidth / 2, footerY + 12, { align: 'center' });

        // Footer info
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);
        doc.text('This is a computer-generated receipt and does not require a signature.', pageWidth / 2, footerY + 22, { align: 'center' });

        doc.setFont('helvetica', 'italic');
        doc.setTextColor(148, 163, 184);
        doc.text('DonateNow © 2026 - Making a difference together, one donation at a time.', pageWidth / 2, footerY + 30, { align: 'center' });

        // Decorative footer accent
        doc.setFillColor(59, 130, 246);
        doc.rect(0, pageHeight - 8, pageWidth, 8, 'F');

        doc.save(`DonateNow_Receipt_${donation.id.substring(0, 8)}.pdf`);
    };

    if (!user) return <div>Access Denied</div>;

    const totalDonated = donations.filter(d => d.status === DonationStatus.SUCCESS).reduce((acc, curr) => acc + curr.amount, 0);

    return (
        <div className="space-y-6 lg:space-y-8 font-sans pb-12">
            {/* Welcome Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Welcome, {user.fullName.split(' ')[0]}</h1>
                    <p className="text-slate-500 mt-1 text-sm md:text-base dark:text-slate-400">Thank you for making a difference.</p>
                </div>
                <div className="bg-white text-slate-900 px-4 py-2 md:px-5 md:py-2.5 rounded-full flex items-center shadow-sm border border-slate-200 w-full md:w-auto justify-center md:justify-start dark:bg-slate-900 dark:border-slate-800 dark:text-white">
                    <Wallet className="w-5 h-5 mr-2 text-blue-600 dark:text-blue-500" />
                    <span className="text-sm font-medium mr-1">Total Impact:</span>
                    <span className="font-bold text-lg">₹{totalDonated.toLocaleString()}</span>
                </div>
            </div>

            {/* Top Section: Profile & Donation Form */}
            {/* Desktop: 2 columns, Mobile: 1 column */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">

                {/* Left Column: Profile */}
                <Card className="h-full shadow-sm border-slate-200 dark:border-slate-800">
                    <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4 p-4 sm:p-6 dark:bg-slate-900 dark:border-slate-800">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-500" /> My Profile
                            </CardTitle>
                            <Button variant="ghost" size="sm" onClick={() => setShowEditProfileModal(true)}>
                                <Edit2 className="w-4 h-4 mr-1" /> Edit
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-6 p-4 sm:p-6">
                        <div className="flex flex-col items-center justify-center text-center pb-4 border-b border-slate-100 dark:border-slate-800">
                            <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-2xl sm:text-3xl font-bold shadow-inner mb-3 dark:bg-slate-800 dark:text-slate-300">
                                {user.fullName.charAt(0)}
                            </div>
                            <h3 className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white">{user.fullName}</h3>
                            <Badge status="Active Donor" />
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50">
                                <Mail className="w-5 h-5 text-slate-400 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-xs text-slate-500 uppercase font-semibold dark:text-slate-400">Email</p>
                                    <p className="text-sm font-medium text-slate-900 truncate dark:text-slate-200">{user.email}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50">
                                <Phone className="w-5 h-5 text-slate-400 shrink-0" />
                                <div>
                                    <p className="text-xs text-slate-500 uppercase font-semibold dark:text-slate-400">Mobile</p>
                                    <p className="text-sm font-medium text-slate-900 dark:text-slate-200">{user.mobile}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50">
                                <MapPin className="w-5 h-5 text-slate-400 shrink-0" />
                                <div>
                                    <p className="text-xs text-slate-500 uppercase font-semibold dark:text-slate-400">City</p>
                                    <p className="text-sm font-medium text-slate-900 dark:text-slate-200">{user.city}</p>
                                </div>
                            </div>
                        </div>

                        {/* Change Password Button */}
                        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                            <Button
                                onClick={() => setShowChangePasswordModal(true)}
                                variant="outline"
                                className="w-full"
                            >
                                <Lock className="w-4 h-4 mr-2" />
                                Change Password
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Right Column: Donation Form */}
                <Card className="h-full shadow-lg border-blue-100 ring-4 ring-blue-50 dark:border-slate-700 dark:ring-slate-800">
                    <CardHeader className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-t-lg p-4 sm:p-6 dark:from-blue-900 dark:to-indigo-900">
                        <CardTitle className="flex items-center gap-2 text-white">
                            <Heart className="w-5 h-5 fill-white text-white" /> Support the Cause
                        </CardTitle>
                        <CardDescription className="text-blue-100 dark:text-blue-200">
                            Choose an amount or enter your own.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-6 p-4 sm:p-6">
                        <form onSubmit={handleInitiateDonation} className="space-y-6">
                            <div>
                                <label className="text-xs font-semibold text-slate-500 uppercase mb-3 block dark:text-slate-400">Select Amount</label>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                                    {PRESET_AMOUNTS.map((amt) => (
                                        <button
                                            key={amt}
                                            type="button"
                                            onClick={() => setAmount(amt.toString())}
                                            className={`
                                        py-2 px-1 rounded-md text-sm font-semibold transition-all border
                                        ${amount === amt.toString()
                                                    ? 'bg-blue-600 text-white border-blue-600 shadow-md dark:bg-blue-700 dark:border-blue-700'
                                                    : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800'}
                                    `}
                                        >
                                            ₹{amt}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="relative">
                                <label className="text-xs font-semibold text-slate-500 uppercase mb-1.5 block dark:text-slate-400">Custom Amount</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-2.5 text-slate-500 font-bold dark:text-slate-400">₹</span>
                                    <input
                                        type="number"
                                        min="1"
                                        required
                                        className="w-full bg-slate-50 border border-slate-200 rounded-md py-2 pl-8 pr-4 text-slate-900 font-bold placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                                        placeholder="Enter amount"
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-slate-500 uppercase mb-1.5 block dark:text-slate-400">Message (Optional)</label>
                                <input
                                    className="w-full bg-slate-50 border border-slate-200 rounded-md py-2 px-3 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                                    placeholder="E.g. For Education"
                                    value={note}
                                    onChange={(e) => setNote(e.target.value)}
                                />
                            </div>

                            <Button type="submit" className="w-full h-11 text-base shadow-blue-200 shadow-lg bg-blue-600 hover:bg-blue-700 text-white dark:shadow-none dark:bg-blue-600 dark:hover:bg-blue-700">
                                Donate Now
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>

            {/* Bottom Row: History (Full Width) */}
            <div className="w-full">
                <Card className="shadow-sm border-slate-200 dark:border-slate-800">
                    <CardHeader className="border-b border-slate-100 bg-slate-50/50 p-4 sm:p-6 dark:bg-slate-900 dark:border-slate-800">
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <History className="w-5 h-5 text-slate-500 dark:text-slate-400" /> Donation History
                            </CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        {donations.length === 0 ? (
                            <div className="text-center py-16 text-slate-500 dark:text-slate-400">
                                <Heart className="w-12 h-12 mx-auto mb-4 text-slate-200 dark:text-slate-700" />
                                <p className="font-medium">No donations yet</p>
                                <p className="text-sm mt-1">Your generosity journey begins here.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-slate-50 text-slate-500 font-medium dark:bg-slate-900 dark:text-slate-400">
                                        <tr>
                                            <th className="px-4 sm:px-6 py-4 whitespace-nowrap">Date</th>
                                            <th className="px-4 sm:px-6 py-4 whitespace-nowrap">Amount</th>
                                            <th className="px-4 sm:px-6 py-4 whitespace-nowrap hidden sm:table-cell">Note</th>
                                            <th className="px-4 sm:px-6 py-4 whitespace-nowrap">Status</th>
                                            <th className="px-4 sm:px-6 py-4 text-right whitespace-nowrap">Receipt</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {donations.map((d) => (
                                            <tr key={d.id} className="hover:bg-slate-50/50 transition-colors group dark:hover:bg-slate-800/50">
                                                <td className="px-4 sm:px-6 py-4 text-slate-500 whitespace-nowrap dark:text-slate-400">{format(new Date(d.timestamp), 'MMM d, yyyy')}</td>
                                                <td className="px-4 sm:px-6 py-4 font-bold text-slate-900 whitespace-nowrap dark:text-white">₹{d.amount.toLocaleString()}</td>
                                                <td className="px-4 sm:px-6 py-4 text-slate-500 max-w-[150px] truncate hidden sm:table-cell dark:text-slate-400">{d.note || '-'}</td>
                                                <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                                                    <Badge status={d.status} />
                                                </td>
                                                <td className="px-4 sm:px-6 py-4 text-right whitespace-nowrap">
                                                    {d.status === DonationStatus.SUCCESS && (
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => downloadReceipt(d)}
                                                            className="text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800"
                                                        >
                                                            <Download className="w-4 h-4 sm:mr-2" /> <span className="hidden sm:inline">Receipt</span>
                                                        </Button>
                                                    )}
                                                    {(d.status === DonationStatus.FAILED || d.status === DonationStatus.PENDING) && (
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => {
                                                                setAmount(d.amount.toString());
                                                                setNote(d.note || '');
                                                                setCurrentDonationId(d.id);
                                                                setShowPaymentModal(true);
                                                            }}
                                                            className="text-blue-600 border-blue-200 hover:bg-blue-50 hover:text-blue-700 dark:text-blue-400 dark:border-blue-700 dark:hover:bg-blue-900/20"
                                                        >
                                                            <CreditCard className="w-4 h-4 sm:mr-2" /> <span className="hidden sm:inline">Retry Payment</span>
                                                        </Button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* --- PAYMENT MODAL --- */}
            {showPaymentModal && currentDonationId && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm overflow-y-auto h-full w-full flex items-center justify-center z-50 p-4">
                    <Card className="w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 border-0 dark:bg-slate-900">
                        <div className="bg-blue-600 px-6 py-5 flex justify-between items-center text-white dark:bg-blue-900">
                            <span className="font-bold text-lg flex items-center gap-2"><CreditCard className="w-5 h-5" /> PayPal Payment</span>
                            <button onClick={closePaymentModal} className="text-white hover:text-gray-200">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <CardContent className="p-8">
                            <div className="text-center mb-8">
                                <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2 dark:text-slate-400">Donation Amount</p>
                                <h3 className="text-4xl font-bold text-slate-900 dark:text-white">${(Number(amount) / 83).toFixed(2)}</h3>
                                <p className="text-xs text-slate-400 mt-2">₹{Number(amount).toLocaleString()} INR</p>
                                <p className="text-xs text-slate-400 mt-1 bg-blue-50 inline-block px-3 py-1 rounded-full dark:bg-slate-800">PayPal Sandbox (USD)</p>
                            </div>

                            <div className="space-y-4">
                                <PayPalButtons
                                    style={{ layout: 'vertical' }}
                                    createOrder={async () => {
                                        try {
                                            const { orderId } = await apiService.createPayPalOrder(currentDonationId, Number(amount));
                                            return orderId;
                                        } catch (error) {
                                            console.error('Failed to create order:', error);
                                            alert('Failed to initiate PayPal payment. Please try again.');
                                            throw error;
                                        }
                                    }}
                                    onApprove={async (data) => {
                                        try {
                                            setIsProcessingPayment(true);
                                            await apiService.capturePayPalPayment(data.orderID, currentDonationId);
                                            await loadData();
                                            closePaymentModal();
                                            setAmount('');
                                            setNote('');
                                            alert('Payment successful! Thank you for your donation.');
                                        } catch (error) {
                                            console.error('Failed to capture payment:', error);
                                            alert('Payment processing failed. Please contact support.');
                                        } finally {
                                            setIsProcessingPayment(false);
                                        }
                                    }}
                                    onError={(err) => {
                                        console.error('PayPal error:', err);
                                        setIsProcessingPayment(false);
                                        // Mark donation as FAILED
                                        if (currentDonationId) {
                                            apiService.updateDonationStatus(currentDonationId, DonationStatus.FAILED)
                                                .then(() => loadData())
                                                .catch(console.error);
                                        }
                                        alert('Payment failed. The donation has been marked as failed. You can retry from your donation history.');
                                    }}
                                    onCancel={() => {
                                        // Mark donation as FAILED on cancel
                                        if (currentDonationId) {
                                            apiService.updateDonationStatus(currentDonationId, DonationStatus.FAILED)
                                                .then(() => loadData())
                                                .catch(console.error);
                                        }
                                        alert('Payment cancelled. You can retry this donation from your donation history.');
                                    }}
                                />
                                <Button
                                    onClick={closePaymentModal}
                                    variant="outline"
                                    className="w-full"
                                >
                                    Close
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* --- EDIT PROFILE MODAL --- */}
            {showEditProfileModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <Card className="w-full max-w-lg shadow-2xl animate-in fade-in zoom-in duration-200 dark:bg-slate-900">
                        <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                            <CardTitle>Edit Profile</CardTitle>
                            <Button variant="ghost" size="icon" onClick={() => setShowEditProfileModal(false)}>
                                <X className="w-5 h-5 text-slate-400" />
                            </Button>
                        </CardHeader>
                        <CardContent className="pt-6">
                            <form onSubmit={handleUpdateProfile} className="space-y-4">
                                <Input
                                    label="Full Name"
                                    value={editFormData.fullName}
                                    onChange={(e) => setEditFormData({ ...editFormData, fullName: e.target.value })}
                                    required
                                />
                                <Input
                                    label="Mobile Number"
                                    value={editFormData.mobile}
                                    onChange={(e) => setEditFormData({ ...editFormData, mobile: e.target.value })}
                                    required
                                />
                                <div className="space-y-2">
                                    <label className="text-sm font-medium leading-none text-slate-700 dark:text-slate-200">City</label>
                                    <select
                                        className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 dark:bg-slate-950 dark:border-slate-700 dark:text-white"
                                        value={editFormData.city}
                                        onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                                        required
                                    >
                                        <option value="" disabled>Select City</option>
                                        {INDIAN_CITIES.map(city => (
                                            <option key={city} value={city}>{city}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="pt-4 flex justify-end gap-3">
                                    <Button type="button" variant="outline" onClick={() => setShowEditProfileModal(false)}>Cancel</Button>
                                    <Button type="submit">Save Changes</Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* --- CHANGE PASSWORD MODAL --- */}
            {showChangePasswordModal && (
                <ChangePasswordModal
                    onClose={() => setShowChangePasswordModal(false)}
                    onSuccess={() => {
                        setShowChangePasswordModal(false);
                        alert('Password changed successfully! Please use your new password next time you login.');
                    }}
                />
            )}
        </div>
    );
};
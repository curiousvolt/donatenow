import React, { useState, useEffect } from 'react';
import { apiService } from '../services/apiService';
import { User, Donation, DonationStatus, UserRole } from '../types';
import { Card, CardHeader, CardTitle, CardContent, Badge, Button, Input, CardDescription } from '../components/ui';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { format, startOfDay, endOfDay, parseISO } from 'date-fns';
import { Users, DollarSign, Search, X, MapPin, Filter, ArrowUpRight, Activity, Eye, FileText, Download, Lock } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { ChangePasswordModal } from '../components/ChangePasswordModal';

export const AdminDashboard: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [donations, setDonations] = useState<Donation[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);

    // Tab State
    const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'donations'>('overview');

    // User Filter State
    const [userSearch, setUserSearch] = useState('');
    const [cityFilter, setCityFilter] = useState<string>('ALL');

    // Goal State
    const [campaignGoal, setCampaignGoal] = useState<number>(100000);
    const [newGoalInput, setNewGoalInput] = useState<string>('100000');

    // Donation Filter State
    const [statusFilter, setStatusFilter] = useState<string>('ALL');
    const [startDate, setStartDate] = useState<string>('');
    const [endDate, setEndDate] = useState<string>('');

    // Graph Filter State
    const [graphStatusFilter, setGraphStatusFilter] = useState<DonationStatus | 'ALL'>('ALL');

    // User Detail View State
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [selectedUserDonations, setSelectedUserDonations] = useState<Donation[]>([]);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setIsLoading(true);
            const [freshUsers, freshDonations, goal] = await Promise.all([
                apiService.getUsers(),
                apiService.getDonations(),
                apiService.getCampaignGoal()
            ]);
            setUsers(freshUsers);
            setDonations(freshDonations);
            setCampaignGoal(goal);
            setNewGoalInput(goal.toString());
        } catch (error) {
            console.error('Failed to load data:', error);
            alert('Failed to load dashboard data. Please refresh the page.');
        } finally {
            setIsLoading(false);
        }
    };

    // --- DERIVED DATA & CALCULATIONS ---

    const totalRaised = donations
        .filter(d => d.status === DonationStatus.SUCCESS)
        .reduce((sum, d) => sum + d.amount, 0);

    const pendingAmount = donations
        .filter(d => d.status === DonationStatus.PENDING)
        .reduce((sum, d) => sum + d.amount, 0);

    const registeredUserCount = users.filter(u => u.role === UserRole.USER).length;

    // Get unique cities from registered users for the filter dropdown
    const availableCities = Array.from(new Set(
        users
            .filter(u => u.role === UserRole.USER)
            .map(u => u.city)
            .filter(city => city && city.trim() !== '')
    )).sort();

    // --- FILTERING LOGIC ---

    const filteredUsers = users.filter(u => {
        if (u.role !== UserRole.USER) return false;

        // Search Filter
        const searchTerm = userSearch.toLowerCase().trim();
        const matchesSearch =
            !searchTerm ||
            u.fullName.toLowerCase().includes(searchTerm) ||
            u.email.toLowerCase().includes(searchTerm);

        // City Filter
        const matchesCity = cityFilter === 'ALL' || u.city === cityFilter;

        return matchesSearch && matchesCity;
    });

    const filteredDonations = donations.filter(d => {
        // Status Filter
        if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;

        // Date Range Filter
        if (startDate || endDate) {
            const dDate = new Date(d.timestamp);
            if (startDate) {
                if (dDate < startOfDay(parseISO(startDate))) return false;
            }
            if (endDate) {
                if (dDate > endOfDay(parseISO(endDate))) return false;
            }
        }
        return true;
    });

    // --- CHART DATA PREPARATION ---

    // Filter donations based on graph status filter
    const graphFilteredDonations = graphStatusFilter === 'ALL'
        ? donations
        : donations.filter(d => d.status === graphStatusFilter);

    const chartData = graphFilteredDonations.reduce((acc, curr) => {
        const date = format(new Date(curr.timestamp), 'MMM d');
        const existing = acc.find(item => item.date === date);
        if (existing) {
            existing.amount += curr.amount;
        } else {
            acc.push({ date, amount: curr.amount });
        }
        return acc;
    }, [] as { date: string, amount: number }[]).slice(-7);

    const remainingGoal = Math.max(0, campaignGoal - totalRaised);
    const pieData = [
        { name: 'Raised', value: totalRaised },
        { name: 'Remaining', value: remainingGoal }
    ];
    const PIE_COLORS = ['#3b82f6', '#94a3b8']; // Blue-500 and Slate-400 for better dark mode visibility

    // --- HANDLERS ---

    // Helper function to get graph bar color based on status filter
    const getGraphBarColor = () => {
        switch (graphStatusFilter) {
            case DonationStatus.SUCCESS:
                return '#16a34a'; // green-600
            case DonationStatus.PENDING:
                return '#ca8a04'; // yellow-600
            case DonationStatus.FAILED:
                return '#dc2626'; // red-600
            default:
                return '#3b82f6'; // blue-500
        }
    };

    const handleUpdateGoal = async () => {
        const val = Number(newGoalInput);
        if (val > 0) {
            try {
                await apiService.setCampaignGoal(val);
                setCampaignGoal(val);
                alert('Campaign Goal Updated Successfully!');
            } catch (error) {
                alert('Failed to update campaign goal. Please try again.');
            }
        } else {
            alert('Please enter a valid goal amount.');
        }
    };

    const clearDonationFilters = () => {
        setStatusFilter('ALL');
        setStartDate('');
        setEndDate('');
    };

    const handleDownloadReport = () => {
        const successCount = donations.filter(d => d.status === DonationStatus.SUCCESS).length;
        const pendingCount = donations.filter(d => d.status === DonationStatus.PENDING).length;
        const failedCount = donations.filter(d => d.status === DonationStatus.FAILED).length;

        // Construct CSV Data array
        const summaryData = [
            ['CAMPAIGN SUMMARY REPORT'],
            ['Generated On', format(new Date(), 'yyyy-MM-dd HH:mm:ss')],
            [],
            ['KEY METRICS'],
            ['Total Registered Users', registeredUserCount],
            ['Total Funds Raised', `INR ${totalRaised} `],
            ['Pending Amount', `INR ${pendingAmount} `],
            ['Campaign Goal', `INR ${campaignGoal} `],
            ['Progress', `${((totalRaised / campaignGoal) * 100).toFixed(1)}% `],
            [],
            ['DONATION STATISTICS'],
            ['Total Transactions', donations.length],
            ['Successful Donations', successCount],
            ['Pending Donations', pendingCount],
            ['Failed Donations', failedCount],
            [],
            ['END OF REPORT']
        ];

        // Convert to CSV string
        const csvString = summaryData.map(row => row.join(',')).join('\n');

        // Create Blob and trigger download
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `Campaign_Report_${format(new Date(), 'yyyyMMdd_HHmm')}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleExportUsers = () => {
        const usersToExport = users.filter(u => u.role === UserRole.USER);

        if (usersToExport.length === 0) {
            alert("No users to export.");
            return;
        }

        // CSV Header
        const headers = ['Full Name', 'Email', 'Mobile', 'City', 'Joined Date'];
        const csvRows = [headers.join(',')];

        // CSV Rows
        for (const user of usersToExport) {
            const escape = (str: string) => `"${str.replace(/\"/g, '\"\"')}"`;

            const row = [
                escape(user.fullName),
                escape(user.email),
                escape(user.mobile),
                escape(user.city),
                escape(format(new Date(user.registrationDate), 'yyyy-MM-dd HH:mm:ss'))
            ];
            csvRows.push(row.join(','));
        }

        const csvString = csvRows.join('\n');
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `All_Users_Export_${format(new Date(), 'yyyyMMdd_HHmm')}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleViewUser = (e: React.MouseEvent, user: User) => {
        e.stopPropagation();
        // Filter donations by userId matching the user's id
        const userDonations = donations.filter(d => d.userId === user.id).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setSelectedUser(user);
        setSelectedUserDonations(userDonations);
    };

    const downloadReceipt = (donation: Donation, user: User) => {
        // Helper function to format numbers for PDF (avoiding toLocaleString issues with jsPDF)
        const formatAmount = (amount: number): string => {
            return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        };

        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        // ========== ELEGANT BACKGROUND ==========
        doc.setFillColor(255, 253, 247); // warm-50
        doc.rect(0, 0, pageWidth, pageHeight, 'F');

        // ========== HEADER SECTION - Elegant Gradient ==========
        doc.setFillColor(30, 58, 138); // blue-900
        doc.rect(0, 0, pageWidth, 55, 'F');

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

        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 58, 138); // blue-900
        doc.text('DONOR INFORMATION', 20, yPos);

        doc.setDrawColor(59, 130, 246); // blue-500
        doc.setLineWidth(1.5);
        doc.line(20, yPos + 2, 75, yPos + 2);

        yPos += 12;

        const donorBoxHeight = 52;
        doc.setDrawColor(203, 213, 225); // slate-300
        doc.setLineWidth(0.5);
        doc.setFillColor(248, 250, 252); // slate-50
        doc.roundedRect(15, yPos - 5, pageWidth - 30, donorBoxHeight, 3, 3, 'FD');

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
        doc.text(user.fullName || 'N/A', leftCol, yPos + 12);

        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100, 116, 139);
        doc.text('EMAIL ADDRESS', leftCol, yPos + 23);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(15, 23, 42);
        doc.text(user.email || 'N/A', leftCol, yPos + 30);

        // Right Column - Phone & City
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100, 116, 139);
        doc.text('PHONE NUMBER', rightCol, yPos + 5);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(15, 23, 42);
        doc.text(user.mobile || 'N/A', rightCol, yPos + 12);

        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100, 116, 139);
        doc.text('CITY', rightCol, yPos + 23);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(15, 23, 42);
        doc.text(user.city || 'N/A', rightCol, yPos + 30);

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

        const transBoxHeight = 70;
        doc.setFillColor(239, 246, 255); // blue-50
        doc.roundedRect(15, yPos - 5, pageWidth - 30, transBoxHeight, 3, 3, 'F');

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

        // Transaction ID & Date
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

            const maxWidth = pageWidth - 50;
            const noteLines = doc.splitTextToSize(donation.note, maxWidth);
            doc.text(noteLines, 25, yPos + 8);

            yPos += 28;
        }

        // ========== FOOTER SECTION ==========
        const footerY = pageHeight - 50;

        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.3);
        doc.line(20, footerY, pageWidth - 20, footerY);

        doc.setFontSize(13);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 58, 138);
        doc.text('Thank You for Your Generous Support!', pageWidth / 2, footerY + 12, { align: 'center' });

        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);
        doc.text('This is a computer-generated receipt and does not require a signature.', pageWidth / 2, footerY + 22, { align: 'center' });

        doc.setFont('helvetica', 'italic');
        doc.setTextColor(148, 163, 184);
        doc.text('DonateNow © 2026 - Making a difference together, one donation at a time.', pageWidth / 2, footerY + 30, { align: 'center' });

        doc.setFillColor(59, 130, 246);
        doc.rect(0, pageHeight - 8, pageWidth, 8, 'F');

        doc.save(`DonateNow_Receipt_${donation.id.substring(0, 8)}.pdf`);
    };

    return (
        <div className="space-y-8 font-sans pb-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-6 dark:border-slate-800">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Admin Dashboard</h1>
                    <p className="text-slate-500 mt-1 text-sm md:text-base dark:text-slate-400">Manage your users, donations, and campaign insights.</p>
                </div>
                <div className="flex items-center gap-2 w-full md:w-auto">
                    <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 md:flex-none"
                        onClick={() => setShowChangePasswordModal(true)}
                    >
                        <Lock className="h-4 w-4 mr-2" />
                        Change Password
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1 md:flex-none" onClick={handleDownloadReport}>
                        <Download className="h-4 w-4 mr-2" />
                        Download Report
                    </Button>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Registered Users</CardTitle>
                        <Users className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-slate-900 dark:text-white">{registeredUserCount}</div>
                        <p className="text-xs text-slate-500 mt-1 flex items-center dark:text-slate-400">
                            <span className="text-green-600 flex items-center mr-1 dark:text-green-400"><ArrowUpRight className="h-3 w-3 mr-0.5" /> 12%</span>
                            from last month
                        </p>
                    </CardContent>
                </Card>

                <Card className="shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Funds Raised</CardTitle>
                        <DollarSign className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-slate-900 dark:text-white">₹{totalRaised.toLocaleString()}</div>
                        <p className="text-xs text-slate-500 mt-1 flex items-center dark:text-slate-400">
                            <span className="text-green-600 flex items-center mr-1 dark:text-green-400"><ArrowUpRight className="h-3 w-3 mr-0.5" /> 8%</span>
                            from last week
                        </p>
                    </CardContent>
                </Card>

                <Card className="shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-500 dark:text-slate-400">Pending Transactions</CardTitle>
                        <Activity className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-slate-900 dark:text-white">₹{pendingAmount.toLocaleString()}</div>
                        <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 dark:bg-slate-800">
                            <div className="bg-yellow-500 h-1.5 rounded-full" style={{ width: '45%' }}></div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Navigation Tabs */}
            <div className="flex space-x-1 bg-slate-100 p-1 rounded-lg w-full md:w-fit overflow-x-auto dark:bg-slate-800">
                {(['overview', 'users', 'donations'] as const).map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`
                    px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 capitalize whitespace-nowrap
                    ${activeTab === tab
                                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
                                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-700'}
                `}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* CONTENT AREA */}
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">

                {/* === OVERVIEW TAB === */}
                {activeTab === 'overview' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Card className="shadow-sm">
                            <CardHeader>
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div>
                                        <CardTitle>Donation Trends</CardTitle>
                                        <CardDescription>
                                            Daily donation volume over the last 7 days
                                            {graphStatusFilter !== 'ALL' && ` · ${graphStatusFilter.toLowerCase()} only`}
                                            {chartData.length > 0 && ` · ${chartData.length} entries`}
                                        </CardDescription>
                                    </div>

                                    {/* Payment Status Filter */}
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            onClick={() => setGraphStatusFilter('ALL')}
                                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${graphStatusFilter === 'ALL'
                                                ? 'bg-slate-900 text-white dark:bg-slate-700'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                                }`}
                                        >
                                            All Payments
                                        </button>
                                        <button
                                            onClick={() => setGraphStatusFilter(DonationStatus.SUCCESS)}
                                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${graphStatusFilter === DonationStatus.SUCCESS
                                                ? 'bg-green-600 text-white'
                                                : 'bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900/50'
                                                }`}
                                        >
                                            ✓ Success
                                        </button>
                                        <button
                                            onClick={() => setGraphStatusFilter(DonationStatus.PENDING)}
                                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${graphStatusFilter === DonationStatus.PENDING
                                                ? 'bg-yellow-600 text-white'
                                                : 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-300 dark:hover:bg-yellow-900/50'
                                                }`}
                                        >
                                            ⏱ Pending
                                        </button>
                                        <button
                                            onClick={() => setGraphStatusFilter(DonationStatus.FAILED)}
                                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${graphStatusFilter === DonationStatus.FAILED
                                                ? 'bg-red-600 text-white'
                                                : 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50'
                                                }`}
                                        >
                                            ✗ Failed
                                        </button>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="pl-0">
                                <div className="h-[300px] w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.1} />
                                            <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} dy={10} />
                                            <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `₹${value}`} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                                            <Tooltip
                                                cursor={{ fill: 'transparent' }}
                                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.3)', backgroundColor: '#1e293b', color: '#f8fafc' }}
                                            />
                                            <Bar dataKey="amount" fill={getGraphBarColor()} radius={[4, 4, 0, 0]} barSize={40} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="shadow-sm">
                            <CardHeader>
                                <CardTitle>Campaign Goal</CardTitle>
                                <CardDescription>Track your progress towards the fundraising target.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="flex flex-col md:flex-row items-center gap-8">
                                    <div className="h-[200px] w-[200px] relative shrink-0">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie
                                                    data={pieData}
                                                    innerRadius={60}
                                                    outerRadius={80}
                                                    paddingAngle={2}
                                                    dataKey="value"
                                                    stroke="none"
                                                >
                                                    {pieData.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                                    ))}
                                                </Pie>
                                            </PieChart>
                                        </ResponsiveContainer>
                                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none flex-col">
                                            <span className="text-2xl font-bold text-slate-900 dark:text-white">{((totalRaised / campaignGoal) * 100).toFixed(0)}%</span>
                                            <span className="text-xs text-slate-500 dark:text-slate-400">Completed</span>
                                        </div>
                                    </div>

                                    <div className="flex-1 space-y-6 w-full">
                                        <div className="space-y-2">
                                            <div className="flex justify-between text-sm">
                                                <span className="text-slate-500 dark:text-slate-400">Raised so far</span>
                                                <span className="font-bold text-slate-900 dark:text-white">₹{totalRaised.toLocaleString()}</span>
                                            </div>
                                            <div className="flex justify-between text-sm">
                                                <span className="text-slate-500 dark:text-slate-400">Target Goal</span>
                                                <span className="font-bold text-slate-900 dark:text-white">₹{campaignGoal.toLocaleString()}</span>
                                            </div>
                                            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden dark:bg-slate-800">
                                                <div
                                                    className="h-full bg-blue-500 rounded-full transition-all duration-500"
                                                    style={{ width: `${Math.min((totalRaised / campaignGoal) * 100, 100)}%` }}
                                                />
                                            </div>
                                        </div>

                                        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                                            <label className="text-xs font-semibold text-slate-500 uppercase mb-2 block dark:text-slate-400">Update Goal</label>
                                            <div className="flex gap-2">
                                                <Input
                                                    type="number"
                                                    value={newGoalInput}
                                                    onChange={(e) => setNewGoalInput(e.target.value)}
                                                    className="h-9"
                                                />
                                                <Button onClick={handleUpdateGoal} size="sm" className="bg-slate-900 dark:bg-slate-700 dark:text-white">
                                                    Update
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* === USERS TAB === */}
                {activeTab === 'users' && (
                    <Card className="shadow-sm">
                        <CardHeader>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div>
                                    <CardTitle>User Registry</CardTitle>
                                    <CardDescription>Manage and view all registered donors.</CardDescription>
                                </div>
                                <Button variant="outline" size="sm" onClick={handleExportUsers}>
                                    <Download className="mr-2 h-4 w-4" /> Export All Users
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {/* Filter Bar */}
                            <div className="flex flex-col md:flex-row gap-4 mb-6 bg-slate-50/50 p-4 rounded-lg border border-slate-100 dark:bg-slate-900/50 dark:border-slate-800">
                                <div className="flex-1 relative">
                                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                    <Input
                                        placeholder="Search by name or email..."
                                        value={userSearch}
                                        onChange={(e) => setUserSearch(e.target.value)}
                                        className="pl-9 bg-white dark:bg-slate-950"
                                    />
                                </div>
                                <div className="w-full md:w-[250px] space-y-1">
                                    <div className="relative">
                                        <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                        <select
                                            className="flex h-10 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 dark:bg-slate-950 dark:border-slate-800 dark:text-white"
                                            value={cityFilter}
                                            onChange={(e) => setCityFilter(e.target.value)}
                                        >
                                            <option value="ALL">All Cities</option>
                                            {availableCities.map(city => (
                                                <option key={city} value={city}>{city}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Table */}
                            <div className="rounded-md border border-slate-200 overflow-hidden overflow-x-auto dark:border-slate-800">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400">
                                        <tr>
                                            <th className="px-6 py-3 whitespace-nowrap">User</th>
                                            <th className="px-6 py-3 whitespace-nowrap">Contact</th>
                                            <th className="px-6 py-3 whitespace-nowrap">Location</th>
                                            <th className="px-6 py-3 whitespace-nowrap">Joined Date</th>
                                            <th className="px-6 py-3 text-right whitespace-nowrap">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-950">
                                        {filteredUsers.length === 0 ? (
                                            <tr>
                                                <td colSpan={5} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">
                                                    <div className="flex flex-col items-center justify-center">
                                                        <Users className="h-10 w-10 text-slate-200 mb-2 dark:text-slate-700" />
                                                        <p>No users found matching your filters.</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredUsers.map((u) => (
                                                <tr key={u.id} className="hover:bg-slate-50/80 transition-colors dark:hover:bg-slate-900/50">
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="flex items-center gap-3">
                                                            <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-semibold text-xs dark:bg-slate-800 dark:text-slate-300">
                                                                {u.fullName.charAt(0)}
                                                            </div>
                                                            <span className="font-medium text-slate-900 dark:text-white">{u.fullName}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="flex flex-col">
                                                            <span className="text-slate-900 dark:text-slate-200">{u.email}</span>
                                                            <span className="text-slate-400 text-xs">{u.mobile}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                                                            {u.city}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-slate-500 whitespace-nowrap dark:text-slate-400">
                                                        {format(new Date(u.registrationDate), 'MMM d, yyyy')}
                                                    </td>
                                                    <td className="px-6 py-4 text-right whitespace-nowrap">
                                                        <div className="flex justify-end gap-2">
                                                            <Button variant="ghost" size="sm" onClick={(e) => handleViewUser(e, u)} title="View Profile">
                                                                <Eye className="w-4 h-4 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400" />
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <div className="mt-4 text-xs text-slate-500 text-center dark:text-slate-400">
                                Showing {filteredUsers.length} users
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* === DONATIONS TAB === */}
                {activeTab === 'donations' && (
                    <Card className="shadow-sm">
                        <CardHeader>
                            <CardTitle>Donation Records</CardTitle>
                            <CardDescription>View and manage incoming donations.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {/* Filters */}
                            <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-100 mb-6 grid grid-cols-1 md:grid-cols-4 gap-4 dark:bg-slate-900/50 dark:border-slate-800">
                                <div>
                                    <label className="text-xs font-medium text-slate-500 mb-1.5 block dark:text-slate-400">Status</label>
                                    <div className="relative">
                                        <Filter className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                        <select
                                            className="flex h-10 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 dark:bg-slate-950 dark:border-slate-800 dark:text-white"
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                        >
                                            <option value="ALL">All Statuses</option>
                                            <option value={DonationStatus.SUCCESS}>Success</option>
                                            <option value={DonationStatus.PENDING}>Pending</option>
                                            <option value={DonationStatus.FAILED}>Failed</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs font-medium text-slate-500 mb-1.5 block dark:text-slate-400">From Date</label>
                                    <input
                                        type="date"
                                        className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 dark:bg-slate-950 dark:border-slate-800 dark:text-white"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-medium text-slate-500 mb-1.5 block dark:text-slate-400">To Date</label>
                                    <input
                                        type="date"
                                        className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 dark:bg-slate-950 dark:border-slate-800 dark:text-white"
                                        value={endDate}
                                        onChange={(e) => setEndDate(e.target.value)}
                                    />
                                </div>
                                <div className="flex items-end">
                                    <Button variant="secondary" onClick={clearDonationFilters} className="w-full dark:bg-slate-800 dark:text-slate-300">
                                        <X className="mr-2 h-4 w-4" /> Clear Filters
                                    </Button>
                                </div>
                            </div>

                            <div className="rounded-md border border-slate-200 overflow-hidden overflow-x-auto dark:border-slate-800">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400">
                                        <tr>
                                            <th className="px-6 py-3 whitespace-nowrap">Transaction Info</th>
                                            <th className="px-6 py-3 whitespace-nowrap">Amount</th>
                                            <th className="px-6 py-3 whitespace-nowrap">Status</th>
                                            <th className="px-6 py-3 whitespace-nowrap">Date</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-950">
                                        {filteredDonations.length === 0 ? (
                                            <tr>
                                                <td colSpan={4} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">
                                                    No donations found.
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredDonations.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map((d) => (
                                                <tr key={d.id} className="hover:bg-slate-50/80 transition-colors dark:hover:bg-slate-900/50">
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="flex flex-col">
                                                            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{d.transactionId || 'No ID'}</span>
                                                            <span className="text-xs text-slate-400 dark:text-slate-500">User: {d.userId}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 font-bold text-slate-900 whitespace-nowrap dark:text-white">
                                                        ₹{d.amount.toLocaleString()}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <Badge status={d.status} />
                                                    </td>
                                                    <td className="px-6 py-4 text-slate-500 whitespace-nowrap dark:text-slate-400">
                                                        {format(new Date(d.timestamp), 'PP p')}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* --- USER DETAIL MODAL --- */}
                {selectedUser && (
                    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                        <Card className="w-full max-w-2xl shadow-2xl animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col dark:bg-slate-900">
                            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4 bg-slate-50/50 dark:bg-slate-900 dark:border-slate-800">
                                <div>
                                    <CardTitle>User Details</CardTitle>
                                    <CardDescription className="mt-1">Profile information and donation history.</CardDescription>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => setSelectedUser(null)}>
                                    <X className="w-5 h-5 text-slate-400" />
                                </Button>
                            </CardHeader>
                            <CardContent className="pt-6 overflow-y-auto">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                                    <div className="space-y-4">
                                        <div>
                                            <label className="text-xs font-semibold text-slate-400 uppercase">Full Name</label>
                                            <p className="font-medium text-slate-900 text-lg dark:text-white">{selectedUser.fullName}</p>
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-400 uppercase">Email</label>
                                            <p className="text-slate-700 dark:text-slate-300">{selectedUser.email}</p>
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        <div>
                                            <label className="text-xs font-semibold text-slate-400 uppercase">City</label>
                                            <p className="text-slate-700 dark:text-slate-300">{selectedUser.city}</p>
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-400 uppercase">Mobile</label>
                                            <p className="text-slate-700 dark:text-slate-300">{selectedUser.mobile}</p>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <h4 className="font-bold text-slate-900 mb-4 flex items-center dark:text-white">
                                        <Activity className="w-4 h-4 mr-2 text-slate-500" /> Donation History
                                    </h4>
                                    <div className="rounded-md border border-slate-200 overflow-hidden overflow-x-auto dark:border-slate-800">
                                        <table className="w-full text-sm text-left">
                                            <thead className="bg-slate-50 text-slate-500 font-medium dark:bg-slate-900 dark:text-slate-400">
                                                <tr>
                                                    <th className="px-4 py-3 whitespace-nowrap">Date</th>
                                                    <th className="px-4 py-3 whitespace-nowrap">Amount</th>
                                                    <th className="px-4 py-3 whitespace-nowrap">Transaction ID</th>
                                                    <th className="px-4 py-3 whitespace-nowrap">Receipt ID</th>
                                                    <th className="px-4 py-3 whitespace-nowrap">Status</th>
                                                    <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 dark:bg-slate-950">
                                                {selectedUserDonations.length === 0 ? (
                                                    <tr>
                                                        <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                                                            No donations recorded.
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    selectedUserDonations.map(d => (
                                                        <tr key={d.id} className="hover:bg-slate-50/50 transition-colors dark:hover:bg-slate-900/30">
                                                            <td className="px-4 py-3 text-slate-600 whitespace-nowrap dark:text-slate-400">{format(new Date(d.timestamp), 'PP')}</td>
                                                            <td className="px-4 py-3 font-medium whitespace-nowrap dark:text-white">₹{d.amount.toLocaleString()}</td>
                                                            <td className="px-4 py-3 whitespace-nowrap">
                                                                <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
                                                                    {d.transactionId || <span className="text-slate-400 italic dark:text-slate-500">Pending</span>}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-3 whitespace-nowrap">
                                                                <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                                                                    #{d.id.substring(0, 8).toUpperCase()}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-3 whitespace-nowrap"><Badge status={d.status} /></td>
                                                            <td className="px-4 py-3 text-right whitespace-nowrap">
                                                                {d.status === DonationStatus.SUCCESS && (
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        onClick={() => downloadReceipt(d, selectedUser)}
                                                                        title="Download Receipt"
                                                                    >
                                                                        <Download className="w-4 h-4 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300" />
                                                                    </Button>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Change Password Modal */}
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
        </div >
    );
};
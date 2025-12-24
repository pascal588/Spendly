import { useState, useEffect } from 'react';

const VibeCheckDashboard = ({ userId }) => {
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchSummary = async () => {
        try {
            const response = await fetch(`http://localhost:3000/transactions/summary?userId=${userId}`);
            if (!response.ok) throw new Error('Failed to fetch summary');
            const data = await response.json();
            setSummary(data);
        } catch (error) {
            console.error('Error fetching summary:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSummary();
    }, [userId]);

    if (loading) {
        return (
            <div className="bg-surface rounded-2xl p-6 shadow-lg border border-white/5 animate-pulse">
                <div className="h-8 bg-white/10 rounded w-1/3 mb-4"></div>
                <div className="h-20 bg-white/10 rounded mb-4"></div>
                <div className="h-16 bg-white/10 rounded"></div>
            </div>
        );
    }

    if (!summary) {
        return (
            <div className="bg-surface rounded-2xl p-6 shadow-lg border border-white/5">
                <p className="text-white/50">Gagal memuat data</p>
            </div>
        );
    }

    const getStatusConfig = (status) => {
        switch (status) {
            case 'SAFE':
                return {
                    color: 'text-green-400',
                    bg: 'bg-green-500/20',
                    border: 'border-green-500/50',
                    icon: '✅',
                    label: 'Aman',
                    message: 'Keuangan kamu sehat!',
                };
            case 'WARNING':
                return {
                    color: 'text-yellow-400',
                    bg: 'bg-yellow-500/20',
                    border: 'border-yellow-500/50',
                    icon: '⚠️',
                    label: 'Hati-hati',
                    message: 'Saldo mulai menipis',
                };
            case 'DANGER':
                return {
                    color: 'text-red-400',
                    bg: 'bg-red-500/20',
                    border: 'border-red-500/50',
                    icon: '🚨',
                    label: 'Bahaya',
                    message: 'Kamu minus!',
                };
            default:
                return {
                    color: 'text-gray-400',
                    bg: 'bg-gray-500/20',
                    border: 'border-gray-500/50',
                    icon: '📊',
                    label: 'Unknown',
                    message: '',
                };
        }
    };

    const statusConfig = getStatusConfig(summary.status);

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(amount);
    };

    return (
        <div className="space-y-4">
            {/* Status Card */}
            <div className={`${statusConfig.bg} border ${statusConfig.border} rounded-2xl p-6 shadow-lg`}>
                <div className="flex items-center justify-between mb-2">
                    <span className="text-white/70 text-sm font-medium">Status Keuangan</span>
                    <span className="text-2xl">{statusConfig.icon}</span>
                </div>
                <div className="flex items-baseline gap-2">
                    <h3 className={`text-3xl font-bold ${statusConfig.color}`}>
                        {statusConfig.label}
                    </h3>
                    <span className="text-white/50 text-sm">{statusConfig.message}</span>
                </div>
            </div>

            {/* Balance Summary */}
            <div className="bg-surface rounded-2xl p-6 shadow-lg border border-white/5">
                <h2 className="text-lg font-semibold text-white/70 mb-4">Ringkasan Saldo</h2>

                <div className="space-y-4">
                    {/* Main Balance */}
                    <div className="bg-gradient-to-r from-primary to-purple-600 rounded-xl p-4">
                        <p className="text-white/80 text-sm mb-1">Saldo Saat Ini</p>
                        <p className={`text-3xl font-bold ${summary.balance >= 0 ? 'text-white' : 'text-red-300'}`}>
                            {formatCurrency(summary.balance)}
                        </p>
                    </div>

                    {/* Income & Expense Grid */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="text-xl">💰</span>
                                <p className="text-white/70 text-sm">Pemasukan</p>
                            </div>
                            <p className="text-secondary text-xl font-bold">
                                {formatCurrency(summary.totalIncome)}
                            </p>
                        </div>

                        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="text-xl">💸</span>
                                <p className="text-white/70 text-sm">Pengeluaran</p>
                            </div>
                            <p className="text-red-400 text-xl font-bold">
                                {formatCurrency(summary.totalExpense)}
                            </p>
                        </div>
                    </div>

                    {/* Weekly Expense */}
                    <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <span className="text-xl">📅</span>
                                <p className="text-white/70 text-sm">Pengeluaran 7 Hari Terakhir</p>
                            </div>
                        </div>
                        <p className="text-orange-400 text-2xl font-bold">
                            {formatCurrency(summary.weeklyExpense)}
                        </p>

                        {/* Weekly Progress Bar */}
                        <div className="mt-3 bg-white/10 rounded-full h-2 overflow-hidden">
                            <div
                                className="bg-gradient-to-r from-orange-500 to-red-500 h-full rounded-full transition-all duration-500"
                                style={{
                                    width: `${Math.min((summary.weeklyExpense / summary.totalExpense) * 100, 100)}%`,
                                }}
                            ></div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Transactions */}
            {summary.recentTransactions && summary.recentTransactions.length > 0 && (
                <div className="bg-surface rounded-2xl p-6 shadow-lg border border-white/5">
                    <h2 className="text-lg font-semibold text-white/70 mb-4">Transaksi Terbaru</h2>
                    <div className="space-y-2">
                        {summary.recentTransactions.slice(0, 5).map((transaction) => (
                            <div
                                key={transaction.id}
                                className="flex items-center justify-between p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors"
                            >
                                <div className="flex items-center gap-3">
                                    <span className="text-2xl">
                                        {transaction.type === 'income' ? '💰' : '💸'}
                                    </span>
                                    <div>
                                        <p className="text-white font-medium capitalize">{transaction.category}</p>
                                        {transaction.description && (
                                            <p className="text-white/50 text-sm">{transaction.description}</p>
                                        )}
                                    </div>
                                </div>
                                <p
                                    className={`font-bold ${transaction.type === 'income' ? 'text-secondary' : 'text-red-400'
                                        }`}
                                >
                                    {transaction.type === 'income' ? '+' : '-'}
                                    {formatCurrency(transaction.amount)}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default VibeCheckDashboard;

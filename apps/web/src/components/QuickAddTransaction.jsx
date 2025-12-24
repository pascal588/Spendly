import { useState } from 'react';

const QuickAddTransaction = ({ userId, onTransactionAdded }) => {
    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState('food');
    const [type, setType] = useState('expense');
    const [description, setDescription] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);

    const categories = [
        { value: 'food', label: '🍔 Makanan', color: 'bg-orange-500' },
        { value: 'transport', label: '🚗 Transport', color: 'bg-blue-500' },
        { value: 'shopping', label: '🛍️ Belanja', color: 'bg-pink-500' },
        { value: 'entertainment', label: '🎮 Hiburan', color: 'bg-purple-500' },
        { value: 'bills', label: '📱 Tagihan', color: 'bg-red-500' },
        { value: 'salary', label: '💰 Gaji', color: 'bg-green-500' },
        { value: 'other', label: '📦 Lainnya', color: 'bg-gray-500' },
    ];

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!amount || parseFloat(amount) <= 0) {
            alert('Masukkan jumlah yang valid!');
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await fetch('http://localhost:3000/transactions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId,
                    amount: parseFloat(amount),
                    category,
                    type,
                    description: description || null,
                }),
            });

            if (!response.ok) throw new Error('Failed to add transaction');

            setShowSuccess(true);
            setAmount('');
            setDescription('');

            setTimeout(() => setShowSuccess(false), 2000);

            if (onTransactionAdded) onTransactionAdded();
        } catch (error) {
            console.error('Error adding transaction:', error);
            alert('Gagal menambahkan transaksi!');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="bg-surface rounded-2xl p-6 shadow-lg border border-white/5">
            <h2 className="text-xl font-bold mb-4 text-white">Tambah Transaksi</h2>

            <form onSubmit={handleSubmit} className="space-y-4">
                {/* Type Toggle */}
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => setType('expense')}
                        className={`flex-1 py-3 px-4 rounded-xl font-semibold transition-all ${type === 'expense'
                                ? 'bg-red-500 text-white shadow-lg shadow-red-500/30'
                                : 'bg-white/5 text-white/50 hover:bg-white/10'
                            }`}
                    >
                        💸 Pengeluaran
                    </button>
                    <button
                        type="button"
                        onClick={() => setType('income')}
                        className={`flex-1 py-3 px-4 rounded-xl font-semibold transition-all ${type === 'income'
                                ? 'bg-secondary text-black shadow-lg shadow-secondary/30'
                                : 'bg-white/5 text-white/50 hover:bg-white/10'
                            }`}
                    >
                        💰 Pemasukan
                    </button>
                </div>

                {/* Amount Input */}
                <div>
                    <label className="block text-sm font-medium text-white/70 mb-2">
                        Jumlah (Rp)
                    </label>
                    <input
                        type="number"
                        inputMode="numeric"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0"
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                        disabled={isSubmitting}
                    />
                </div>

                {/* Category Select */}
                <div>
                    <label className="block text-sm font-medium text-white/70 mb-2">
                        Kategori
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {categories.map((cat) => (
                            <button
                                key={cat.value}
                                type="button"
                                onClick={() => setCategory(cat.value)}
                                className={`py-3 px-4 rounded-xl font-medium transition-all ${category === cat.value
                                        ? `${cat.color} text-white shadow-lg`
                                        : 'bg-white/5 text-white/70 hover:bg-white/10'
                                    }`}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Description */}
                <div>
                    <label className="block text-sm font-medium text-white/70 mb-2">
                        Catatan (Opsional)
                    </label>
                    <input
                        type="text"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Contoh: Makan siang di cafe"
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                        disabled={isSubmitting}
                    />
                </div>

                {/* Submit Button */}
                <button
                    type="submit"
                    disabled={isSubmitting || !amount}
                    className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${isSubmitting || !amount
                            ? 'bg-white/10 text-white/30 cursor-not-allowed'
                            : 'bg-primary text-white hover:bg-primary/90 shadow-lg shadow-primary/30 active:scale-95'
                        }`}
                >
                    {isSubmitting ? 'Menyimpan...' : 'Simpan Transaksi'}
                </button>
            </form>

            {/* Success Feedback */}
            {showSuccess && (
                <div className="mt-4 bg-secondary/20 border border-secondary rounded-xl p-4 flex items-center gap-3 animate-pulse">
                    <span className="text-2xl">✅</span>
                    <span className="text-secondary font-semibold">Transaksi berhasil ditambahkan!</span>
                </div>
            )}
        </div>
    );
};

export default QuickAddTransaction;

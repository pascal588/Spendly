import { useState, useEffect } from 'react';

const WishlistTracker = ({ userId }) => {
    const [wishlists, setWishlists] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        itemName: '',
        targetPrice: '',
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetchWishlists = async () => {
        try {
            const response = await fetch(`http://localhost:3000/wishlist?userId=${userId}`);
            if (!response.ok) throw new Error('Failed to fetch wishlists');
            const data = await response.json();
            setWishlists(data);
        } catch (error) {
            console.error('Error fetching wishlists:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWishlists();
    }, [userId]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.itemName || !formData.targetPrice) {
            alert('Isi semua field!');
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await fetch('http://localhost:3000/wishlist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId,
                    itemName: formData.itemName,
                    targetPrice: parseFloat(formData.targetPrice),
                    savedAmount: 0,
                }),
            });

            if (!response.ok) throw new Error('Failed to add wishlist');

            setFormData({ itemName: '', targetPrice: '' });
            setShowForm(false);
            fetchWishlists();
        } catch (error) {
            console.error('Error adding wishlist:', error);
            alert('Gagal menambahkan wishlist!');
        } finally {
            setIsSubmitting(false);
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(amount);
    };

    if (loading) {
        return (
            <div className="bg-surface rounded-2xl p-6 shadow-lg border border-white/5 animate-pulse">
                <div className="h-8 bg-white/10 rounded w-1/2 mb-4"></div>
                <div className="space-y-3">
                    <div className="h-32 bg-white/10 rounded-xl"></div>
                    <div className="h-32 bg-white/10 rounded-xl"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-surface rounded-2xl p-6 shadow-lg border border-white/5">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-white">Wishlist Kamu</h2>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-xl font-semibold transition-all active:scale-95"
                >
                    {showForm ? '✕ Tutup' : '+ Tambah'}
                </button>
            </div>

            {/* Add Wishlist Form */}
            {showForm && (
                <form onSubmit={handleSubmit} className="mb-6 bg-white/5 rounded-xl p-4 border border-white/10">
                    <div className="space-y-3">
                        <div>
                            <label className="block text-sm font-medium text-white/70 mb-2">
                                Nama Item
                            </label>
                            <input
                                type="text"
                                value={formData.itemName}
                                onChange={(e) => setFormData({ ...formData, itemName: e.target.value })}
                                placeholder="Contoh: iPhone 15 Pro"
                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary"
                                disabled={isSubmitting}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-white/70 mb-2">
                                Target Harga (Rp)
                            </label>
                            <input
                                type="number"
                                inputMode="numeric"
                                value={formData.targetPrice}
                                onChange={(e) => setFormData({ ...formData, targetPrice: e.target.value })}
                                placeholder="0"
                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary"
                                disabled={isSubmitting}
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className={`w-full py-3 rounded-xl font-bold transition-all ${isSubmitting
                                    ? 'bg-white/10 text-white/30 cursor-not-allowed'
                                    : 'bg-secondary text-black hover:bg-secondary/90 shadow-lg shadow-secondary/30'
                                }`}
                        >
                            {isSubmitting ? 'Menyimpan...' : 'Simpan Wishlist'}
                        </button>
                    </div>
                </form>
            )}

            {/* Wishlist Items */}
            {wishlists.length === 0 ? (
                <div className="text-center py-12">
                    <div className="text-6xl mb-4">🎯</div>
                    <h3 className="text-xl font-semibold text-white mb-2">Belum Ada Wishlist</h3>
                    <p className="text-white/50 mb-4">
                        Mulai rencanakan impianmu dengan menambahkan wishlist!
                    </p>
                    <button
                        onClick={() => setShowForm(true)}
                        className="bg-primary hover:bg-primary/90 text-white px-6 py-3 rounded-xl font-semibold transition-all active:scale-95"
                    >
                        + Tambah Wishlist Pertama
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {wishlists.map((item) => (
                        <div
                            key={item.id}
                            className="bg-gradient-to-br from-white/10 to-white/5 rounded-xl p-5 border border-white/10 hover:border-primary/50 transition-all"
                        >
                            {/* Item Header */}
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex-1">
                                    <h3 className="text-lg font-bold text-white mb-1">{item.itemName}</h3>
                                    <p className="text-primary text-xl font-bold">
                                        {formatCurrency(item.targetPrice)}
                                    </p>
                                </div>
                                <span className="text-3xl">🎁</span>
                            </div>

                            {/* Progress Bar */}
                            <div className="mb-3">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm text-white/70">Progress</span>
                                    <span className="text-sm font-bold text-secondary">
                                        {item.progress.toFixed(0)}%
                                    </span>
                                </div>
                                <div className="bg-white/10 rounded-full h-3 overflow-hidden">
                                    <div
                                        className="bg-gradient-to-r from-secondary to-green-400 h-full rounded-full transition-all duration-500"
                                        style={{ width: `${item.progress}%` }}
                                    ></div>
                                </div>
                            </div>

                            {/* Saved & Remaining */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-white/5 rounded-lg p-3">
                                    <p className="text-xs text-white/50 mb-1">Terkumpul</p>
                                    <p className="text-secondary font-bold text-sm">
                                        {formatCurrency(item.savedAmount)}
                                    </p>
                                </div>
                                <div className="bg-white/5 rounded-lg p-3">
                                    <p className="text-xs text-white/50 mb-1">Sisa</p>
                                    <p className="text-orange-400 font-bold text-sm">
                                        {formatCurrency(item.remaining)}
                                    </p>
                                </div>
                            </div>

                            {/* Achievement Badge */}
                            {item.progress >= 100 && (
                                <div className="mt-3 bg-secondary/20 border border-secondary rounded-lg p-2 flex items-center justify-center gap-2">
                                    <span className="text-lg">🎉</span>
                                    <span className="text-secondary font-bold text-sm">Target Tercapai!</span>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default WishlistTracker;

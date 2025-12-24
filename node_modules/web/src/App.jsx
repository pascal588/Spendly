import { useState } from 'react';
import QuickAddTransaction from './components/QuickAddTransaction';
import VibeCheckDashboard from './components/VibeCheckDashboard';
import WishlistTracker from './components/WishlistTracker';

function App() {
  // Mock user ID for single-user MVP
  const userId = 'user-001';
  const [refreshKey, setRefreshKey] = useState(0);

  const handleTransactionAdded = () => {
    // Trigger refresh of dashboard
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-surface border-b border-white/10 sticky top-0 z-10 backdrop-blur-lg bg-surface/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-purple-600 rounded-xl flex items-center justify-center">
                <span className="text-2xl">💰</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Spendly</h1>
                <p className="text-xs text-white/50">Finance tracker anti-ribet</p>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-2 bg-white/5 px-4 py-2 rounded-xl border border-white/10">
              <div className="w-8 h-8 bg-gradient-to-br from-secondary to-green-400 rounded-full flex items-center justify-center">
                <span className="text-sm">👤</span>
              </div>
              <span className="text-white text-sm font-medium">Gen Z User</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Dashboard */}
          <div className="lg:col-span-2 space-y-6">
            <VibeCheckDashboard key={refreshKey} userId={userId} />
            <WishlistTracker userId={userId} />
          </div>

          {/* Right Column - Quick Add */}
          <div className="lg:col-span-1">
            <div className="sticky top-24">
              <QuickAddTransaction
                userId={userId}
                onTransactionAdded={handleTransactionAdded}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-surface border-t border-white/10 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-white/50 text-sm">
            <p>© 2024 Spendly - Personal Finance Management untuk Gen Z</p>
            <p className="mt-1">Built with ❤️ using React + Fastify + PostgreSQL</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;


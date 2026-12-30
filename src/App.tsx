import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { AdminOrdersPanel } from './components/AdminOrdersPanel';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { AuthModal } from './components/AuthModal';
import { CollaborationSection } from './components/CollaborationSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { PartnersMarquee } from './components/PartnersMarquee';
import { PriceCatalog } from './components/PriceCatalog';
import { ServicesBento } from './components/ServicesBento';
import { WorkflowSection } from './components/WorkflowSection';
import { AuthProvider } from './context/AuthContext';
import {
  PRICE_ITEMS,
  type CategoryId,
  type EstimateEntry,
  type PriceItem,
} from './data/catalog';

const STORAGE_KEY = 'dekhil-dental-lab-estimate-v1';

function loadSavedEstimate(): EstimateEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<{ id: string; quantity: number }>;
    if (!Array.isArray(parsed)) return [];
    const entries: EstimateEntry[] = [];
    for (const row of parsed) {
      const item = PRICE_ITEMS.find((p) => p.id === row.id);
      if (item && Number.isInteger(row.quantity) && row.quantity > 0) {
        entries.push({ item, quantity: row.quantity });
      }
    }
    return entries;
  } catch {
    return [];
  }
}

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [estimate, setEstimate] = useState<EstimateEntry[]>(() => loadSavedEstimate());
  const [transferSignal, setTransferSignal] = useState(0);
  const [discoverySignal, setDiscoverySignal] = useState(0);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [showAdmin, setShowAdmin] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === '#admin'
  );

  useEffect(() => {
    const syncFromHash = () => {
      setShowAdmin(window.location.hash === '#admin');
    };
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  useEffect(() => {
    try {
      const compact = estimate.map((e) => ({ id: e.item.id, quantity: e.quantity }));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage quota errors
    }
  }, [estimate]);

  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleSelectCategoryFromBento = useCallback(
    (categoryId: CategoryId) => {
      setSelectedCategory(categoryId);
      scrollToSection('tarifs');
    },
    [scrollToSection]
  );

  const handleAddItem = useCallback((item: PriceItem) => {
    setEstimate((prev) => {
      const existing = prev.find((e) => e.item.id === item.id);
      if (existing) {
        return prev.map((e) =>
          e.item.id === item.id ? { ...e, quantity: e.quantity + 1 } : e
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
  }, []);

  const handleUpdateQty = useCallback((itemId: string, delta: number) => {
    setEstimate((prev) =>
      prev
        .map((e) => (e.item.id === itemId ? { ...e, quantity: e.quantity + delta } : e))
        .filter((e) => e.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((itemId: string) => {
    setEstimate((prev) => prev.filter((e) => e.item.id !== itemId));
  }, []);

  const handleClearEstimate = useCallback(() => {
    setEstimate([]);
  }, []);

  const handleSendEstimateToForm = useCallback(() => {
    setTransferSignal((n) => n + 1);
    scrollToSection('contact');
  }, [scrollToSection]);

  const handleRequestDiscoveryOffer = useCallback(() => {
    setDiscoverySignal((n) => n + 1);
    scrollToSection('contact');
  }, [scrollToSection]);

  const handleOpenQuote = useCallback(() => {
    scrollToSection('contact');
  }, [scrollToSection]);

  const handleOpenLogin = useCallback(() => {
    setAuthModalOpen(true);
  }, []);

  const handleOpenAccount = useCallback(() => {
    scrollToSection('espace-praticien');
  }, [scrollToSection]);

  const handleCloseAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const handleOpenAdmin = useCallback(() => {
    setAuthModalOpen(false);
    setShowAdmin(true);
    if (window.location.hash !== '#admin') {
      window.location.hash = 'admin';
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleCloseAdmin = useCallback(() => {
    setShowAdmin(false);
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (showAdmin) {
    return (
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <AdminOrdersPanel onBackToSite={handleCloseAdmin} />
        </AuthProvider>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <div className="relative min-h-screen overflow-x-clip bg-transparent text-[#152536]">
        <AmbientBackdrop />
        <div className="relative z-10">
        <Navbar
          onOpenQuote={handleOpenQuote}
          onOpenLogin={handleOpenLogin}
          onOpenAccount={handleOpenAccount}
          onOpenAdmin={handleOpenAdmin}
        />
        <main>
          <Hero onRequestDiscoveryOffer={handleRequestDiscoveryOffer} />
          <ServicesBento onSelectCategory={handleSelectCategoryFromBento} />
          <PartnersMarquee />
          <CollaborationSection onRequestDiscoveryOffer={handleRequestDiscoveryOffer} />
          <PriceCatalog
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            estimate={estimate}
            onAddItem={handleAddItem}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onClearEstimate={handleClearEstimate}
            onSendEstimateToForm={handleSendEstimateToForm}
          />
          <WorkflowSection />
          <ContactSection
            estimate={estimate}
            transferSignal={transferSignal}
            discoverySignal={discoverySignal}
          />
        </main>
        <Footer onOpenAdmin={handleOpenAdmin} />
        </div>
        <AuthModal isOpen={authModalOpen} onClose={handleCloseAuthModal} />
        </div>
      </AuthProvider>
    </MotionConfig>
  );
}

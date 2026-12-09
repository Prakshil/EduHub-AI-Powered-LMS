import React from 'react';
import { Layout } from '@/components/Layout';
import Hero from '@/components/hero/Hero';
import Features from '@/components/features/Features';
import Pricing from '@/components/pricing/Pricing';
import Testimonials from '@/components/testimonials/Testimonials';
import CTASection from '@/components/cta/CTASection';
import FAQ from '@/components/faq/FAQ';
import Footer from '@/components/footer/Footer';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Layout>
        <Hero />
        <div id="features">
          <Features />
        </div>
        <div id="pricing">
          <Pricing />
        </div>
        <div id="testimonials">
          <Testimonials />
        </div>
        <div id="about">
          <CTASection />
        </div>
        <div id="faq">
          <FAQ />
        </div>
        <Footer />
      </Layout>
    </div>
  );
};

export default LandingPage;
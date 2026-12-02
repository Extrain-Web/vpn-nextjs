import React, { Suspense } from "react";
import { connection } from "next/server";
import HeroSlider from "@/components/hero-slider";
import HomeFeatures from "@/components/home-features";
import ProductShowcase from "@/components/product-showcase";
import ProductsSkeleton from "@/components/products-skeleton";
import HowItWorks from "@/components/how-it-works";
import FAQSection from "@/components/faq-section";
import Footer from "@/components/footer";
import { listCategories, listPublicProducts } from "@/lib/server/catalog";

/** Loads the live catalog from the database on every request. */
async function HomeProducts() {
  await connection();
  const products = listPublicProducts();
  const categories = listCategories().map((c) => c.name);
  return <ProductShowcase initialProducts={products} categories={categories} />;
}

export default function Home() {
  return (
    <div className="w-full min-h-screen bg-slate-50 flex flex-col justify-between">
      <div>
        {/* 1. FULL-WIDTH HERO BANNER SLIDER */}
        <HeroSlider />

        {/* 2. 4 CLEAN, SPACIOUS FEATURE CARDS */}
        <HomeFeatures />

        {/* 3. FULL PRODUCT SHOWCASE (DIRECTLY ON HOME PAGE) */}
        <Suspense fallback={<ProductsSkeleton />}>
          <HomeProducts />
        </Suspense>

        {/* 4. HOW IT WORKS (3 SIMPLE STEPS TO BUY & CONNECT) */}
        <HowItWorks />

        {/* 5. FREQUENTLY ASKED QUESTIONS (FAQ ACCORDION & 24/7 SUPPORT) */}
        <FAQSection />
      </div>

      {/* 6. CLEAN MODERN FOOTER */}
      <Footer />
    </div>
  );
}

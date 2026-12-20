"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { InteractiveDemoEditor } from "@/components/landing/demo";

export default function Hero() {
  const router = useRouter();

  const handleExploreDemo = () => {
    const demoElement = document.getElementById("live-demo-showcase");
    if (demoElement) {
      demoElement.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section
      className="pt-12 sm:pt-16 md:pt-20 pb-16 sm:pb-20 md:pb-24 border-b border-[#d9cfb8] bg-[#f1ebdc] relative overflow-hidden"
      role="region"
      aria-label="CitePilot Hero and Interactive Demo"
      data-testid="landing-hero"
    >
      <Container size="default" className="flex flex-col items-center text-center">
        {/* Top Eyebrow Tag */}
        <Badge
          variant="teal"
          size="md"
          dot
          fontMono
          uppercase
          className="mb-4 sm:mb-6"
          data-testid="hero-badge"
        >
          AI Citation Audit
        </Badge>

        {/* Display Headline in Manrope */}
        <h1
          className="font-display font-extrabold text-3xl sm:text-5xl md:text-6xl lg:text-[64px] leading-[1.08] tracking-[-0.0100em] text-[#221d16] max-w-4xl mx-auto"
          data-testid="hero-headline"
        >
          Verify every citation. <br className="hidden sm:inline" />
          <span className="text-[#1E5E4B]">Before your reader does.</span>
        </h1>

        {/* Centered Editorial Subtext */}
        <p
          className="mt-4 sm:mt-6 font-sans text-base sm:text-lg md:text-xl leading-relaxed text-[#5c5344] max-w-2xl mx-auto"
          data-testid="hero-subtext"
        >
          Like an editor with a red pen, CitePilot marks up your manuscript for uncited claims and
          missing or mismatched references, then checks each source against Crossref and OpenAlex for anything fabricated or quietly retracted. fabricated or quietly retracted.
        </p>

        {/* Dual CTAs */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5 w-full sm:w-auto">
          <Button
            variant="primary"
            size="lg"
            withArrow
            onClick={() => router.push("/dashboard")}
            className="w-full sm:w-auto font-display font-bold text-base"
            aria-label="Get CitePilot — it's free"
            data-testid="hero-btn-primary"
          >
            Get CitePilot — it&apos;s free
          </Button>

          <Button
            variant="secondary"
            size="lg"
            onClick={handleExploreDemo}
            className="w-full sm:w-auto font-display font-semibold text-base"
            aria-label="Explore live interactive demo"
            data-testid="hero-btn-demo"
          >
            Explore live demo
          </Button>
        </div>

        {/* Legal Microcopy */}
        <div
          className="mt-4 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 text-xs text-[#6b6152] font-medium tracking-tight"
          data-testid="hero-microcopy"
        >
          <span>Free for individual researchers</span>
          <span className="text-[#d9cfb8]">•</span>
          <span>No credit card required</span>
          <span className="text-[#d9cfb8]">•</span>
          <span>Your text is never used for training</span>
        </div>

        {/* Live Interactive Demo Embedding Showcase */}
        <div
          id="live-demo-showcase"
          className="mt-12 sm:mt-16 w-full max-w-[1200px] text-left"
          data-testid="hero-demo-container"
        >
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#faf6ec] border border-b-0 border-[#d9cfb8] rounded-t-lg text-xs font-semibold text-[#5c5344]">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-[#1E5E4B] inline-block" />
              <span>See CitePilot on an example document</span>
            </div>
            <span className="text-[#6b6152] hidden sm:inline">No sign-up needed</span>
          </div>

          <div className="border border-[#d9cfb8] rounded-b-lg bg-[#ffffff] shadow-none overflow-hidden">
            <InteractiveDemoEditor />
          </div>
        </div>
      </Container>
    </section>
  );
}

"use client";

import { useRouter } from "next/navigation";

export default function SubscriptionSection() {
  const router = useRouter();

  return (
    <section
      id="pricing"
      className="py-16 sm:py-24 px-4 sm:px-8 border-b-2 border-rule bg-paper relative overflow-hidden"
      aria-label="Subscription and Pricing Plans"
    >
      <div className="max-w-[1200px] mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <span className="inline-block px-3.5 py-1 rounded-full border-2 border-ink text-xs font-black uppercase tracking-wider bg-card text-ink mb-4 shadow-sm">
            Simple Pricing
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-ink tracking-tight mb-4">
            Accelerate your research with confidence
          </h2>
          <p className="text-base sm:text-lg text-ink-soft leading-relaxed font-medium">
            Choose the plan that fits your manuscript verification needs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto items-stretch">
          {/* Free Tier */}
          <div className="bg-paper-card border-2 border-rule rounded-2xl p-6 sm:p-8 flex flex-col justify-between hover:border-ink transition-all duration-200">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-extrabold text-ink">Free</h3>
                <span className="px-3 py-1 bg-paper border border-rule text-xs font-bold rounded-full text-ink-soft">
                  Basic Access
                </span>
              </div>
              <div className="mb-6">
                <span className="text-4xl font-black text-ink">$0</span>
                <span className="text-ink-soft text-sm font-semibold ml-2">/ month</span>
              </div>
              <p className="text-sm text-ink-soft mb-6 font-medium">
                Perfect for quick citation checks and reference list inspection.
              </p>

              <ul className="space-y-3 mb-8 text-sm text-ink">
                {[
                  { ok: true,  text: "Up to 1,500 words per audit" },
                  { ok: true,  text: "All 10 citation style checks" },
                  { ok: true,  text: "Citation, reference, claim & style findings" },
                  { ok: true,  text: "Audit history for signed-in accounts" },
                  { ok: false, text: "PDF & annotated DOCX exports" },
                ].map(({ ok, text }) => (
                  <li key={text} className={`flex items-start gap-2.5 ${!ok ? "opacity-50" : ""}`}>
                    <i className={`fas ${ok ? "fa-check text-[#285235]" : "fa-times text-rule"} mt-0.5 text-xs`} />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              onClick={() => router.push("/dashboard")}
              className="w-full py-3 px-4 border-2 border-ink rounded-xl font-extrabold text-ink bg-paper hover:bg-paper-card transition-colors text-center"
            >
              Use Free Workspace
            </button>
          </div>

          {/* Student Tier */}
          <div className="bg-paper-card border-2 border-rule rounded-2xl p-6 sm:p-8 flex flex-col justify-between hover:border-ink transition-all duration-200 relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-ink text-paper text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-bl-xl">
              Coming Soon
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-extrabold text-ink">CitePilot Student</h3>
              </div>

              <div className="mb-6">
                <span className="text-4xl font-black text-ink">$4.99</span>
                <span className="text-ink-soft text-sm font-semibold ml-1">/ month</span>
              </div>

              <p className="text-sm text-ink-soft mb-6 font-medium">
                Built for students writing theses and dissertations.
              </p>

              <ul className="space-y-3 mb-8 text-sm text-ink">
                {[
                  "<strong>Unlimited</strong> manuscript & reference audits",
                  "<strong>All citation styles</strong> — APA, MLA, Chicago, Harvard & more",
                  "Up to 200,000 characters per audit",
                  "Export PDF diagnostic reports & annotated DOCX",
                  "Detailed explanations on every finding",
                ].map((text) => (
                  <li key={text} className="flex items-start gap-2.5">
                    <i className="fas fa-check text-[#285235] mt-0.5 text-xs flex-none" />
                    <span dangerouslySetInnerHTML={{ __html: text }} />
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 pt-4 border-t border-rule">
              <a
                href="mailto:support@citepilot.ai?subject=CitePilot%20Student%20Plan"
                className="w-full py-3 px-4 border-2 border-rule rounded-xl font-extrabold text-ink-soft bg-paper hover:bg-paper-card transition-colors text-center block"
              >
                Email us to join the waitlist
              </a>
            </div>
          </div>

          {/* Professional Tier */}
          <div className="bg-paper-card border-2 border-rule rounded-2xl p-6 sm:p-8 flex flex-col justify-between hover:border-ink transition-all duration-200 relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-ink text-paper text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-bl-xl">
              Coming Soon
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-extrabold text-ink flex items-center gap-2">
                  <i className="fas fa-bolt text-[#7a530c]" /> CitePilot Professional
                </h3>
              </div>

              <div className="mb-6">
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black text-ink">$12.99</span>
                  <span className="text-ink-soft text-sm font-semibold ml-1">/ month</span>
                </div>
                <p className="text-xs text-ink-soft font-semibold mt-1">
                  Coming soon — join the waitlist for launch updates
                </p>
              </div>

              <p className="text-sm text-ink-soft mb-6 font-medium">
                Comprehensive solution for researchers, universities, journal reviewers, and academic writers.
              </p>

              <ul className="space-y-3 mb-6 text-sm text-ink font-medium">
                {[
                  "<strong>Unlimited</strong> manuscript & reference audits",
                  "<strong>Cross-verification</strong> with Crossref & OpenAlex metadata & retraction flags",
                  "<strong>All 10 citation styles</strong> & style rule inspection",
                  "Annotated DOCX & PDF diagnostic reports",
                  "Responsive email support",
                ].map((text) => (
                  <li key={text} className="flex items-start gap-2.5">
                    <i className="fas fa-check text-[#285235] mt-0.5 text-xs flex-none" />
                    <span dangerouslySetInnerHTML={{ __html: text }} />
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 pt-4 border-t border-rule">
              <a href="mailto:support@citepilot.ai?subject=CitePilot%20Professional%20Plan" className="w-full py-3 px-4 border-2 border-rule rounded-xl font-extrabold text-ink-soft bg-paper hover:bg-paper-card transition-colors text-center block">
                Email us to join the waitlist
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

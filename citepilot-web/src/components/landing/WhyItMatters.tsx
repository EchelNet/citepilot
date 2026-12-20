export default function WhyItMatters() {
  return (
    <section className="py-12 sm:py-20 border-t-2 border-rule bg-paper" id="problem">
      <div className="max-w-[1080px] mx-auto px-4 sm:px-8">
        <div className="max-w-[58ch] mb-8 sm:mb-11">
          <span className="font-type text-[13px] font-bold tracking-wider text-ink-faint block mb-2.5 before:content-['§\\0020']">
            Why it matters
          </span>
          <h2 className="font-type font-bold text-[clamp(24px,3vw,32px)] leading-[1.25] m-0 text-ink">
            Three ways a citation can quietly sink your paper.
          </h2>
          <p className="mt-3.5 text-ink-soft text-base leading-[1.6] font-medium">
            None of these show up in a spell-check. All of them can show up in a reviewer’s report.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-6">
          <div className="bg-paper-card border-2 border-rule p-6 pr-5.5 relative shadow-sm rounded-xl">
            <div className="w-[76px] h-[76px] rounded-full border-3 border-red text-red flex items-center justify-center text-center font-bold text-[9.5px] tracking-wider uppercase leading-[1.3] p-1.5 absolute -top-4 -right-3.5 -rotate-10 bg-paper-card shadow-sm">
              Missing
            </div>
            <h3 className="font-type text-[17px] font-bold mt-1.5 mb-2.5 max-w-[85%] text-ink">
              Missing &amp; Unverified Citations
            </h3>
            <p className="text-[14.5px] leading-[1.6] text-ink-soft m-0 font-medium">
              Claims with no citation, in-text citations with no matching bibliography entry, or sources that cannot be located in academic databases.
            </p>
          </div>

          <div className="bg-paper-card border-2 border-rule p-6 pr-5.5 relative shadow-sm rounded-xl">
            <div className="w-[76px] h-[76px] rounded-full border-3 border-ochre text-ochre flex items-center justify-center text-center font-bold text-[9.5px] tracking-wider uppercase leading-[1.3] p-1.5 absolute -top-4 -right-3.5 rotate-7 bg-paper-card shadow-sm">
              Mismatched
            </div>
            <h3 className="font-type text-[17px] font-bold mt-1.5 mb-2.5 max-w-[85%] text-ink">
              Mismatched Reference Details
            </h3>
            <p className="text-[14.5px] leading-[1.6] text-ink-soft m-0 font-medium">
              The paper exists, but the year, author, pages or journal title in your reference list do not match the record.
            </p>
          </div>

          <div className="bg-paper-card border-2 border-rule p-6 pr-5.5 relative shadow-sm rounded-xl">
            <div className="w-[76px] h-[76px] rounded-full border-3 border-green text-green flex items-center justify-center text-center font-bold text-[9.5px] tracking-wider uppercase leading-[1.3] p-1.5 absolute -top-4 -right-3.5 -rotate-6 bg-paper-card shadow-sm">
              Retracted
            </div>
            <h3 className="font-type text-[17px] font-bold mt-1.5 mb-2.5 max-w-[85%] text-ink">
              Retracted Literature Alerts
            </h3>
            <p className="text-[14.5px] leading-[1.6] text-ink-soft m-0 font-medium">
              A real paper, cited in good faith, that has since been withdrawn by its publisher.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}


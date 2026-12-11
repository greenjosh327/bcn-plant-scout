import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Plant Scout Giveaway Archive | Base Camp North",
  description: "No BCN Plant Scout giveaway is currently open.",
  robots: { index: false, follow: false }
};

export default function ChallengePage() {
  return (
    <main className="container max-w-3xl py-12 md:py-16">
      <p className="text-xs font-black uppercase tracking-widest text-stone">
        BCN Plant Scout
      </p>
      <h1 className="mt-3 text-3xl font-black text-pine md:text-5xl">
        No giveaway is open
      </h1>
      <p className="mt-4 max-w-xl leading-7 text-ink/80">
        The October–November 2026 giveaway preview is closed. This page does not accept entries.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a className="button button-primary min-h-11" href="https://basecampnorthpa.com/articles/how-to-use-bcn-plant-scout-in-the-field">
          Read the Plant Scout field guide
        </a>
        <a className="button button-secondary min-h-11" href="https://apps.apple.com/us/app/bcn-plant-scout/id6784878818">
          Download for iPhone
        </a>
        <a className="button button-secondary min-h-11" href="https://play.google.com/store/apps/details?id=com.basecampnorth.bcnplantscout">
          Download for Android
        </a>
      </div>
    </main>
  );
}

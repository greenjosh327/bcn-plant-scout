import Image from "next/image";
import Link from "next/link";
import { shopPolicyLinks, shopPolicyUrl } from "@/lib/shop-policies";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-pine/10 bg-pine text-white">
      <div className="container grid gap-8 py-12 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <div className="relative h-24 w-64 overflow-hidden rounded-md bg-white sm:w-72">
            <Image
              src="/images/bcn-logo.png"
              alt="Base Camp North"
              fill
              sizes="(min-width: 640px) 288px, 256px"
              loading="eager"
              className="object-contain p-2"
            />
          </div>
          <h2 className="mt-3 text-3xl font-black">Resilience into roots.</h2>
          <p className="mt-4 max-w-xl text-sm leading-6 text-sage">
            Native plants, seed collection, and habitat work for people rebuilding habitat one
            backyard, trail edge, and woodland patch at a time.
          </p>
        </div>
        <div className="grid gap-2 text-sm">
          <p className="font-black uppercase tracking-[0.18em] text-sage">Shop</p>
          <Link href="/shop?category=Plants">Plants</Link>
          <Link href="/shop?category=Cuttings">Cuttings</Link>
          <Link href="/shop?category=Seeds">Seeds</Link>
        </div>
        <div className="grid gap-2 text-sm">
          <p className="font-black uppercase tracking-[0.18em] text-sage">BCN</p>
          <Link href="https://scout.basecampnorthpa.com">Plant Scout App</Link>
          <Link href="/about">About BCN</Link>
          <Link href="/contact">Contact</Link>
        </div>
      </div>
      <nav aria-label="Shop policies and contact" className="container flex flex-wrap gap-x-6 gap-y-1 border-t border-white/20 py-5 text-sm">
        {shopPolicyLinks.map(link => <Link key={link.path} href={shopPolicyUrl(link.path)} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">{link.label}</Link>)}
      </nav>
    </footer>
  );
}

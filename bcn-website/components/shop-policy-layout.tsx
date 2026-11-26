import type { ReactNode } from "react";
import Link from "next/link";
import { shopPolicyLinks } from "@/lib/shop-policies";

export function ShopPolicyLayout({ title, intro, children, draft = false }: {
  title: string; intro: string; children: ReactNode; draft?: boolean;
}) {
  return (
    <main className="container py-10 md:py-14">
      <article className="mx-auto max-w-3xl">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-stone">BCN Shop</p>
        <h1 className="mt-3 break-words text-4xl font-black tracking-tight text-pine sm:text-5xl">{title}</h1>
        <p className="mt-5 text-lg leading-8 text-ink/80">{intro}</p>
        {draft ? <aside aria-label="Policy review status" className="mt-6 rounded-md border border-rust/40 bg-parchment p-5 text-ink">
          <h2 className="font-black text-pine">Draft for owner review</h2>
          <p className="mt-2 leading-7">This page is not yet an approved shop policy. Items marked for review need a decision from Base Camp North before this policy is finalized.</p>
        </aside> : null}
        <nav aria-label="Shop information" className="my-8 flex flex-wrap gap-x-5 gap-y-1 border-y border-pine/15 py-3">
          {shopPolicyLinks.map(link => <Link className="inline-flex min-h-11 items-center font-bold text-pine underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4" key={link.path} href={link.path}>{link.label}</Link>)}
        </nav>
        <div className="space-y-8 [&_h2]:text-2xl [&_h2]:font-black [&_h2]:text-pine [&_p]:mt-3 [&_p]:leading-7 [&_p]:text-ink/80 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_li]:leading-7 [&_a]:break-words [&_a]:font-bold [&_a]:text-pine [&_a]:underline [&_a]:underline-offset-4">
          {children}
        </div>
      </article>
    </main>
  );
}

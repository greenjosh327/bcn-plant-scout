import type { Metadata } from "next";
import { AdminCatalogEditor } from "@/components/admin-catalog-editor";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false
  }
};

export default function AdminPage() {
  return <><nav aria-label="Additional Shop administration" className="container pt-6"><a className="button button-secondary" href="/admin/editorial">Editorial and advertising readiness</a></nav><AdminCatalogEditor /></>;
}

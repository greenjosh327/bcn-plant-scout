import { permanentRedirect } from "next/navigation";

export default function ReturnsAlias() {
  permanentRedirect("/returns");
}

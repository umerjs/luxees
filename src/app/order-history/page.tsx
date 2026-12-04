import { permanentRedirect } from "next/navigation";

export default function LegacyOrderHistoryRedirect() {
  permanentRedirect("/orders");
}

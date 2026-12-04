import { permanentRedirect } from "next/navigation";

export default async function LegacyProductRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  permanentRedirect(`/products/${encodeURIComponent(id)}`);
}

import { Button } from "@/components/ui/button";
import { Facebook, X, Mail, Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";

interface SocialShareProps {
  productName: string;
  productUrl: string;
}

export const SocialShare = ({ productName, productUrl }: SocialShareProps) => {
  const fullUrl = `${window.location.origin}${productUrl}`;
  const encodedUrl = encodeURIComponent(fullUrl);
  const encodedTitle = encodeURIComponent(productName);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(fullUrl);
    toast.success("Link copied to clipboard!");
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-medium">Share:</span>
      <div className="flex gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9"
          onClick={() => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, '_blank')}
        >
          <Facebook className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9"
          onClick={() => window.open(`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`, '_blank')}
        >
          <X className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9"
          onClick={() => window.location.href = `mailto:?subject=${encodedTitle}&body=Check out this product: ${fullUrl}`}
        >
          <Mail className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9"
          onClick={copyToClipboard}
        >
          <LinkIcon className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

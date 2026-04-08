import { Star } from "lucide-react";
import { APP_NAME } from "@/lib/constants";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 text-accent-500" fill="currentColor" />
            <span className="font-bold text-brand-900">{APP_NAME}</span>
          </div>
          <p className="text-sm text-muted-foreground">
            &copy; {currentYear} {APP_NAME}. جميع الحقوق محفوظة.
          </p>
        </div>
      </div>
    </footer>
  );
}

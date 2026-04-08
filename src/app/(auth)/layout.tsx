import { Star } from "lucide-react";
import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      {/* Left panel - branding (hidden on mobile) */}
      <div className="hidden bg-gradient-to-bl from-brand-600 to-brand-800 lg:flex lg:w-1/2 lg:flex-col lg:items-center lg:justify-center lg:p-12">
        <div className="text-center">
          <Star className="mx-auto mb-6 h-16 w-16 text-accent-400" fill="currentColor" />
          <h1 className="mb-4 text-4xl font-bold text-white">نجم</h1>
          <p className="text-xl text-brand-100">طريقك نحو التفوق في اختبار القدرات</p>
          <div className="mt-12 grid grid-cols-3 gap-8 text-center">
            <div>
              <p className="text-3xl font-bold text-white">+5,000</p>
              <p className="mt-1 text-sm text-brand-200">سؤال</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-white">+10,000</p>
              <p className="mt-1 text-sm text-brand-200">طالب</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-white">95%</p>
              <p className="mt-1 text-sm text-brand-200">رضا</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel - form */}
      <div className="flex w-full flex-col items-center justify-center px-4 py-12 lg:w-1/2">
        <Link href="/" className="mb-8 flex items-center gap-2 lg:hidden">
          <Star className="h-8 w-8 text-accent-500" fill="currentColor" />
          <span className="text-2xl font-bold text-brand-900">نجم</span>
        </Link>
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}

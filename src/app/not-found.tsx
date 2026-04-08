import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <h1 className="mb-2 text-6xl font-bold text-brand-600">404</h1>
      <h2 className="mb-4 text-2xl font-semibold text-gray-900">
        الصفحة غير موجودة
      </h2>
      <p className="mb-8 max-w-md text-muted-foreground">
        عذرا، الصفحة التي تبحث عنها غير موجودة. قد تكون قد نقلت أو حذفت.
      </p>
      <Link
        href="/"
        className="rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-700"
      >
        العودة للرئيسية
      </Link>
    </div>
  );
}

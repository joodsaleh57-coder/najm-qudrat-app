"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { auth, ApiError } from "@/lib/api-client";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    try {
      const { user } = await auth.signIn({ email, password });
      if (!user.hasCompletedDiagnostic) {
        router.push("/diagnostic");
      } else {
        router.push(callbackUrl);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-gray-900">تسجيل الدخول</h1>
      <p className="mb-8 text-muted-foreground">
        سجّل دخولك لمتابعة التدريب والتحضير لاختبار القدرات
      </p>

      {error && (
        <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <Input
          id="email"
          name="email"
          type="email"
          label="البريد الإلكتروني"
          placeholder="example@email.com"
          required
          autoComplete="email"
          dir="ltr"
          className="text-left"
        />

        <Input
          id="password"
          name="password"
          type="password"
          label="كلمة المرور"
          placeholder="أدخل كلمة المرور"
          required
          autoComplete="current-password"
          dir="ltr"
          className="text-left"
        />

        <Button
          type="submit"
          disabled={loading}
          className="w-full"
          size="lg"
        >
          {loading ? "جارٍ تسجيل الدخول..." : "تسجيل الدخول"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        ليس لديك حساب؟{" "}
        <Link
          href="/auth/signup"
          className="font-medium text-brand-600 hover:text-brand-700"
        >
          إنشاء حساب جديد
        </Link>
      </p>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
        </div>
      }
    >
      <SignInForm />
    </Suspense>
  );
}

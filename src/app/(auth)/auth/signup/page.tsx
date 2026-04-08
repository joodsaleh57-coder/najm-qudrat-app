"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { auth, ApiError } from "@/lib/api-client";

export default function SignUpPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFieldErrors({});

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    try {
      const { user } = await auth.signUp({ name, email, password });
      // New user: redirect to diagnostic
      if (!user.hasCompletedDiagnostic) {
        router.push("/diagnostic");
      } else {
        router.push("/dashboard");
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.details) setFieldErrors(err.details);
      } else {
        setError("حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-gray-900">إنشاء حساب جديد</h1>
      <p className="mb-8 text-muted-foreground">
        أنشئ حسابك وابدأ رحلتك نحو التفوق في اختبار القدرات
      </p>

      {error && (
        <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <Input
          id="name"
          name="name"
          type="text"
          label="الاسم الكامل"
          placeholder="أدخل اسمك"
          required
          autoComplete="name"
          error={fieldErrors.name?.[0]}
        />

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
          error={fieldErrors.email?.[0]}
        />

        <Input
          id="password"
          name="password"
          type="password"
          label="كلمة المرور"
          placeholder="8 أحرف على الأقل"
          required
          minLength={8}
          autoComplete="new-password"
          dir="ltr"
          className="text-left"
          error={fieldErrors.password?.[0]}
        />

        <Button
          type="submit"
          disabled={loading}
          className="w-full"
          size="lg"
        >
          {loading ? "جارٍ إنشاء الحساب..." : "إنشاء حساب"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        لديك حساب بالفعل؟{" "}
        <Link
          href="/auth/signin"
          className="font-medium text-brand-600 hover:text-brand-700"
        >
          تسجيل الدخول
        </Link>
      </p>
    </div>
  );
}

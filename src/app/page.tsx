import Link from "next/link";
import { Star, BookOpen, Brain, TrendingUp, Target } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";

const features = [
  {
    icon: Brain,
    title: "تعلم تكيفي بالذكاء الاصطناعي",
    titleEn: "AI-Powered Adaptive Learning",
    description: "محرك ذكي يحلل أداءك ويقدم أسئلة مخصصة لمستواك",
  },
  {
    icon: BookOpen,
    title: "بنك أسئلة شامل",
    titleEn: "Comprehensive Question Bank",
    description: "آلاف الأسئلة في القسم اللفظي والكمي مع شروحات مفصلة",
  },
  {
    icon: TrendingUp,
    title: "تتبع التقدم",
    titleEn: "Progress Tracking",
    description: "لوحة تحكم تعرض تطورك وتحدد نقاط القوة والضعف",
  },
  {
    icon: Target,
    title: "اختبارات محاكاة",
    titleEn: "Mock Tests",
    description: "اختبارات تحاكي الاختبار الحقيقي بتوقيت دقيق",
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-bl from-brand-50 via-white to-accent-50 py-20 sm:py-28">
        {/* Decorative background elements */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute left-1/4 top-1/4 h-64 w-64 rounded-full bg-brand-100/40 blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 h-64 w-64 rounded-full bg-accent-100/40 blur-3xl" />
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            {/* Badge */}
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-brand-100 px-4 py-1.5 text-sm font-medium text-brand-700">
              <Star className="h-4 w-4" fill="currentColor" />
              <span>منصة تعليمية ذكية</span>
            </div>

            {/* Main heading */}
            <h1 className="mb-6 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
              {APP_NAME}
            </h1>
            <p className="mb-4 text-xl text-gray-600 sm:text-2xl">{APP_TAGLINE}</p>
            <p className="mx-auto mb-10 max-w-xl text-base text-muted-foreground">
              استعد لاختبار القدرات العامة بأسلوب ذكي ومخصص. محرك تعلم تكيفي يساعدك على
              تحقيق أعلى الدرجات.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/practice"
                className="inline-flex w-full items-center justify-center rounded-xl bg-brand-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-brand-600/25 transition-all hover:bg-brand-700 hover:shadow-xl sm:w-auto"
              >
                ابدأ التدريب مجانا
              </Link>
              <Link
                href="/tests"
                className="inline-flex w-full items-center justify-center rounded-xl border border-border bg-white px-8 py-3.5 text-base font-semibold text-gray-700 transition-colors hover:bg-gray-50 sm:w-auto"
              >
                اختبار تجريبي
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold text-gray-900">
              كل ما تحتاجه للتفوق
            </h2>
            <p className="text-lg text-muted-foreground">
              أدوات متكاملة مصممة خصيصا لمساعدتك في التحضير لاختبار القدرات
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <Card key={feature.titleEn} className="text-center">
                <CardHeader>
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
                    <feature.icon className="h-6 w-6" />
                  </div>
                  <CardTitle>{feature.title}</CardTitle>
                </CardHeader>
                <CardDescription>{feature.description}</CardDescription>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-brand-900 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 text-center sm:grid-cols-3">
            {[
              { value: "+5,000", label: "سؤال في بنك الأسئلة" },
              { value: "+10,000", label: "طالب مستفيد" },
              { value: "95%", label: "نسبة رضا المستخدمين" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-3xl font-bold text-white sm:text-4xl">{stat.value}</p>
                <p className="mt-2 text-brand-200">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-gradient-to-l from-brand-600 to-brand-700 px-8 py-14 text-center shadow-xl sm:px-16">
            <h2 className="mb-4 text-3xl font-bold text-white">
              مستعد للبداية؟
            </h2>
            <p className="mx-auto mb-8 max-w-xl text-lg text-brand-100">
              انضم الآن وابدأ رحلتك نحو التفوق في اختبار القدرات
            </p>
            <Link
              href="/practice"
              className="inline-flex items-center justify-center rounded-xl bg-white px-8 py-3.5 text-base font-semibold text-brand-700 shadow-lg transition-all hover:bg-brand-50"
            >
              ابدأ الآن
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

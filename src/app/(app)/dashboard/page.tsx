"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Star, Target, BookOpen, TrendingUp, Zap } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { diagnostic, type DiagnosticResult } from "@/lib/api-client";

export default function DashboardPage() {
  const { user } = useAuth();
  const [results, setResults] = useState<DiagnosticResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadResults() {
      try {
        const data = await diagnostic.getResults();
        setResults(data);
      } catch {
        // No diagnostic yet, that's okay
      } finally {
        setLoading(false);
      }
    }
    loadResults();
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  // User hasn't taken diagnostic yet
  if (!results || !user?.hasCompletedDiagnostic) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-100">
          <Zap className="h-10 w-10 text-brand-600" />
        </div>
        <h1 className="mb-3 text-2xl font-bold text-gray-900">
          مرحبا {user?.name}!
        </h1>
        <p className="mb-8 max-w-md text-muted-foreground">
          لنبدأ بالاختبار التشخيصي لتحديد مستواك الحالي. سيساعدنا هذا في تخصيص
          خطة تدريب مناسبة لك.
        </p>
        <Link href="/diagnostic">
          <Button size="lg">ابدأ الاختبار التشخيصي</Button>
        </Link>
      </div>
    );
  }

  const weakTopics = [...results.topicScores]
    .sort((a, b) => a.mastery - b.mastery)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          مرحبا {user?.name}! <Star className="inline h-6 w-6 text-accent-500" fill="currentColor" />
        </h1>
        <p className="mt-1 text-muted-foreground">
          إليك ملخص أدائك الحالي
        </p>
      </div>

      {/* Score Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <ScoreCard
          label="الدرجة الكلية"
          score={results.score}
          icon={Target}
          color="brand"
        />
        <ScoreCard
          label="القسم اللفظي"
          score={results.verbalScore}
          icon={BookOpen}
          color="blue"
        />
        <ScoreCard
          label="القسم الكمي"
          score={results.quantScore}
          icon={TrendingUp}
          color="green"
        />
      </div>

      {/* Stats Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="text-center">
          <p className="text-3xl font-bold text-gray-900">{results.totalQuestions}</p>
          <p className="mt-1 text-sm text-muted-foreground">أسئلة مجابة</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-gray-900">{results.correctAnswers}</p>
          <p className="mt-1 text-sm text-muted-foreground">إجابات صحيحة</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-gray-900">
            {results.totalQuestions > 0
              ? Math.round((results.correctAnswers / results.totalQuestions) * 100)
              : 0}%
          </p>
          <p className="mt-1 text-sm text-muted-foreground">نسبة الدقة</p>
        </Card>
      </div>

      {/* Weak Topics */}
      <Card>
        <CardHeader>
          <CardTitle>المهارات الأضعف</CardTitle>
          <CardDescription>
            ركّز على هذه المواضيع لتحسين درجتك
          </CardDescription>
        </CardHeader>
        <div className="space-y-4">
          {weakTopics.map((topic) => (
            <div key={topic.skillId} className="flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-900">
                    {topic.skillName}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        topic.section === "verbal" ? "info" : "warning"
                      }
                    >
                      {topic.section === "verbal" ? "لفظي" : "كمي"}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {Math.round(topic.mastery * 100)}%
                    </span>
                  </div>
                </div>
                <ProgressBar
                  value={topic.mastery * 100}
                  size="sm"
                  barClassName={
                    topic.mastery < 0.3
                      ? "bg-red-500"
                      : topic.mastery < 0.6
                        ? "bg-amber-500"
                        : "bg-green-500"
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Quick Actions */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/progress">
          <Card className="cursor-pointer transition-shadow hover:shadow-md">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
                <BarChart3 className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-base">عرض التقرير الكامل</CardTitle>
                <CardDescription>تحليل مفصل لكل مهارة</CardDescription>
              </div>
            </div>
          </Card>
        </Link>
        <Link href="/diagnostic/results">
          <Card className="cursor-pointer transition-shadow hover:shadow-md">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-100 text-accent-600">
                <Star className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-base">نتائج التشخيص</CardTitle>
                <CardDescription>عرض نتائج الاختبار التشخيصي</CardDescription>
              </div>
            </div>
          </Card>
        </Link>
      </div>
    </div>
  );
}

function ScoreCard({
  label,
  score,
  icon: Icon,
  color,
}: {
  label: string;
  score: number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}) {
  const colorMap: Record<string, string> = {
    brand: "bg-brand-100 text-brand-600",
    blue: "bg-blue-100 text-blue-600",
    green: "bg-green-100 text-green-600",
  };

  return (
    <Card>
      <div className="flex items-center gap-4">
        <div
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-xl",
            colorMap[color]
          )}
        >
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{score}%</p>
        </div>
      </div>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-8 w-48" />
        <Skeleton className="mt-2 h-5 w-64" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}

// Need to import cn for ScoreCard
import { cn } from "@/lib/utils";
import { BarChart3 } from "lucide-react";

"use client";

import { useEffect, useState } from "react";
import { BarChart3, BookOpen, Calculator, TrendingUp } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { diagnostic, type DiagnosticResult } from "@/lib/api-client";

export default function ProgressPage() {
  const [results, setResults] = useState<DiagnosticResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await diagnostic.getResults();
        setResults(data);
      } catch {
        // No results
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (!results) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <BarChart3 className="mb-4 h-12 w-12 text-gray-300" />
        <h2 className="mb-2 text-xl font-bold text-gray-900">لا توجد بيانات بعد</h2>
        <p className="text-muted-foreground">أكمل الاختبار التشخيصي أولا لعرض تقدمك.</p>
      </div>
    );
  }

  const allTopics = [...results.topicScores].sort(
    (a, b) => a.mastery - b.mastery
  );
  const verbalTopics = allTopics.filter((t) => t.section === "verbal");
  const quantTopics = allTopics.filter((t) => t.section === "quantitative");
  const weakTopics = allTopics.filter((t) => t.mastery < 0.5);
  const strongTopics = allTopics.filter((t) => t.mastery >= 0.7);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">تقرير التقدم</h1>
        <p className="mt-1 text-muted-foreground">
          تحليل مفصل لأدائك في كل مهارة
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="text-center">
          <p className="text-3xl font-bold text-brand-600">{results.score}%</p>
          <p className="mt-1 text-sm text-muted-foreground">الدرجة الكلية</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-blue-600">{results.verbalScore}%</p>
          <p className="mt-1 text-sm text-muted-foreground">اللفظي</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-green-600">{results.quantScore}%</p>
          <p className="mt-1 text-sm text-muted-foreground">الكمي</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-gray-900">
            {results.correctAnswers}/{results.totalQuestions}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">إجابات صحيحة</p>
        </Card>
      </div>

      {/* Insights */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className={weakTopics.length > 0 ? "border-red-200" : ""}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-5 w-5 text-red-500 rotate-180" />
              مهارات تحتاج تحسين ({weakTopics.length})
            </CardTitle>
          </CardHeader>
          {weakTopics.length > 0 ? (
            <div className="space-y-2">
              {weakTopics.map((t) => (
                <div key={t.skillId} className="flex items-center justify-between text-sm">
                  <span className="text-gray-700">{t.skillName}</span>
                  <Badge variant="danger">{Math.round(t.mastery * 100)}%</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">لا توجد مهارات ضعيفة - عمل رائع!</p>
          )}
        </Card>

        <Card className={strongTopics.length > 0 ? "border-green-200" : ""}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-5 w-5 text-green-500" />
              نقاط القوة ({strongTopics.length})
            </CardTitle>
          </CardHeader>
          {strongTopics.length > 0 ? (
            <div className="space-y-2">
              {strongTopics.map((t) => (
                <div key={t.skillId} className="flex items-center justify-between text-sm">
                  <span className="text-gray-700">{t.skillName}</span>
                  <Badge variant="success">{Math.round(t.mastery * 100)}%</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">استمر في التدريب لتحقيق مهارات قوية.</p>
          )}
        </Card>
      </div>

      {/* Verbal Section Detail */}
      {verbalTopics.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-blue-600" />
              <CardTitle>القسم اللفظي</CardTitle>
            </div>
            <CardDescription>درجتك: {results.verbalScore}%</CardDescription>
          </CardHeader>
          <div className="space-y-4">
            {verbalTopics.map((topic) => (
              <TopicDetailRow key={topic.skillId} topic={topic} />
            ))}
          </div>
        </Card>
      )}

      {/* Quantitative Section Detail */}
      {quantTopics.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-green-600" />
              <CardTitle>القسم الكمي</CardTitle>
            </div>
            <CardDescription>درجتك: {results.quantScore}%</CardDescription>
          </CardHeader>
          <div className="space-y-4">
            {quantTopics.map((topic) => (
              <TopicDetailRow key={topic.skillId} topic={topic} />
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function TopicDetailRow({
  topic,
}: {
  topic: DiagnosticResult["topicScores"][0];
}) {
  const percentage = Math.round(topic.mastery * 100);
  const barColor =
    percentage < 30
      ? "bg-red-500"
      : percentage < 60
        ? "bg-amber-500"
        : "bg-green-500";
  const statusVariant =
    percentage < 30
      ? "danger"
      : percentage < 60
        ? "warning"
        : ("success" as const);

  return (
    <div className="rounded-lg border border-border p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-medium text-gray-900">{topic.skillName}</span>
        <Badge variant={statusVariant}>{percentage}%</Badge>
      </div>
      <ProgressBar value={percentage} size="sm" barClassName={barColor} />
      <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
        <span>
          إجابات صحيحة: {topic.correct}/{topic.attempted}
        </span>
      </div>
    </div>
  );
}

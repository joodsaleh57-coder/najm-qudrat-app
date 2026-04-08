"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Trophy, BookOpen, Calculator, ArrowLeft } from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { diagnostic, type DiagnosticResult } from "@/lib/api-client";

export default function DiagnosticResultsPage() {
  const [results, setResults] = useState<DiagnosticResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const data = await diagnostic.getResults();
        setResults(data);
      } catch {
        setError("لم يتم العثور على نتائج الاختبار التشخيصي.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (error || !results) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <p className="mb-4 text-muted-foreground">{error || "لا توجد نتائج"}</p>
        <Link href="/diagnostic">
          <Button>ابدأ الاختبار التشخيصي</Button>
        </Link>
      </div>
    );
  }

  const scoreLevel =
    results.score >= 80
      ? { label: "ممتاز", color: "text-green-600", bg: "bg-green-100" }
      : results.score >= 60
        ? { label: "جيد", color: "text-amber-600", bg: "bg-amber-100" }
        : { label: "يحتاج تحسين", color: "text-red-600", bg: "bg-red-100" };

  const verbalTopics = results.topicScores.filter((t) => t.section === "verbal");
  const quantTopics = results.topicScores.filter((t) => t.section === "quantitative");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className={cn("mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl", scoreLevel.bg)}>
          <Trophy className={cn("h-8 w-8", scoreLevel.color)} />
        </div>
        <h1 className="mb-1 text-2xl font-bold text-gray-900">نتائج الاختبار التشخيصي</h1>
        <p className="text-muted-foreground">
          مستواك الحالي: <span className={cn("font-semibold", scoreLevel.color)}>{scoreLevel.label}</span>
        </p>
      </div>

      {/* Score Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="text-center">
          <div className="mb-2 flex items-center justify-center">
            <Trophy className="h-5 w-5 text-brand-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{results.score}%</p>
          <p className="mt-1 text-sm text-muted-foreground">الدرجة الكلية</p>
        </Card>
        <Card className="text-center">
          <div className="mb-2 flex items-center justify-center">
            <BookOpen className="h-5 w-5 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{results.verbalScore}%</p>
          <p className="mt-1 text-sm text-muted-foreground">اللفظي</p>
        </Card>
        <Card className="text-center">
          <div className="mb-2 flex items-center justify-center">
            <Calculator className="h-5 w-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{results.quantScore}%</p>
          <p className="mt-1 text-sm text-muted-foreground">الكمي</p>
        </Card>
      </div>

      {/* Summary */}
      <Card>
        <div className="grid grid-cols-2 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-gray-900">{results.correctAnswers}</p>
            <p className="text-sm text-muted-foreground">إجابة صحيحة</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{results.totalQuestions}</p>
            <p className="text-sm text-muted-foreground">إجمالي الأسئلة</p>
          </div>
        </div>
      </Card>

      {/* Verbal Topics */}
      {verbalTopics.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant="info">لفظي</Badge>
              <CardTitle className="text-base">المهارات اللفظية</CardTitle>
            </div>
          </CardHeader>
          <div className="space-y-4">
            {verbalTopics.map((topic) => (
              <TopicRow key={topic.skillId} topic={topic} />
            ))}
          </div>
        </Card>
      )}

      {/* Quantitative Topics */}
      {quantTopics.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant="warning">كمي</Badge>
              <CardTitle className="text-base">المهارات الكمية</CardTitle>
            </div>
          </CardHeader>
          <div className="space-y-4">
            {quantTopics.map((topic) => (
              <TopicRow key={topic.skillId} topic={topic} />
            ))}
          </div>
        </Card>
      )}

      {/* Actions */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/dashboard" className="flex-1">
          <Button variant="primary" size="lg" className="w-full">
            الذهاب للوحة التحكم
            <ArrowLeft className="mr-2 h-4 w-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
}

function TopicRow({ topic }: { topic: DiagnosticResult["topicScores"][0] }) {
  const percentage = Math.round(topic.mastery * 100);
  const barColor =
    percentage < 30
      ? "bg-red-500"
      : percentage < 60
        ? "bg-amber-500"
        : "bg-green-500";

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm font-medium text-gray-900">{topic.skillName}</span>
        <span className="text-sm text-muted-foreground">
          {topic.correct}/{topic.attempted} ({percentage}%)
        </span>
      </div>
      <ProgressBar value={percentage} size="sm" barClassName={barColor} />
    </div>
  );
}

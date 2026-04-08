"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Stethoscope, CheckCircle2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  diagnostic,
  type DiagnosticQuestion,
  ApiError,
} from "@/lib/api-client";

type Phase = "intro" | "testing" | "submitting";

interface AnswerRecord {
  questionId: string;
  selectedOption: number;
  timeSpentSec: number;
}

export default function DiagnosticPage() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("intro");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<DiagnosticQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [questionStartTime, setQuestionStartTime] = useState<number>(Date.now());
  const [error, setError] = useState<string | null>(null);
  const [startLoading, setStartLoading] = useState(false);

  const currentQuestion = questions[currentIndex];
  const progress = questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0;

  async function handleStart() {
    setStartLoading(true);
    setError(null);
    try {
      const data = await diagnostic.start();
      setSessionId(data.sessionId);
      setQuestions(data.questions);
      setPhase("testing");
      setQuestionStartTime(Date.now());
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "CONFLICT") {
          // Already taken diagnostic
          router.push("/dashboard");
          return;
        }
        setError(err.message);
      } else {
        setError("حدث خطأ. يرجى المحاولة مرة أخرى.");
      }
    } finally {
      setStartLoading(false);
    }
  }

  const handleNext = useCallback(() => {
    if (selectedOption === null || !currentQuestion) return;

    const timeSpent = Math.round((Date.now() - questionStartTime) / 1000);
    const newAnswer: AnswerRecord = {
      questionId: currentQuestion.id,
      selectedOption,
      timeSpentSec: timeSpent,
    };

    const updatedAnswers = [...answers, newAnswer];
    setAnswers(updatedAnswers);
    setSelectedOption(null);

    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setQuestionStartTime(Date.now());
    } else {
      // Last question - submit
      handleSubmit(updatedAnswers);
    }
  }, [selectedOption, currentQuestion, questionStartTime, answers, currentIndex, questions.length]);

  async function handleSubmit(finalAnswers: AnswerRecord[]) {
    if (!sessionId) return;
    setPhase("submitting");
    try {
      await diagnostic.submit(sessionId, finalAnswers);
      router.push("/diagnostic/results");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("حدث خطأ أثناء تسليم الإجابات.");
      }
      setPhase("testing");
    }
  }

  // Intro phase
  if (phase === "intro") {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-100">
          <Stethoscope className="h-10 w-10 text-brand-600" />
        </div>
        <h1 className="mb-3 text-2xl font-bold text-gray-900">
          الاختبار التشخيصي
        </h1>
        <p className="mb-2 max-w-md text-muted-foreground">
          سنقدم لك 30 سؤالا (15 لفظي + 15 كمي) لتحديد مستواك الحالي في
          اختبار القدرات.
        </p>

        <div className="mb-8 mt-6 grid grid-cols-3 gap-6 text-center">
          <div>
            <p className="text-2xl font-bold text-brand-600">30</p>
            <p className="text-xs text-muted-foreground">سؤال</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-brand-600">~20</p>
            <p className="text-xs text-muted-foreground">دقيقة</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-brand-600">2</p>
            <p className="text-xs text-muted-foreground">قسم</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <Button onClick={handleStart} disabled={startLoading} size="lg">
          {startLoading ? "جارٍ التحميل..." : "ابدأ الاختبار"}
        </Button>
      </div>
    );
  }

  // Submitting phase
  if (phase === "submitting") {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <div className="mb-6 h-12 w-12 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
        <h2 className="text-xl font-bold text-gray-900">جارٍ حساب النتائج...</h2>
        <p className="mt-2 text-muted-foreground">يرجى الانتظار</p>
      </div>
    );
  }

  // Testing phase
  if (!currentQuestion) return null;

  return (
    <div className="mx-auto max-w-2xl">
      {/* Progress header */}
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            السؤال {currentIndex + 1} من {questions.length}
          </span>
          <Badge variant={currentQuestion.section === "verbal" ? "info" : "warning"}>
            {currentQuestion.section === "verbal" ? "لفظي" : "كمي"}
          </Badge>
        </div>
        <ProgressBar value={progress} size="sm" />
      </div>

      {/* Question card */}
      <Card className="mb-6 p-6 sm:p-8">
        <p className="mb-6 text-lg font-medium leading-relaxed text-gray-900">
          {currentQuestion.text}
        </p>

        {/* Options */}
        <div className="space-y-3">
          {currentQuestion.options.map((option, index) => (
            <button
              key={index}
              onClick={() => setSelectedOption(index)}
              className={cn(
                "w-full rounded-xl border-2 px-5 py-4 text-right text-sm font-medium transition-all",
                selectedOption === index
                  ? "border-brand-500 bg-brand-50 text-brand-700"
                  : "border-border bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50"
              )}
            >
              <span className="ml-3 inline-flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-600">
                {["أ", "ب", "ج", "د"][index]}
              </span>
              {option}
            </button>
          ))}
        </div>
      </Card>

      {/* Actions */}
      <div className="flex justify-between">
        <div className="text-sm text-muted-foreground">
          {currentQuestion.skillName}
        </div>
        <Button
          onClick={handleNext}
          disabled={selectedOption === null}
          size="lg"
        >
          {currentIndex < questions.length - 1 ? (
            <>
              التالي
              <ArrowLeft className="mr-2 h-4 w-4" />
            </>
          ) : (
            <>
              <CheckCircle2 className="ml-2 h-4 w-4" />
              تسليم الاختبار
            </>
          )}
        </Button>
      </div>

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}

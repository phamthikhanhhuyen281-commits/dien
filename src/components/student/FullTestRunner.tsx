import React, { useState, useEffect } from 'react';
import { 
  Hourglass, FileText, CheckCircle2, ChevronRight, Play, AlertCircle, 
  ChevronLeft, Award, ThumbsUp, Volume2, ShieldAlert
} from 'lucide-react';
import { Exam, User, VocabularyItem, HighlightItem } from '../../types';
import ExamSectionPractice from './ExamSectionPractice';

interface FullTestRunnerProps {
  exam: Exam & {
    sections?: any[];
    passages?: any[];
    writingTask1?: any;
    writingTask2?: any;
  };
  currentUser: User;
  onBack: () => void;
  onAddVocab: (vocab: any) => Promise<void>;
  onAddHighlight: (highlight: any) => Promise<void>;
  onDeleteHighlight: (id: string) => Promise<void>;
  highlightList: HighlightItem[];
  vocabList: VocabularyItem[];
  language: 'vi' | 'en';
}

type Step = 'intro' | 'listening' | 'listening-submitted' | 'reading' | 'reading-submitted' | 'writing' | 'results';

export default function FullTestRunner({
  exam,
  currentUser,
  onBack,
  onAddVocab,
  onAddHighlight,
  onDeleteHighlight,
  highlightList,
  vocabList,
  language
}: FullTestRunnerProps) {
  const [step, setStep] = useState<Step>('intro');
  const [listeningAnswers, setListeningAnswers] = useState<Record<string, string>>({});
  const [listeningScore, setListeningScore] = useState(0);
  const [listeningCorrectCount, setListeningCorrectCount] = useState(0);

  const [readingAnswers, setReadingAnswers] = useState<Record<string, string>>({});
  const [readingScore, setReadingScore] = useState(0);
  const [readingCorrectCount, setReadingCorrectCount] = useState(0);

  const [writingAnswers, setWritingAnswers] = useState<Record<string, string>>({});
  const [essayText1, setEssayText1] = useState('');
  const [essayText2, setEssayText2] = useState('');

  // Total Timer for active steps (each section has its own individual timer derived from Firestore)
  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleListeningComplete = (answers: Record<string, string>, score: number, correctCount: number) => {
    setListeningAnswers(answers);
    setListeningScore(score);
    setListeningCorrectCount(correctCount);
    setStep('listening-submitted');
  };

  const handleReadingComplete = (answers: Record<string, string>, score: number, correctCount: number) => {
    setReadingAnswers(answers);
    setReadingScore(score);
    setReadingCorrectCount(correctCount);
    setStep('reading-submitted');
  };

  const handleWritingComplete = (answers: Record<string, string>) => {
    setWritingAnswers(answers);
    setStep('results');
  };

  // Construct a sub-exam for Listening practice inside the Full Test
  const listeningExam = {
    ...exam,
    type: 'listening' as const,
    duration: exam.duration ? Math.round(exam.duration / 3) : 30 // or custom Listening duration
  };

  // Construct a sub-exam for Reading practice inside the Full Test
  const readingExam = {
    ...exam,
    type: 'reading' as const,
    duration: exam.duration ? Math.round(exam.duration / 3) : 60 // or custom Reading duration
  };

  // Construct a sub-exam for Writing practice inside the Full Test
  const writingExam = {
    ...exam,
    type: 'writing' as const,
    duration: exam.duration ? Math.round(exam.duration / 3) : 60 // or custom Writing duration
  };

  return (
    <div className="space-y-6">
      {step === 'intro' && (
        <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-8 shadow-xl text-center space-y-6 animate-scale-up">
          <div className="w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center mx-auto">
            <Award size={36} />
          </div>

          <div>
            <span className="text-[10px] bg-red-100 text-red-700 font-extrabold uppercase tracking-widest px-3 py-1 rounded-full">
              🚨 {language === 'vi' ? 'Chế độ mô phỏng thi thật' : 'Real Test Simulation Mode'}
            </span>
            <h3 className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-100 mt-4 leading-tight">
              {exam.title}
            </h3>
            <p className="text-xs text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
              {language === 'vi'
                ? 'Chào mừng bạn đến với kỳ thi thử IELTS chính thức. Bạn sẽ trải qua tuần tự 3 kỹ năng: Listening, Reading, và Writing dưới áp lực thời gian thực tế.'
                : 'Welcome to the formal IELTS practice exam. You will sequentially sit for Listening, Reading, and Writing under real-time conditions.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-left border-y border-slate-50 dark:border-slate-800 py-5">
            <div className="text-center space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Listening</span>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">4 Sections</span>
            </div>
            <div className="text-center space-y-1 border-x border-slate-50 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Reading</span>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">3 Passages</span>
            </div>
            <div className="text-center space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Writing</span>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Task 1 & 2</span>
            </div>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-2xl text-left text-xs text-slate-500 leading-relaxed space-y-2">
            <p className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <ShieldAlert size={14} className="text-amber-500" />
              <span>{language === 'vi' ? 'Quy chế phòng thi:' : 'Exam Regulations:'}</span>
            </p>
            <p>{language === 'vi' ? '• Đồng hồ đếm ngược sẽ tự nộp bài khi hết giờ.' : '• Timer will auto-submit when it expires.'}</p>
            <p>{language === 'vi' ? '• Ở chế độ này, đáp án và tài liệu dịch sẽ KHÔNG được hiển thị sau khi nộp.' : '• Answers and transcript explanations are hidden after submit.'}</p>
          </div>

          <div className="flex gap-3 justify-center text-xs">
            <button
              onClick={onBack}
              className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 rounded-xl font-bold"
            >
              {language === 'vi' ? 'Quay lại' : 'Back'}
            </button>
            <button
              onClick={() => setStep('listening')}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md shadow-blue-500/10 flex items-center gap-1.5"
            >
              <Play size={14} fill="white" />
              <span>{language === 'vi' ? 'Bắt Đầu Làm Bài' : 'Start Exam'}</span>
            </button>
          </div>
        </div>
      )}

      {/* 1. LISTENING ACTIVE STEP */}
      {step === 'listening' && (
        <ExamSectionPractice
          exam={listeningExam}
          currentUser={currentUser}
          onBack={onBack}
          onAddVocab={onAddVocab}
          onAddHighlight={onAddHighlight}
          onDeleteHighlight={onDeleteHighlight}
          highlightList={highlightList}
          vocabList={vocabList}
          language={language}
          isFullTestMode={true}
          onFullTestSectionComplete={handleListeningComplete}
        />
      )}

      {/* 2. LISTENING SUBMITTED -> PROMPT TO READING */}
      {step === 'listening-submitted' && (
        <div className="max-w-md mx-auto bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-8 shadow-xl text-center space-y-5 animate-scale-up">
          <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <h4 className="text-lg font-black text-slate-800 dark:text-slate-100">
              {language === 'vi' ? 'Hoàn thành Listening' : 'Listening Submitted'}
            </h4>
            <p className="text-xs text-slate-500 mt-1 leading-normal">
              {language === 'vi'
                ? 'Đáp án phần nghe của bạn đã được ghi nhận. Hãy chuẩn bị sẵn sàng cho phần thi đọc tiếp theo.'
                : 'Your listening response has been stored. Get ready for your Reading test.'}
            </p>
          </div>
          <button
            onClick={() => setStep('reading')}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/10 flex items-center justify-center gap-1.5"
          >
            <span>{language === 'vi' ? 'Tiếp tục Reading' : 'Continue to Reading'}</span>
            <ChevronRight size={14} />
          </button>
        </div>
      )}

      {/* 3. READING ACTIVE STEP */}
      {step === 'reading' && (
        <ExamSectionPractice
          exam={readingExam}
          currentUser={currentUser}
          onBack={onBack}
          onAddVocab={onAddVocab}
          onAddHighlight={onAddHighlight}
          onDeleteHighlight={onDeleteHighlight}
          highlightList={highlightList}
          vocabList={vocabList}
          language={language}
          isFullTestMode={true}
          onFullTestSectionComplete={handleReadingComplete}
        />
      )}

      {/* 4. READING SUBMITTED -> PROMPT TO WRITING */}
      {step === 'reading-submitted' && (
        <div className="max-w-md mx-auto bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-8 shadow-xl text-center space-y-5 animate-scale-up">
          <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <h4 className="text-lg font-black text-slate-800 dark:text-slate-100">
              {language === 'vi' ? 'Hoàn thành Reading' : 'Reading Submitted'}
            </h4>
            <p className="text-xs text-slate-500 mt-1 leading-normal">
              {language === 'vi'
                ? 'Đáp án phần đọc của bạn đã được ghi nhận. Hãy chuyển sang kỹ năng viết.'
                : 'Your reading response has been stored. Move on to your Writing test.'}
            </p>
          </div>
          <button
            onClick={() => setStep('writing')}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/10 flex items-center justify-center gap-1.5"
          >
            <span>{language === 'vi' ? 'Tiếp tục Writing' : 'Continue to Writing'}</span>
            <ChevronRight size={14} />
          </button>
        </div>
      )}

      {/* 5. WRITING ACTIVE STEP */}
      {step === 'writing' && (
        <ExamSectionPractice
          exam={writingExam}
          currentUser={currentUser}
          onBack={onBack}
          onAddVocab={onAddVocab}
          onAddHighlight={onAddHighlight}
          onDeleteHighlight={onDeleteHighlight}
          highlightList={highlightList}
          vocabList={vocabList}
          language={language}
          isFullTestMode={true}
          onFullTestSectionComplete={handleWritingComplete}
        />
      )}

      {/* 6. FINAL RESULTS PANEL */}
      {step === 'results' && (
        <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-8 shadow-xl text-center space-y-6 animate-scale-up">
          <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 size={36} />
          </div>

          <div>
            <span className="text-[10px] bg-emerald-100 text-emerald-700 font-extrabold uppercase px-3 py-1 rounded-full">
              🎉 {language === 'vi' ? 'Đã hoàn thành thi thử' : 'Mock Exam Completed'}
            </span>
            <h3 className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-100 mt-4">
              {language === 'vi' ? 'Tổng Hợp Kết Quả Thi Thử' : 'Cumulative Mock Results'}
            </h3>
            <p className="text-xs text-slate-500 mt-2">
              {language === 'vi'
                ? 'Đây là chế độ thi mô phỏng thực tế. Bạn đã hoàn thành toàn bộ bài thi. Kết quả thi được lưu lại dưới đây:'
                : 'Real exam simulator. You have sat through all required papers. Your raw scores:'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-3">
            <div className="p-4 bg-blue-50/50 dark:bg-blue-950/10 rounded-2xl border border-blue-100 dark:border-blue-900 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Listening</span>
              <span className="text-xl font-extrabold text-slate-800 dark:text-slate-100">Band {listeningScore}</span>
              <span className="block text-[10px] text-slate-500 font-semibold">{listeningCorrectCount} / {exam.sections?.flatMap(s => s.questions || []).length || 40} correct</span>
            </div>

            <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/10 rounded-2xl border border-emerald-100 dark:border-emerald-900 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Reading</span>
              <span className="text-xl font-extrabold text-slate-800 dark:text-slate-100">Band {readingScore}</span>
              <span className="block text-[10px] text-slate-500 font-semibold">{readingCorrectCount} / {exam.passages?.flatMap(p => p.questions || []).length || 40} correct</span>
            </div>

            <div className="p-4 bg-amber-50/50 dark:bg-amber-950/10 rounded-2xl border border-amber-100 dark:border-amber-900 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Writing</span>
              <span className="text-xl font-extrabold text-slate-800 dark:text-slate-100">Submitted</span>
              <span className="block text-[10px] text-slate-500 font-semibold">Awaiting teacher grade</span>
            </div>
          </div>

          <p className="text-xs text-slate-400 italic max-w-md mx-auto leading-normal">
            ⚠️ {language === 'vi' 
              ? 'Vì đây là chế độ thi thử thật (Real Test Mode), hệ thống không hiển thị đáp án chi tiết, transcript, giải nghĩa từ vựng hay bản dịch mẫu.'
              : 'As this is Real Test Mode, detailed correct answers, transcript explanations, translation guides, or writing samples are hidden.'}
          </p>

          <button
            onClick={onBack}
            className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:text-slate-300 dark:bg-slate-800 rounded-xl text-xs font-bold transition-all"
          >
            {language === 'vi' ? 'Quay lại Trang chủ' : 'Back to Home'}
          </button>
        </div>
      )}
    </div>
  );
}

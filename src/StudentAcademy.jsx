// Student Academy — join by code/link, strict CBT attempt (timer + palette),
// teacher notes padhna, apne scores + feedback dekhna.
import React, { useEffect, useRef, useState } from 'react';
import {
  KeyRound, FileText, Trophy, Clock, CheckCircle, XCircle, Languages,
  ArrowLeft, Loader2, BookOpen, GraduationCap, AlertTriangle,
} from 'lucide-react';
import {
  getTestByCode, submitAcademyTest, subscribeSharedNotes, subscribeMySubmissions, scoreAnswers,
} from './academy.js';
import { LoadingState, EmptyState, inputCls, labelCls, primaryBtn, ghostBtn } from './ui.jsx';

const formatTime = (seconds) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export default function StudentAcademy({ user, userData, initialCode = '' }) {
  const [section, setSection] = useState('join'); // join | notes | results
  const [code, setCode] = useState(initialCode || '');
  const [joinedTest, setJoinedTest] = useState(null);
  const [joinBusy, setJoinBusy] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [notes, setNotes] = useState([]);
  const [results, setResults] = useState([]);

  // CBT attempt state
  const [attempting, setAttempting] = useState(false);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [responses, setResponses] = useState({});
  const [markedForReview, setMarkedForReview] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const [breaches, setBreaches] = useState(0);
  const [language, setLanguage] = useState('en');
  const submittedRef = useRef(false);
  const responsesRef = useRef(responses);
  const breachesRef = useRef(breaches);
  responsesRef.current = responses;
  breachesRef.current = breaches;

  const studentName = userData?.name || user?.displayName || user?.email || 'Student';

  useEffect(() => {
    const unsubNotes = subscribeSharedNotes(setNotes, (e) => console.error(e));
    const unsubResults = subscribeMySubmissions(user.uid, setResults, (e) => console.error(e));
    return () => { unsubNotes && unsubNotes(); unsubResults && unsubResults(); };
  }, [user.uid]);

  const handleJoin = async (codeOverride) => {
    const normalized = (codeOverride ?? code).trim().toUpperCase();
    if (!normalized) { setJoinError('6-character join code daalo.'); return; }
    setJoinBusy(true);
    setJoinError('');
    try {
      const test = await getTestByCode(normalized);
      if (!test) {
        setJoinError('Ye code nahi mila. Teacher se sahi code lo.');
        setJoinedTest(null);
        return;
      }
      if (!Array.isArray(test.questions) || test.questions.length === 0) {
        setJoinError('Is test me abhi koi question nahi hai.');
        setJoinedTest(null);
        return;
      }
      setJoinedTest(test);
      setAttempting(false);
      setIsSubmitted(false);
      setResult(null);
    } catch (e) {
      console.error(e);
      setJoinError(`Join nahi ho paya: ${e.message}`);
    } finally {
      setJoinBusy(false);
    }
  };

  // Auto-join when opened via ?join=CODE
  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
      handleJoin(initialCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCode]);

  const startAttempt = () => {
    if (!joinedTest) return;
    submittedRef.current = false;
    setCurrentQIndex(0);
    setResponses({});
    setMarkedForReview({});
    setBreaches(0);
    breachesRef.current = 0;
    setTimeLeft(joinedTest.durationSec || 600);
    setIsSubmitted(false);
    setResult(null);
    setAttempting(true);
  };

  const handleSubmit = async (confirmSubmission = true) => {
    if (submittedRef.current || !joinedTest) return;
    const unanswered = (joinedTest.questions || []).length - Object.keys(responsesRef.current).length;
    if (confirmSubmission && !window.confirm(
      unanswered > 0
        ? `Aapke ${unanswered} question unanswered hain. Submit kar dein?`
        : 'Test submit kar dein?'
    )) return;

    submittedRef.current = true;
    const scored = scoreAnswers(joinedTest.questions, responsesRef.current, joinedTest.markingScheme);
    setResult({ ...scored, answers: { ...responsesRef.current }, breaches: breachesRef.current });
    setIsSubmitted(true);
    setAttempting(false);

    try {
      await submitAcademyTest({
        testId: joinedTest.id,
        studentId: user.uid,
        studentName,
        answers: responsesRef.current,
        score: scored.score,
        total: scored.total,
        correct: scored.correct,
        maxScore: scored.maxScore,
      });
    } catch (e) {
      console.error('Academy submission save failed:', e);
      alert('Score dikh raha hai, lekin submission save nahi hui. Teacher ko bata dein.');
    }
  };

  // Timer
  useEffect(() => {
    if (!attempting || isSubmitted) return;
    if (timeLeft <= 0) {
      handleSubmit(false);
      return;
    }
    const t = setTimeout(() => setTimeLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, attempting, isSubmitted]);

  // Strict-mode breach tracking (tab switch while attempting)
  useEffect(() => {
    if (!attempting || isSubmitted) return;
    const handler = () => {
      if (document.hidden) {
        breachesRef.current += 1;
        setBreaches(breachesRef.current);
      }
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, [attempting, isSubmitted]);

  const getQuestionText = (q) => (language === 'hi' && q.question_hi ? q.question_hi : q.question_en || q.question || '');
  const getOptions = (q) => (language === 'hi' && q.options_hi?.length === 4 ? q.options_hi : q.options_en || q.options || []);
  const getExplanation = (q) => (language === 'hi' && q.explanation_hi ? q.explanation_hi : q.explanation_en || q.explanation || 'Solution available nahi hai.');

  const tabs = [
    { id: 'join', label: 'Join Test', icon: KeyRound },
    { id: 'notes', label: 'Notes', icon: FileText },
    { id: 'results', label: 'My Results', icon: Trophy },
  ];

  // ---------- Strict CBT attempt screen ----------
  if (attempting && joinedTest) {
    const currentQ = joinedTest.questions[currentQIndex];
    return (
      <div className="flex flex-col h-screen bg-slate-950">
        <div className="h-14 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-4 gap-2">
          <h1 className="font-bold text-slate-200 truncate max-w-[40%] text-sm">{joinedTest.title}</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLanguage((l) => (l === 'en' ? 'hi' : 'en'))}
              className="flex items-center gap-1 px-2 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded text-xs font-bold text-slate-300"
              aria-label="Switch Language"
            >
              <Languages className="w-3 h-3" />
              {language === 'en' ? 'EN' : 'HI'}
            </button>
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded font-mono font-bold text-sm ${timeLeft < 60 ? 'bg-red-900/50 text-red-400' : 'bg-slate-800 text-emerald-400'}`}>
              <Clock className="w-4 h-4" />
              {formatTime(timeLeft)}
            </div>
            <button onClick={() => handleSubmit(true)} className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded text-xs font-bold">
              SUBMIT
            </button>
          </div>
        </div>

        {breaches > 0 && (
          <div className="bg-yellow-950/50 border-b border-yellow-900/50 px-4 py-1.5 text-center">
            <p className="text-yellow-400 text-xs font-bold flex items-center justify-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> Tab switch detected: {breaches} baar — strict mode me dhyan dein.
            </p>
          </div>
        )}

        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto">
            <div className="mb-6 flex items-start gap-3">
              <span className="text-slate-500 font-bold text-lg shrink-0">Q{currentQIndex + 1}.</span>
              <p className="text-base sm:text-lg text-slate-200 leading-relaxed font-medium">{getQuestionText(currentQ)}</p>
            </div>
            <div className="space-y-3">
              {getOptions(currentQ).map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => setResponses((prev) => ({ ...prev, [currentQIndex]: idx }))}
                  className={`w-full text-left p-4 rounded-xl border transition-all flex items-center gap-3 ${
                    responses[currentQIndex] === idx
                      ? 'bg-emerald-900/20 border-emerald-500 ring-1 ring-emerald-500'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${responses[currentQIndex] === idx ? 'border-emerald-500' : 'border-slate-600'}`}>
                    {responses[currentQIndex] === idx && <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />}
                  </div>
                  <span className="text-slate-300 text-sm sm:text-base">{opt}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="w-56 sm:w-64 bg-slate-900 border-l border-slate-800 p-4 hidden md:flex flex-col">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Question Palette</h3>
            <div className="grid grid-cols-4 gap-2">
              {joinedTest.questions.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentQIndex(idx)}
                  className={`h-10 rounded font-bold text-sm transition-colors ${
                    currentQIndex === idx
                      ? 'ring-2 ring-white bg-slate-800 text-white'
                      : markedForReview[idx]
                        ? 'bg-violet-600 text-white'
                        : responses[idx] !== undefined
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
            <div className="mt-auto space-y-2">
              <div className="flex items-center gap-2 text-xs text-slate-400"><div className="w-3 h-3 bg-emerald-600 rounded" /> Answered</div>
              <div className="flex items-center gap-2 text-xs text-slate-400"><div className="w-3 h-3 bg-violet-600 rounded" /> Marked for review</div>
              <div className="flex items-center gap-2 text-xs text-slate-400"><div className="w-3 h-3 bg-slate-800 rounded" /> Not Answered</div>
            </div>
          </div>
        </div>

        <div className="h-16 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-2 px-2 sm:px-6">
          <button
            onClick={() => setMarkedForReview((cur) => ({ ...cur, [currentQIndex]: !cur[currentQIndex] }))}
            className={`px-2 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-bold ${markedForReview[currentQIndex] ? 'bg-violet-700 text-white' : 'bg-slate-800 text-slate-300'}`}
          >
            {markedForReview[currentQIndex] ? 'Unmark' : 'Review'}
          </button>
          <button
            onClick={() => setCurrentQIndex(Math.max(0, currentQIndex - 1))}
            disabled={currentQIndex === 0}
            className="px-3 sm:px-4 py-2 bg-slate-800 rounded-lg text-sm text-slate-300 disabled:opacity-50"
          >
            Previous
          </button>
          <button
            onClick={() => setCurrentQIndex(Math.min(joinedTest.questions.length - 1, currentQIndex + 1))}
            disabled={currentQIndex === joinedTest.questions.length - 1}
            className="px-3 sm:px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded-lg disabled:opacity-50"
          >
            Save & Next
          </button>
        </div>
      </div>
    );
  }

  // ---------- Result screen ----------
  if (isSubmitted && result && joinedTest) {
    return (
      <div className="p-4 space-y-6 pb-24">
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl text-center">
          <CheckCircle className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Test Submitted!</h2>
          <div className="text-5xl font-black text-emerald-400 mb-2">{result.score} / {result.maxScore}</div>
          <p className="text-slate-400 text-sm">
            {result.correct} sahi | {Object.keys(result.answers).length - result.correct} galat | {result.total - Object.keys(result.answers).length} skip
          </p>
          {joinedTest.markingScheme && (
            <p className="text-slate-500 text-xs mt-1">Correct: +{joinedTest.markingScheme.correct} | Incorrect: −{joinedTest.markingScheme.incorrect}</p>
          )}
          <p className="text-slate-500 text-xs mt-1">Teacher grade karega to final score + feedback My Results me dikhega.</p>
          <button onClick={() => { setIsSubmitted(false); setJoinedTest(null); setResult(null); setSection('results'); }} className={`${primaryBtn} mt-4`}>
            My Results Dekho
          </button>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-500" /> Detailed Solutions
          </h3>
          {(joinedTest.questions || []).map((q, idx) => {
            const studentAns = result.answers[idx];
            const isCorrect = studentAns === q.correctIndex;
            const isSkipped = studentAns === undefined || studentAns === null;
            return (
              <div key={idx} className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                <p className="font-medium text-slate-200 text-sm flex items-start gap-2">
                  {isCorrect ? <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />}
                  <span><span className="text-slate-500 font-bold">Q{idx + 1}.</span> {getQuestionText(q)}</span>
                </p>
                <div className="space-y-2 mt-3">
                  {getOptions(q).map((opt, optIdx) => {
                    const isSelected = studentAns === optIdx;
                    const isAnswer = q.correctIndex === optIdx;
                    let style = 'border-slate-800 bg-slate-950 text-slate-400';
                    if (isAnswer) style = 'border-emerald-500 bg-emerald-900/20 text-emerald-400 ring-1 ring-emerald-500';
                    else if (isSelected) style = 'border-red-500 bg-red-900/20 text-red-400';
                    return (
                      <div key={optIdx} className={`p-2.5 rounded-lg border text-sm flex items-center justify-between ${style}`}>
                        <span>{opt}</span>
                        {isAnswer && <CheckCircle className="w-4 h-4 shrink-0" />}
                        {isSelected && !isAnswer && <XCircle className="w-4 h-4 shrink-0" />}
                      </div>
                    );
                  })}
                </div>
                {isSkipped && <p className="text-xs text-slate-500 mt-2">Aapne ye question skip kiya tha.</p>}
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 mt-3 relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
                  <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mb-1">Solution</p>
                  <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{getExplanation(q)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ---------- Main academy screen ----------
  return (
    <div className="p-4 space-y-5 pb-24">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-emerald-500" />
          Student Academy
        </h2>
        <span className="text-xs text-slate-500">{studentName}</span>
      </div>

      <div className="flex bg-slate-900 rounded-xl p-1 border border-slate-800">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setSection(id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold flex-1 justify-center transition-colors ${section === id ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {section === 'join' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2"><KeyRound className="w-4 h-4 text-emerald-500" /> Join Code Daalo</h3>
            <p className="text-xs text-slate-500">Teacher se 6-character code lo, ya share link kholo — test yahin khulega.</p>
            <div className="flex gap-2">
              <input
                className={`${inputCls} uppercase font-mono tracking-widest text-center`}
                placeholder="ABC123"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
              />
              <button onClick={() => handleJoin()} disabled={joinBusy} className={`${primaryBtn} shrink-0`}>
                {joinBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Join'}
              </button>
            </div>
            {joinError && <p role="alert" className="text-sm text-red-400 bg-red-950/40 border border-red-900 rounded-lg p-2.5">{joinError}</p>}
          </div>

          {joinedTest && (
            <div className="bg-slate-900 border border-emerald-900/60 rounded-xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-100">{joinedTest.title}</h3>
                  <p className="text-xs text-slate-500">{joinedTest.subject} • by {joinedTest.teacherName}</p>
                  {joinedTest.description && <p className="text-sm text-slate-400 mt-1">{joinedTest.description}</p>}
                </div>
                <button onClick={() => setJoinedTest(null)} className="text-slate-500 hover:text-white" aria-label="Close test">
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> {(joinedTest.questions || []).length} questions</span>
                <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {Math.round((joinedTest.durationSec || 0) / 60)} min</span>
                <span className="font-mono font-bold text-emerald-400">CODE: {joinedTest.joinCode}</span>
              </div>
              <button onClick={startAttempt} className={`${primaryBtn} w-full flex items-center justify-center gap-2`}>
                <Clock className="w-4 h-4" /> Test Start Karo (Strict CBT)
              </button>
              <p className="text-[11px] text-slate-600 text-center">Timer chalega, palette se question jump kar sakte ho. Tab switch strict mode me track hota hai.</p>
            </div>
          )}
        </div>
      )}

      {section === 'notes' && (
        <div className="space-y-3">
          <h3 className="font-bold text-sm text-slate-300 flex items-center gap-2"><FileText className="w-4 h-4 text-emerald-500" /> Teacher Notes ({notes.length})</h3>
          {notes.length === 0 ? (
            <EmptyState title="Abhi koi note nahi" subtitle="Teacher notes share karega to yahan dikhenge." icon={FileText} />
          ) : (
            notes.map((n) => (
              <div key={n.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                <h4 className="font-bold text-sm text-slate-100">{n.title}</h4>
                <p className="text-xs text-slate-500">{n.subject} • by {n.teacherName} • {new Date(n.createdAt).toLocaleDateString()}</p>
                <p className="text-sm text-slate-300 mt-2 whitespace-pre-wrap">{n.content}</p>
              </div>
            ))
          )}
        </div>
      )}

      {section === 'results' && (
        <div className="space-y-3">
          <h3 className="font-bold text-sm text-slate-300 flex items-center gap-2"><Trophy className="w-4 h-4 text-emerald-500" /> Mere Scores ({results.length})</h3>
          {results.length === 0 ? (
            <EmptyState title="Abhi koi result nahi" subtitle="Test attempt karne ke baad score yahan dikhega." icon={Trophy} />
          ) : (
            results.map((r) => (
              <div key={r.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-slate-100">{r.testTitle || 'Academy Test'}</p>
                    <p className="text-xs text-slate-500">{new Date(r.submittedAt).toLocaleString()} • {r.correct}/{r.total} sahi</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded text-sm font-bold ${r.graded ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800' : 'bg-slate-800 text-slate-200'}`}>
                    {r.graded && r.finalScore !== null && r.finalScore !== undefined ? r.finalScore : r.score} / {r.maxScore}
                  </span>
                </div>
                {r.graded ? (
                  <div className="bg-slate-950 border border-emerald-900/50 rounded-lg p-3">
                    <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Teacher Feedback</p>
                    <p className="text-sm text-slate-300 mt-1 whitespace-pre-wrap">{r.feedback || 'Koi feedback nahi diya.'}</p>
                  </div>
                ) : (
                  <p className="text-xs text-yellow-400/80">Teacher ka grading pending hai...</p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

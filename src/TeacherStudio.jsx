// Teacher Studio — test create (manual / AI-from-note / question bank), join codes,
// notes share, question bank, submissions review + grading.
import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList, FileText, Database, Users, Plus, Trash2, Copy, Check, Loader2,
  Sparkles, Link2, CheckCircle, XCircle, GraduationCap, BookOpen, Share2,
} from 'lucide-react';
import {
  createTest, deleteTest, subscribeTeacherTests, createNote, deleteNote,
  subscribeTeacherNotes, subscribeSharedNotes, addToQuestionBank, deleteBankQuestion,
  subscribeQuestionBank, subscribeSubmissionsForTest, gradeSubmission, joinLink,
} from './academy.js';
import { generateQuestionsFromNote } from './ai.js';
import { LoadingState, EmptyState, inputCls, labelCls, primaryBtn, ghostBtn } from './ui.jsx';

const emptyDraftQuestion = () => ({
  question_en: '',
  question_hi: '',
  options_en: ['', '', '', ''],
  options_hi: ['', '', '', ''],
  correctIndex: 0,
  explanation_en: '',
  explanation_hi: '',
});

const blankQuestionForm = () => ({
  question_en: '',
  question_hi: '',
  options_en: ['', '', '', ''],
  options_hi: ['', '', '', ''],
  correctIndex: 0,
  explanation_en: '',
  explanation_hi: '',
  subject: 'General',
  topic: '',
});

export default function TeacherStudio({ user, userData }) {
  const [tab, setTab] = useState('tests');
  const [tests, setTests] = useState([]);
  const [notes, setNotes] = useState([]);
  const [sharedNotes, setSharedNotes] = useState([]);
  const [bank, setBank] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  // create-test form
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: '', subject: 'General', description: '', durationMin: 10, correct: 1, incorrect: 0 });
  const [draftQuestions, setDraftQuestions] = useState([]);
  const [draftForm, setDraftForm] = useState(emptyDraftQuestion());
  const [aiNoteId, setAiNoteId] = useState('');
  const [aiCount, setAiCount] = useState(10);
  const [aiInstruction, setAiInstruction] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [bankPicks, setBankPicks] = useState({});
  const [saving, setSaving] = useState(false);

  // note form
  const [noteForm, setNoteForm] = useState({ title: '', subject: 'General', content: '', shared: true });
  const [noteBusy, setNoteBusy] = useState(false);

  // bank form
  const [bankForm, setBankForm] = useState(blankQuestionForm());
  const [bankBusy, setBankBusy] = useState(false);

  // submissions
  const [selectedTestId, setSelectedTestId] = useState('');
  const [submissions, setSubmissions] = useState([]);
  const [openSubmissionId, setOpenSubmissionId] = useState(null);
  const [gradeForm, setGradeForm] = useState({ finalScore: '', feedback: '' });
  const [gradeBusy, setGradeBusy] = useState(false);

  const teacherName = userData?.name || user?.displayName || user?.email || 'Teacher';

  useEffect(() => {
    const unsubs = [
      subscribeTeacherTests(user.uid, (d) => { setTests(d); setLoading(false); }, (e) => { console.error(e); setError('Tests load nahi ho rahe. Firestore rules deploy kiye?'); setLoading(false); }),
      subscribeTeacherNotes(user.uid, setNotes, (e) => console.error(e)),
      subscribeSharedNotes(setSharedNotes, (e) => console.error(e)),
      subscribeQuestionBank(user.uid, setBank, (e) => console.error(e)),
    ];
    return () => unsubs.forEach((u) => u && u());
  }, [user.uid]);

  useEffect(() => {
    if (!selectedTestId && tests.length > 0) setSelectedTestId(tests[0].id);
  }, [tests, selectedTestId]);

  useEffect(() => {
    if (!selectedTestId) { setSubmissions([]); return; }
    const unsub = subscribeSubmissionsForTest(selectedTestId, setSubmissions, (e) => console.error(e));
    return () => unsub && unsub();
  }, [selectedTestId]);

  const selectedTest = useMemo(() => tests.find((t) => t.id === selectedTestId) || null, [tests, selectedTestId]);
  const openSubmission = useMemo(() => submissions.find((s) => s.id === openSubmissionId) || null, [submissions, openSubmissionId]);

  useEffect(() => {
    if (openSubmission) setGradeForm({ finalScore: openSubmission.finalScore ?? openSubmission.score ?? '', feedback: openSubmission.feedback || '' });
  }, [openSubmissionId]);

  const copyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(''), 1500);
    } catch {
      window.prompt('Copy this:', text);
    }
  };

  const addDraftFromForm = () => {
    if (!draftForm.question_en.trim() || draftForm.options_en.some((o) => !o.trim())) {
      alert('Question (EN) aur 4 options (EN) bharna zaroori hai.');
      return;
    }
    setDraftQuestions((prev) => [...prev, { ...draftForm }]);
    setDraftForm(emptyDraftQuestion());
  };

  const handleAiGenerate = async () => {
    const allNotes = [...notes, ...sharedNotes];
    const note = allNotes.find((n) => n.id === aiNoteId);
    if (!note) { alert('Pehle ek note select karo (apna ya shared).'); return; }
    setAiBusy(true);
    try {
      const questions = await generateQuestionsFromNote({ noteTitle: note.title, noteContent: note.content, instruction: aiInstruction, count: aiCount });
      setDraftQuestions((prev) => [...prev, ...questions]);
    } catch (e) {
      alert(`AI questions nahi ban paye: ${e.message}`);
    } finally {
      setAiBusy(false);
    }
  };

  const addBankPicks = () => {
    const picked = bank.filter((b) => bankPicks[b.id]).map((b) => ({
      question_en: b.question_en, question_hi: b.question_hi, options_en: b.options_en, options_hi: b.options_hi,
      correctIndex: b.correctIndex, explanation_en: b.explanation_en, explanation_hi: b.explanation_hi,
    }));
    if (picked.length === 0) { alert('Bank se kam se kam 1 question select karo.'); return; }
    setDraftQuestions((prev) => [...prev, ...picked]);
    setBankPicks({});
  };

  const handleSaveTest = async () => {
    if (!form.title.trim()) { alert('Test ka title do.'); return; }
    if (draftQuestions.length === 0) { alert('Kam se kam 1 question add karo.'); return; }
    setSaving(true);
    try {
      const { joinCode } = await createTest({
        teacherId: user.uid,
        teacherName,
        title: form.title,
        subject: form.subject,
        description: form.description,
        questions: draftQuestions.map((q, i) => ({ ...q, id: i + 1 })),
        durationSec: Math.max(1, Number(form.durationMin) || 10) * 60,
        markingScheme: { correct: Number(form.correct) || 0, incorrect: Number(form.incorrect) || 0 },
        isPublished: true,
      });
      alert(`Test ban gaya! Join Code: ${joinCode}\nShare link: ${joinLink(joinCode)}`);
      setShowCreate(false);
      setForm({ title: '', subject: 'General', description: '', durationMin: 10, correct: 1, incorrect: 0 });
      setDraftQuestions([]);
      setDraftForm(emptyDraftQuestion());
    } catch (e) {
      console.error(e);
      alert(`Test save nahi hua: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTest = async (id) => {
    if (!window.confirm('Ye test delete kar dein? Submissions bhi nahi dikhengi.')) return;
    try { await deleteTest(id); } catch (e) { alert(`Delete nahi hua: ${e.message}`); }
  };

  const handleCreateNote = async () => {
    if (!noteForm.title.trim() || !noteForm.content.trim()) { alert('Note ka title aur content do.'); return; }
    setNoteBusy(true);
    try {
      await createNote({ teacherId: user.uid, teacherName, title: noteForm.title, subject: noteForm.subject, content: noteForm.content, shared: noteForm.shared });
      setNoteForm({ title: '', subject: 'General', content: '', shared: true });
    } catch (e) {
      alert(`Note save nahi hua: ${e.message}`);
    } finally {
      setNoteBusy(false);
    }
  };

  const handleAddBank = async () => {
    if (!bankForm.question_en.trim() || bankForm.options_en.some((o) => !o.trim())) {
      alert('Question (EN) aur 4 options (EN) bharna zaroori hai.');
      return;
    }
    setBankBusy(true);
    try {
      await addToQuestionBank({ teacherId: user.uid, ...bankForm });
      setBankForm(blankQuestionForm());
    } catch (e) {
      alert(`Bank me add nahi hua: ${e.message}`);
    } finally {
      setBankBusy(false);
    }
  };

  const handleGrade = async () => {
    if (!openSubmission) return;
    setGradeBusy(true);
    try {
      await gradeSubmission(openSubmission.id, { finalScore: gradeForm.finalScore, feedback: gradeForm.feedback, gradedBy: user.uid });
      alert('Graded! Student ko score + feedback dikhega.');
    } catch (e) {
      alert(`Grade save nahi hua: ${e.message}`);
    } finally {
      setGradeBusy(false);
    }
  };

  const allNotesForAi = [...notes, ...sharedNotes];
  const tabs = [
    { id: 'tests', label: 'Tests', icon: ClipboardList },
    { id: 'notes', label: 'Notes', icon: FileText },
    { id: 'bank', label: 'Bank', icon: Database },
    { id: 'submissions', label: 'Submissions', icon: Users },
  ];

  if (loading) return <LoadingState message="Teacher Studio load ho raha hai..." />;

  return (
    <div className="p-4 space-y-5 pb-24">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-violet-400" />
          Teacher Studio
        </h2>
        <span className="text-xs text-slate-500">{teacherName}</span>
      </div>

      {error && <div role="alert" className="rounded-lg border border-red-900 bg-red-950/50 p-3 text-sm text-red-300">{error}</div>}

      <div className="flex bg-slate-900 rounded-xl p-1 border border-slate-800 overflow-x-auto">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap flex-1 justify-center transition-colors ${tab === id ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'tests' && (
        <div className="space-y-4">
          <button onClick={() => setShowCreate(!showCreate)} className={`${primaryBtn} w-full flex items-center justify-center gap-2`}>
            <Plus className="w-4 h-4" /> {showCreate ? 'Band karo' : 'Naya Test Banao'}
          </button>

          {showCreate && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
              <h3 className="font-bold text-sm text-slate-200">Test Details</h3>
              <div>
                <label className={labelCls}>Title</label>
                <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. SSC CGL Maths Mock 1" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Subject</label>
                  <input className={inputCls} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                </div>
                <div>
                  <label className={labelCls}>Duration (min)</label>
                  <input type="number" min="1" className={inputCls} value={form.durationMin} onChange={(e) => setForm({ ...form, durationMin: e.target.value })} />
                </div>
                <div>
                  <label className={labelCls}>Correct (+)</label>
                  <input type="number" step="0.5" className={inputCls} value={form.correct} onChange={(e) => setForm({ ...form, correct: e.target.value })} />
                </div>
                <div>
                  <label className={labelCls}>Incorrect (−)</label>
                  <input type="number" step="0.5" className={inputCls} value={form.incorrect} onChange={(e) => setForm({ ...form, incorrect: e.target.value })} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Description (optional)</label>
                <textarea className={`${inputCls} h-16`} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>

              <div className="border-t border-slate-800 pt-4 space-y-4">
                <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-emerald-500" /> Questions ({draftQuestions.length})
                </h3>

                {draftQuestions.map((q, idx) => (
                  <div key={idx} className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm text-slate-200"><span className="text-slate-500 font-bold">Q{idx + 1}.</span> {q.question_en}</p>
                      <button onClick={() => setDraftQuestions(draftQuestions.filter((_, i) => i !== idx))} className="text-slate-600 hover:text-red-400 shrink-0" aria-label={`Remove question ${idx + 1}`}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Sahi jawab: {q.options_en?.[q.correctIndex]}</p>
                  </div>
                ))}

                {/* Manual add */}
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-2">
                  <p className="text-xs font-bold text-slate-300">Manual question add karo</p>
                  <input className={inputCls} placeholder="Question (EN)" value={draftForm.question_en} onChange={(e) => setDraftForm({ ...draftForm, question_en: e.target.value })} />
                  <input className={inputCls} placeholder="Question (HI, optional)" value={draftForm.question_hi} onChange={(e) => setDraftForm({ ...draftForm, question_hi: e.target.value })} />
                  {draftForm.options_en.map((opt, i) => (
                    <div key={i} className="flex gap-2">
                      <input className={inputCls} placeholder={`Option ${i + 1} (EN)`} value={opt} onChange={(e) => {
                        const next = [...draftForm.options_en]; next[i] = e.target.value; setDraftForm({ ...draftForm, options_en: next });
                      }} />
                      <input className={inputCls} placeholder={`Option ${i + 1} (HI)`} value={draftForm.options_hi[i]} onChange={(e) => {
                        const next = [...draftForm.options_hi]; next[i] = e.target.value; setDraftForm({ ...draftForm, options_hi: next });
                      }} />
                    </div>
                  ))}
                  <select className={inputCls} value={draftForm.correctIndex} onChange={(e) => setDraftForm({ ...draftForm, correctIndex: Number(e.target.value) })}>
                    {[0, 1, 2, 3].map((i) => <option key={i} value={i}>Sahi jawab: Option {i + 1}</option>)}
                  </select>
                  <input className={inputCls} placeholder="Explanation (EN, optional)" value={draftForm.explanation_en} onChange={(e) => setDraftForm({ ...draftForm, explanation_en: e.target.value })} />
                  <input className={inputCls} placeholder="Explanation (HI, optional)" value={draftForm.explanation_hi} onChange={(e) => setDraftForm({ ...draftForm, explanation_hi: e.target.value })} />
                  <button onClick={addDraftFromForm} className={`${ghostBtn} w-full`}>+ Draft me add karo</button>
                </div>

                {/* AI from note */}
                <div className="bg-slate-950 border border-violet-900/50 rounded-lg p-3 space-y-2">
                  <p className="text-xs font-bold text-violet-300 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> Kisi note se AI questions banao</p>
                  <select className={inputCls} value={aiNoteId} onChange={(e) => setAiNoteId(e.target.value)}>
                    <option value="">Note select karo...</option>
                    {allNotesForAi.map((n) => <option key={n.id} value={n.id}>{n.title} ({n.shared ? 'shared' : 'mera'})</option>)}
                  </select>
                  <div className="flex gap-2">
                    <select className={inputCls} value={aiCount} onChange={(e) => setAiCount(Number(e.target.value))}>
                      {[5, 10, 15, 20].map((c) => <option key={c} value={c}>{c} questions</option>)}
                    </select>
                    <input className={inputCls} placeholder="Instruction (optional)" value={aiInstruction} onChange={(e) => setAiInstruction(e.target.value)} />
                  </div>
                  <button onClick={handleAiGenerate} disabled={aiBusy} className={`${primaryBtn} w-full flex items-center justify-center gap-2`}>
                    {aiBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    {aiBusy ? 'AI bana raha hai...' : 'AI se questions generate karo'}
                  </button>
                </div>

                {/* From bank */}
                {bank.length > 0 && (
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-2">
                    <p className="text-xs font-bold text-slate-300">Question Bank se add karo</p>
                    <div className="max-h-40 overflow-y-auto space-y-1">
                      {bank.map((b) => (
                        <label key={b.id} className="flex items-start gap-2 text-sm text-slate-300 py-1 cursor-pointer">
                          <input type="checkbox" checked={!!bankPicks[b.id]} onChange={(e) => setBankPicks({ ...bankPicks, [b.id]: e.target.checked })} className="mt-1" />
                          <span className="flex-1">{b.question_en}</span>
                        </label>
                      ))}
                    </div>
                    <button onClick={addBankPicks} className={`${ghostBtn} w-full`}>Selected bank questions add karo</button>
                  </div>
                )}

                <button onClick={handleSaveTest} disabled={saving} className={`${primaryBtn} w-full flex items-center justify-center gap-2`}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  {saving ? 'Saving...' : `Test Save Karo (${draftQuestions.length} questions)`}
                </button>
              </div>
            </div>
          )}

          {tests.length === 0 ? (
            <EmptyState title="Abhi koi test nahi hai" subtitle="Upar se naya test banao, join code milega." icon={ClipboardList} />
          ) : (
            tests.map((t) => (
              <div key={t.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-slate-100">{t.title}</h3>
                    <p className="text-xs text-slate-500">{t.subject} • {(t.questions || []).length} questions • {Math.round((t.durationSec || 0) / 60)} min</p>
                  </div>
                  <button onClick={() => handleDeleteTest(t.id)} className="text-slate-600 hover:text-red-400" aria-label={`Delete ${t.title}`}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-1 bg-violet-950/60 border border-violet-800 rounded text-xs font-mono font-bold text-violet-300">CODE: {t.joinCode}</span>
                  <button onClick={() => copyText(t.joinCode, `code-${t.id}`)} className="flex items-center gap-1 text-xs text-slate-400 hover:text-white bg-slate-800 px-2 py-1 rounded">
                    {copied === `code-${t.id}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />} Code copy
                  </button>
                  <button onClick={() => copyText(joinLink(t.joinCode), `link-${t.id}`)} className="flex items-center gap-1 text-xs text-slate-400 hover:text-white bg-slate-800 px-2 py-1 rounded">
                    <Link2 className="w-3 h-3" /> {copied === `link-${t.id}` ? 'Copied!' : 'Share link'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'notes' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2"><Share2 className="w-4 h-4 text-emerald-500" /> Naya Note Share Karo</h3>
            <input className={inputCls} placeholder="Note title" value={noteForm.title} onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })} />
            <input className={inputCls} placeholder="Subject" value={noteForm.subject} onChange={(e) => setNoteForm({ ...noteForm, subject: e.target.value })} />
            <textarea className={`${inputCls} h-32`} placeholder="Note content likho... (AI test banane ke liye bhi use hoga)" value={noteForm.content} onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })} />
            <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input type="checkbox" checked={noteForm.shared} onChange={(e) => setNoteForm({ ...noteForm, shared: e.target.checked })} />
              Sab students ke liye shared karo
            </label>
            <button onClick={handleCreateNote} disabled={noteBusy} className={`${primaryBtn} w-full`}>{noteBusy ? 'Saving...' : 'Note Save Karo'}</button>
          </div>

          <h3 className="font-bold text-sm text-slate-300">Mere Notes ({notes.length})</h3>
          {notes.length === 0 ? (
            <EmptyState title="Koi note nahi hai" subtitle="Upar se pehla note banao." icon={FileText} />
          ) : (
            notes.map((n) => (
              <div key={n.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-slate-100">{n.title}</h4>
                    <p className="text-xs text-slate-500">{n.subject} • {n.shared ? 'Shared' : 'Private'} • {new Date(n.createdAt).toLocaleDateString()}</p>
                  </div>
                  <button onClick={async () => { if (window.confirm('Note delete kar dein?')) { try { await deleteNote(n.id); } catch (e) { alert(e.message); } } }} className="text-slate-600 hover:text-red-400" aria-label={`Delete note ${n.title}`}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-slate-400 mt-2 whitespace-pre-wrap line-clamp-4">{n.content}</p>
              </div>
            ))
          )}

          <h3 className="font-bold text-sm text-slate-300">Shared Notes ({sharedNotes.length})</h3>
          {sharedNotes.length === 0 ? (
            <EmptyState title="Koi shared note nahi" subtitle="Jab koi teacher note share karega to yahan dikhega." icon={FileText} />
          ) : (
            sharedNotes.map((n) => (
              <div key={n.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                <h4 className="font-bold text-sm text-slate-100">{n.title}</h4>
                <p className="text-xs text-slate-500">{n.subject} • by {n.teacherName}</p>
                <p className="text-sm text-slate-400 mt-2 whitespace-pre-wrap line-clamp-4">{n.content}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'bank' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
            <h3 className="font-bold text-sm text-slate-200">Bank me Question Add Karo</h3>
            <input className={inputCls} placeholder="Question (EN)" value={bankForm.question_en} onChange={(e) => setBankForm({ ...bankForm, question_en: e.target.value })} />
            <input className={inputCls} placeholder="Question (HI, optional)" value={bankForm.question_hi} onChange={(e) => setBankForm({ ...bankForm, question_hi: e.target.value })} />
            {bankForm.options_en.map((opt, i) => (
              <div key={i} className="flex gap-2">
                <input className={inputCls} placeholder={`Option ${i + 1} (EN)`} value={opt} onChange={(e) => {
                  const next = [...bankForm.options_en]; next[i] = e.target.value; setBankForm({ ...bankForm, options_en: next });
                }} />
                <input className={inputCls} placeholder={`Option ${i + 1} (HI)`} value={bankForm.options_hi[i]} onChange={(e) => {
                  const next = [...bankForm.options_hi]; next[i] = e.target.value; setBankForm({ ...bankForm, options_hi: next });
                }} />
              </div>
            ))}
            <select className={inputCls} value={bankForm.correctIndex} onChange={(e) => setBankForm({ ...bankForm, correctIndex: Number(e.target.value) })}>
              {[0, 1, 2, 3].map((i) => <option key={i} value={i}>Sahi jawab: Option {i + 1}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input className={inputCls} placeholder="Subject" value={bankForm.subject} onChange={(e) => setBankForm({ ...bankForm, subject: e.target.value })} />
              <input className={inputCls} placeholder="Topic (optional)" value={bankForm.topic} onChange={(e) => setBankForm({ ...bankForm, topic: e.target.value })} />
            </div>
            <input className={inputCls} placeholder="Explanation (EN, optional)" value={bankForm.explanation_en} onChange={(e) => setBankForm({ ...bankForm, explanation_en: e.target.value })} />
            <input className={inputCls} placeholder="Explanation (HI, optional)" value={bankForm.explanation_hi} onChange={(e) => setBankForm({ ...bankForm, explanation_hi: e.target.value })} />
            <button onClick={handleAddBank} disabled={bankBusy} className={`${primaryBtn} w-full`}>{bankBusy ? 'Saving...' : 'Bank me Add Karo'}</button>
          </div>

          <h3 className="font-bold text-sm text-slate-300">Mera Bank ({bank.length})</h3>
          {bank.length === 0 ? (
            <EmptyState title="Bank khali hai" subtitle="Questions add karke tests me reuse karo." icon={Database} />
          ) : (
            bank.map((b) => (
              <div key={b.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm text-slate-200">{b.question_en}</p>
                  <button onClick={async () => { if (window.confirm('Bank question delete kar dein?')) { try { await deleteBankQuestion(b.id); } catch (e) { alert(e.message); } } }} className="text-slate-600 hover:text-red-400 shrink-0" aria-label="Delete bank question">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-500 mt-1">{b.subject}{b.topic ? ` • ${b.topic}` : ''} • Sahi: {b.options_en?.[b.correctIndex]}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'submissions' && (
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Test select karo</label>
            <select className={inputCls} value={selectedTestId} onChange={(e) => { setSelectedTestId(e.target.value); setOpenSubmissionId(null); }}>
              {tests.map((t) => <option key={t.id} value={t.id}>{t.title} ({t.joinCode})</option>)}
            </select>
          </div>

          {tests.length === 0 ? (
            <EmptyState title="Pehle test banao" subtitle="Submissions tab me tests ke submissions dikhenge." icon={Users} />
          ) : submissions.length === 0 ? (
            <EmptyState title="Abhi koi submission nahi" subtitle="Jab student test attempt karega to yahan dikhega." icon={Users} />
          ) : (
            submissions.map((s) => {
              const isOpen = openSubmissionId === s.id;
              return (
                <div key={s.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                  <button onClick={() => setOpenSubmissionId(isOpen ? null : s.id)} className="w-full flex items-center justify-between text-left">
                    <div>
                      <p className="font-bold text-sm text-slate-100">{s.studentName}</p>
                      <p className="text-xs text-slate-500">{new Date(s.submittedAt).toLocaleString()} • {s.correct}/{s.total} sahi</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${s.graded ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800' : 'bg-slate-800 text-slate-300'}`}>
                        {s.score} / {s.maxScore}
                      </span>
                      <span className={`px-2 py-1 rounded text-xs font-bold ${s.graded ? 'bg-emerald-600 text-white' : 'bg-yellow-900/50 text-yellow-300 border border-yellow-800'}`}>
                        {s.graded ? 'Graded' : 'Pending'}
                      </span>
                    </div>
                  </button>

                  {isOpen && selectedTest && (
                    <div className="space-y-3 pt-2 border-t border-slate-800">
                      {(selectedTest.questions || []).map((q, idx) => {
                        const studentAns = s.answers?.[idx] ?? s.answers?.[String(idx)];
                        const isCorrect = studentAns === q.correctIndex;
                        const isSkipped = studentAns === undefined || studentAns === null;
                        return (
                          <div key={idx} className={`rounded-lg border p-3 ${isCorrect ? 'border-emerald-900/60 bg-emerald-950/20' : 'border-red-900/60 bg-red-950/20'}`}>
                            <p className="text-sm text-slate-200 flex items-start gap-2">
                              {isCorrect ? <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />}
                              <span><span className="text-slate-500 font-bold">Q{idx + 1}.</span> {q.question_en}</span>
                            </p>
                            <p className="text-xs mt-1 ml-6">
                              {isSkipped ? <span className="text-slate-500">Student ne skip kiya</span> : (
                                <span className={isCorrect ? 'text-emerald-300' : 'text-red-300'}>
                                  Student: {q.options_en?.[studentAns]}
                                </span>
                              )}
                            </p>
                            {!isCorrect && <p className="text-xs text-emerald-300 ml-6">Sahi jawab: {q.options_en?.[q.correctIndex]}</p>}
                          </div>
                        );
                      })}

                      <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-2">
                        <p className="text-xs font-bold text-slate-300">Grade karo (final score + feedback)</p>
                        <input type="number" step="0.5" className={inputCls} placeholder={`Final score (auto: ${s.score})`} value={gradeForm.finalScore} onChange={(e) => setGradeForm({ ...gradeForm, finalScore: e.target.value })} />
                        <textarea className={`${inputCls} h-20`} placeholder="Feedback likho..." value={gradeForm.feedback} onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })} />
                        <button onClick={handleGrade} disabled={gradeBusy} className={`${primaryBtn} w-full`}>{gradeBusy ? 'Saving...' : s.graded ? 'Grade Update Karo' : 'Graded Mark Karo'}</button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

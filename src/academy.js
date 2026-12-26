// Firestore data layer for ShikshaSaathi Academy (Teacher / Student).
// Collections (top-level):
//   academy_tests      { teacherId, teacherName, title, subject, description, joinCode, questions[], durationSec, markingScheme, isPublished, createdAt, updatedAt }
//   academy_notes      { teacherId, teacherName, title, subject, content, shared, createdAt }
//   question_bank      { teacherId, subject, topic, question_en, question_hi, options_en, options_hi, correctIndex, explanation_en, explanation_hi, createdAt }
//   academy_submissions{ testId, studentId, studentName, answers{}, score, total, correct, maxScore, submittedAt, graded, finalScore, feedback, gradedAt, gradedBy }
import {
  collection,
  doc,
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
} from 'firebase/firestore';
import { db } from './firebase.js';

const JOIN_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I confusion

export const generateJoinCode = () => {
  let code = '';
  const arr = new Uint32Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
    for (let i = 0; i < 6; i += 1) code += JOIN_CODE_CHARS[arr[i] % JOIN_CODE_CHARS.length];
  } else {
    for (let i = 0; i < 6; i += 1) code += JOIN_CODE_CHARS[Math.floor(Math.random() * JOIN_CODE_CHARS.length)];
  }
  return code;
};

export const joinLink = (code) => `${window.location.origin}/?join=${encodeURIComponent(code)}`;

const requireDb = () => {
  if (!db) throw new Error('Firebase is not configured. Set VITE_FIREBASE_* env vars and rebuild.');
  return db;
};

export const testsCol = () => collection(requireDb(), 'academy_tests');
export const notesCol = () => collection(requireDb(), 'academy_notes');
export const bankCol = () => collection(requireDb(), 'question_bank');
export const submissionsCol = () => collection(requireDb(), 'academy_submissions');

// ---------- Roles (stored on the existing user profile doc) ----------
export const getUserRole = async (uid) => {
  const ref = doc(requireDb(), 'artifacts', 'ssc-cgl-v1', 'users', uid, 'profile', 'main');
  const snap = await getDoc(ref);
  const role = snap.exists() ? snap.data()?.role : null;
  return role === 'teacher' ? 'teacher' : 'student';
};

export const setUserRole = async (uid, role) => {
  const normalized = role === 'teacher' ? 'teacher' : 'student';
  const ref = doc(requireDb(), 'artifacts', 'ssc-cgl-v1', 'users', uid, 'profile', 'main');
  await setDoc(ref, { role: normalized }, { merge: true });
  return normalized;
};

// ---------- Tests ----------
export const createTest = async ({
  teacherId,
  teacherName,
  title,
  subject,
  description,
  questions,
  durationSec,
  markingScheme,
  isPublished = true,
  status,
  passingMarks,
  totalMarks,
}) => {
  const joinCode = generateJoinCode();
  const now = new Date().toISOString();
  const qs = Array.isArray(questions) ? questions : [];
  const normalizedStatus = ['draft', 'published', 'completed'].includes(status)
    ? status
    : isPublished !== false
      ? 'published'
      : 'draft';
  const correctMark = markingScheme?.correct ?? 1;
  const computedTotalMarks =
    Number(totalMarks) > 0
      ? Number(totalMarks)
      : qs.reduce((sum, q) => sum + (Number(q?.maxMarks) > 0 ? Number(q.maxMarks) : correctMark), 0);

  const ref = await addDoc(testsCol(), {
    teacherId,
    teacherName: teacherName || 'Teacher',
    title: (title || 'Untitled Test').trim(),
    subject: subject || 'General',
    description: description || '',
    joinCode,
    questions: qs,
    durationSec: Number(durationSec) > 0 ? Number(durationSec) : 600,
    markingScheme: markingScheme || { correct: 1, incorrect: 0 },
    isPublished: normalizedStatus === 'published',
    status: normalizedStatus,
    totalMarks: computedTotalMarks,
    passingMarks: Number(passingMarks) >= 0 ? Number(passingMarks) : 0,
    createdAt: now,
    updatedAt: now,
  });
  return { id: ref.id, joinCode };
};

export const updateTest = async (id, data) => {
  await updateDoc(doc(testsCol(), id), { ...data, updatedAt: new Date().toISOString() });
};

export const deleteTest = async (id) => {
  await deleteDoc(doc(testsCol(), id));
};

export const getTestById = async (id) => {
  const snap = await getDoc(doc(testsCol(), id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const getTestByCode = async (code) => {
  const normalized = (code || '').trim().toUpperCase();
  if (!normalized) return null;
  const q = query(testsCol(), where('joinCode', '==', normalized), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() };
};

export const listTeacherTests = async (teacherId) => {
  const q = query(testsCol(), where('teacherId', '==', teacherId), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const subscribeTeacherTests = (teacherId, onData, onError) => {
  const q = query(testsCol(), where('teacherId', '==', teacherId), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), onError);
};

// ---------- Notes ----------
export const createNote = async ({ teacherId, teacherName, title, subject, content, shared }) => {
  const ref = await addDoc(notesCol(), {
    teacherId,
    teacherName: teacherName || 'Teacher',
    title: (title || 'Untitled Note').trim(),
    subject: subject || 'General',
    content: content || '',
    shared: shared === true,
    createdAt: new Date().toISOString(),
  });
  return ref.id;
};

export const deleteNote = async (id) => {
  await deleteDoc(doc(notesCol(), id));
};

export const listTeacherNotes = async (teacherId) => {
  const q = query(notesCol(), where('teacherId', '==', teacherId), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const listSharedNotes = async () => {
  const q = query(notesCol(), where('shared', '==', true), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const subscribeTeacherNotes = (teacherId, onData, onError) => {
  const q = query(notesCol(), where('teacherId', '==', teacherId), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), onError);
};

export const subscribeSharedNotes = (onData, onError) => {
  const q = query(notesCol(), where('shared', '==', true), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), onError);
};

// ---------- Question bank ----------
export const addToQuestionBank = async ({ teacherId, subject, topic, question_en, question_hi, options_en, options_hi, correctIndex, explanation_en, explanation_hi }) => {
  const ref = await addDoc(bankCol(), {
    teacherId,
    subject: subject || 'General',
    topic: topic || '',
    question_en: question_en || '',
    question_hi: question_hi || '',
    options_en: options_en || [],
    options_hi: options_hi || [],
    correctIndex: Number(correctIndex) || 0,
    explanation_en: explanation_en || '',
    explanation_hi: explanation_hi || '',
    createdAt: new Date().toISOString(),
  });
  return ref.id;
};

export const deleteBankQuestion = async (id) => {
  await deleteDoc(doc(bankCol(), id));
};

export const listQuestionBank = async (teacherId) => {
  const q = query(bankCol(), where('teacherId', '==', teacherId), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const subscribeQuestionBank = (teacherId, onData, onError) => {
  const q = query(bankCol(), where('teacherId', '==', teacherId), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), onError);
};

// ---------- Submissions ----------
export const submitAcademyTest = async ({ testId, studentId, studentName, answers, score, total, correct, maxScore }) => {
  const ref = await addDoc(submissionsCol(), {
    testId,
    studentId,
    studentName: studentName || 'Student',
    answers: answers || {},
    score: Number(score) || 0,
    total: Number(total) || 0,
    correct: Number(correct) || 0,
    maxScore: Number(maxScore) || 0,
    submittedAt: new Date().toISOString(),
    graded: false,
    finalScore: null,
    feedback: '',
    gradedAt: null,
    gradedBy: null,
  });
  return ref.id;
};

export const gradeSubmission = async (id, { finalScore, feedback, gradedBy }) => {
  await updateDoc(doc(submissionsCol(), id), {
    graded: true,
    finalScore: finalScore === '' || finalScore === null ? null : Number(finalScore),
    feedback: feedback || '',
    gradedAt: new Date().toISOString(),
    gradedBy: gradedBy || null,
  });
};

export const listSubmissionsForTest = async (testId) => {
  const q = query(submissionsCol(), where('testId', '==', testId), orderBy('submittedAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const listMySubmissions = async (studentId) => {
  const q = query(submissionsCol(), where('studentId', '==', studentId), orderBy('submittedAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const subscribeSubmissionsForTest = (testId, onData, onError) => {
  const q = query(submissionsCol(), where('testId', '==', testId), orderBy('submittedAt', 'desc'));
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), onError);
};

export const subscribeMySubmissions = (studentId, onData, onError) => {
  const q = query(submissionsCol(), where('studentId', '==', studentId), orderBy('submittedAt', 'desc'));
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), onError);
};

// ---------- Scoring helper (shared by student submit + teacher review) ----------
export const scoreAnswers = (questions, answers, markingScheme) => {
  const correctMark = markingScheme?.correct ?? 1;
  const incorrectMark = markingScheme?.incorrect ?? 0;
  let score = 0;
  let correct = 0;
  let mcqTotal = 0;
  let descriptiveCount = 0;
  let maxScore = 0;
  (questions || []).forEach((q, idx) => {
    const qMax = Number(q?.maxMarks) > 0 ? Number(q.maxMarks) : correctMark;
    maxScore += qMax;
    if (q?.type === 'descriptive') {
      descriptiveCount += 1;
      return;
    }
    mcqTotal += 1;
    const selected = answers?.[idx] ?? answers?.[String(idx)];
    if (selected === q.correctIndex) {
      score += qMax;
      correct += 1;
    } else if (selected !== undefined && selected !== null) {
      score -= incorrectMark;
    }
  });
  return {
    score: Number(score.toFixed(2)),
    mcqScore: Number(score.toFixed(2)),
    correct,
    mcqTotal,
    descriptiveCount,
    hasDescriptive: descriptiveCount > 0,
    total: (questions || []).length,
    maxScore: Number(maxScore.toFixed(2)),
  };
};

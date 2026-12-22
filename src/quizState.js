// Viktorina runtime holati (in-memory)
const activeQuizzes = new Map();

// quizId -> {
//   quizId, groupId, subject,
//   status: 'waiting' | 'countdown' | 'active' | 'finished',
//   participants: Map<telegramId, {username, firstName}>,
//   questions: [{q, options, answer}],
//   currentIndex: 0,
//   currentQuestionLocked: false,
//   countdownMessageId: null,
//   currentMessageId: null
// }

function createQuiz(quizId, groupId, subject, questions) {
  activeQuizzes.set(quizId, {
    quizId,
    groupId,
    subject,
    status: 'waiting',
    participants: new Map(),
    questions,
    currentIndex: 0,
    currentQuestionLocked: false,
    currentMessageId: null,
    countdownTimer: null,
    questionTimer: null
  });
}

function getQuiz(quizId) {
  return activeQuizzes.get(quizId);
}

function deleteQuiz(quizId) {
  const qz = activeQuizzes.get(quizId);
  if (qz) {
    if (qz.countdownTimer) clearInterval(qz.countdownTimer);
    if (qz.questionTimer) clearTimeout(qz.questionTimer);
  }
  activeQuizzes.delete(quizId);
}

module.exports = { createQuiz, getQuiz, deleteQuiz, activeQuizzes };
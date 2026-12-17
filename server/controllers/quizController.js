import Quiz from "../models/Quiz.js";
import {
  findCorrectOptionIndex,
  InvalidQuizAnswersError,
  scoreQuizAnswers,
} from "../utils/quizScoring.js";

//get all quizzes for a document
//get
//api/quizzes/:documnetId

export const getQuizzes = async (req, res, next) => {
  try {
    const quizzes = await Quiz.find({
      userId: req.user._id,
      documentId: req.params.documentId,
    })
      .populate("documentId", "tittle fileName")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: quizzes.length,
      data: quizzes.map((quiz) => ({
        _id: quiz._id,
        documentId: quiz.documentId,
        title: quiz.title,
        totalQuestions: quiz.totalQuestions,
        score: quiz.score,
        completedAt: quiz.completedAt,
        createdAt: quiz.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

// api/quizzes/quiz
//get quiz by its id
//get
export const getQuizById = async (req, res, next) => {
  try {
    const quiz = await Quiz.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).populate("documentId", "title");

    if (!quiz) {
      return res.status(404).json({
        success: false,
        error: "Quiz not found",
        statusCode: 404,
      });
    }

    const quizData = quiz.toObject();
    quizData.questions = quizData.questions.map(
      ({ question, options, difficulty, _id }) => ({
        _id,
        question,
        options,
        difficulty,
      }),
    );
    delete quizData.userAnswers;

    res.status(200).json({
      success: true,
      data: quizData,
    });
  } catch (error) {
    next(error);
  }
};

export const submitQuiz = async (req, res, next) => {
  try {
    const { answers } = req.body;

    if (!Array.isArray(answers)) {
      return res.status(400).json({
        sucess: false,
        error: "please provide answers array",
        statusCode: 400,
      });
    }

    const quiz = await Quiz.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!quiz) {
      return res.status(404).json({
        success: false,
        error: "Quiz not found",
        statusCode: 404,
      });
    }

    if (quiz.completedAt) {
      return res.status(400).json({
        success: false,
        error: "Quiz already completed",
        statusCode: 400,
      });
    }

    let gradedAnswers;
    try {
      gradedAnswers = scoreQuizAnswers(quiz.questions, answers);
    } catch (error) {
      if (error instanceof InvalidQuizAnswersError) {
        return res.status(400).json({
          success: false,
          error: error.message,
          statusCode: 400,
        });
      }
      throw error;
    }

    quiz.userAnswers = gradedAnswers.userAnswers;
    quiz.score = gradedAnswers.score;
    quiz.completedAt = new Date();

    await quiz.save();

    res.status(200).json({
      sucess: true,
      data: {
        quizId: quiz._id,
        score: gradedAnswers.score,
        correctCount: gradedAnswers.correctCount,
        totalQuestions: quiz.questions.length,
        percentage: gradedAnswers.score,
        userAnswers: gradedAnswers.userAnswers,
      },
      message: "quiz submitted sucessfully",
    });
  } catch (error) {
    next(error);
  }
};

export const getQuizResults = async (req, res, next) => {
  try {
    const quiz = await Quiz.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).populate("documentId", "title");

    if (!quiz) {
      return res.status(404).json({
        sucess: false,
        error: "quiz not found",
        statucCode: 404,
      });
    }

    if (!quiz.completedAt) {
      return res.status(400).json({
        sucess: false,
        error: "quiz not completed yet",
        statucCode: 400,
      });
    }

    //build detailed results
    const detailedResults = quiz.questions.map((question, index) => {
      const userAnswer = quiz.userAnswers.find(
        (a) => a.questionIndex === index,
      );
      const correctOptionIndex = findCorrectOptionIndex(
        question.options,
        question.correctAnswer,
      );
      const selectedOptionIndex = question.options.findIndex(
        (option) => option === userAnswer?.selectedAnswer,
      );

      return {
        questionIndex: index,
        question: question.question,
        options: question.options,
        correctedAnswer:
          question.options[correctOptionIndex] ?? question.correctAnswer,
        selectedAnswer: userAnswer?.selectedAnswer ?? null,
        isCorrect:
          correctOptionIndex !== -1 &&
          selectedOptionIndex === correctOptionIndex,
        explanation: question.explanation,
      };
    });
    const correctCount = detailedResults.filter(
      (result) => result.isCorrect,
    ).length;
    const score =
      quiz.questions.length > 0
        ? Math.round((correctCount / quiz.questions.length) * 100)
        : 0;

    res.status(200).json({
      sucess: true,
      data: {
        quiz: {
          id: quiz._id,
          title: quiz.title,
          document: quiz.documentId,
          score,
          totalQuestions: quiz.totalQuestions,
          completedAt: quiz.completedAt,
        },
        results: detailedResults,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!quiz) {
      return res.status(404).json({
        sucess: false,
        error: "Quiz not found",
        statusCode: 404,
      });
    }

    await quiz.deleteOne();

    res.status(200).json({
      sucess: true,
      message: "quiz deleted sucessfully",
    });
  } catch (error) {
    next(error);
  }
};

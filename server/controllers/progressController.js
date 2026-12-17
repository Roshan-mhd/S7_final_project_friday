import Document from "../models/Document.js";
import Flashcard from "../models/Flashcard.js";
import Quiz from "../models/Quiz.js";
import User from "../models/User.js";
import DailyUsage from "../models/DailyUsage.js";
import { calculateStudyStreak } from "../utils/studyStreak.js";

// get user learning stats
//api/progress/dashboard
export const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;

    //get counts
    const totalDocuments = await Document.countDocuments({ userId });
    const totalFlashcardSets = await Flashcard.countDocuments({ userId });
    const totalQuizzes = await Quiz.countDocuments({ userId });
    const completedQuizzes = await Quiz.countDocuments({
      userId,
      completedAt: { $ne: null },
    });

    //get Flashcard stats
    const flashcardSets = await Flashcard.find({ userId });
    let totalFlashcards = 0;
    let reviewedFlashcards = 0;
    let starredFlashcards = 0;
    flashcardSets.forEach((set) => {
      totalFlashcards += set.cards.length;
      reviewedFlashcards += set.cards.filter((c) => c.reviewCount > 0).length;
      starredFlashcards += set.cards.filter((c) => c.isStarred).length;
    });

    //get Quiz stats
    const quizzes = await Quiz.find({ userId, completedAt: { $ne: null } });
    const averageScore =
      quizzes.length > 0
        ? Math.round(
            quizzes.reduce((sum, q) => sum + q.score, 0) / quizzes.length,
          )
        : 0;

    //recent activity
    const recentDocuments = await Document.find({ userId })
      .sort({ lastAccessed: -1 })
      .limit(5)
      .select("title fileName lastAccessed status");

    const recentQuizzes = await Quiz.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("documentId", "title")
      .select("title score totalQuestions completedAt createdAt");

    const loginDate = new Date().toISOString().slice(0, 10);
    await User.updateOne(
      { _id: userId },
      { $addToSet: { loginDates: loginDate } },
    );

    const user = await User.findById(userId).select("loginDates");
    const loginDates = user?.loginDates ?? [];
    const studyStreak = calculateStudyStreak(loginDates);

    const progressStart = new Date();
    progressStart.setUTCHours(0, 0, 0, 0);
    progressStart.setUTCDate(progressStart.getUTCDate() - 29);

    const progressStartDate = progressStart.toISOString().slice(0, 10);
    const [
      dailyDocumentUploads,
      dailyFlashcardSets,
      quizProgress,
      dailyActiveTime,
    ] =
      await Promise.all([
        Document.aggregate([
          { $match: { userId, uploadDate: { $gte: progressStart } } },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: "$uploadDate",
                  timezone: "UTC",
                },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        Flashcard.aggregate([
          { $match: { userId, createdAt: { $gte: progressStart } } },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: "$createdAt",
                  timezone: "UTC",
                },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        Quiz.find({ userId, completedAt: { $gte: progressStart } })
          .select("_id title score completedAt")
          .sort({ completedAt: 1, _id: 1 })
          .lean(),
        DailyUsage.find({ userId, date: { $gte: progressStartDate } })
          .select("date seconds -_id")
          .sort({ date: 1 })
          .lean(),
      ]);

    res.status(200).json({
      success: true,
      data: {
        overview: {
          totalDocuments,
          totalFlashcardSets,
          totalFlashcards,
          reviewedFlashcards,
          starredFlashcards,
          totalQuizzes,
          completedQuizzes,
          averageScore,
          studyStreak,
        },
        loginDates,
        recentActivity: {
          documents: recentDocuments,
          quizzes: recentQuizzes,
        },
        learningProgress: {
          documents: dailyDocumentUploads,
          flashcardSets: dailyFlashcardSets,
        },
        quizProgress,
        dailyActiveTime,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const recordActiveTime = async (req, res, next) => {
  try {
    const { seconds } = req.body;
    if (!Number.isInteger(seconds) || seconds < 1 || seconds > 60) {
      return res.status(400).json({
        success: false,
        message: "seconds must be an integer between 1 and 60",
        statusCode: 400,
      });
    }

    const date = new Date().toISOString().slice(0, 10);
    try {
      await DailyUsage.findOneAndUpdate(
        { userId: req.user._id, date },
        { $inc: { seconds } },
        { upsert: true, new: true, runValidators: true },
      );
    } catch (error) {
      if (error.code !== 11000) throw error;
      await DailyUsage.updateOne(
        { userId: req.user._id, date },
        { $inc: { seconds } },
      );
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// Get a user's completed quiz scores in chronological order for progress charts.
// api/progress/quiz-performance
export const getQuizPerformance = async (req, res, next) => {
  try {
    const quizzes = await Quiz.find({
      userId: req.user._id,
      completedAt: { $ne: null },
    })
      .select("_id title score totalQuestions completedAt")
      .sort({ completedAt: 1, _id: 1 })
      .lean();

    const scoreTotal = quizzes.reduce((sum, quiz) => sum + quiz.score, 0);
    const averageScore =
      quizzes.length > 0 ? Math.round(scoreTotal / quizzes.length) : 0;
    const bestScore = quizzes.reduce(
      (best, quiz) => Math.max(best, quiz.score),
      0,
    );
    const latestScore =
      quizzes.length > 0 ? quizzes[quizzes.length - 1].score : 0;

    res.status(200).json({
      success: true,
      data: {
        summary: {
          completedQuizzes: quizzes.length,
          averageScore,
          bestScore,
          latestScore,
        },
        history: quizzes.map((quiz) => ({
          quizId: quiz._id,
          title: quiz.title,
          score: quiz.score,
          totalQuestions: quiz.totalQuestions,
          completedAt: quiz.completedAt,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

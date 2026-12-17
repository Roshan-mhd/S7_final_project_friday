import Document from "../models/Document.js";
import Flashcard from "../models/Flashcard.js";
import Quiz from "../models/Quiz.js";
import ChatHistory from "../models/ChatHistory.js";
import * as geminiService from "../utils/geminiService.js";
import { findRelevantChunks } from "../utils/textChunker.js";

//generate flashcards
//api/ai/generate-quiz
export const generateFlashcards = async (req, res, next) => {
  try {
    const { documentId, count = 10 } = req.body;
    if (!documentId) {
      return res.status(400).json({
        success: false,
        message: "Please provide documentId",
        statusCode: 400,
      });
    }

    const cardCount = Number(count);
    if (!Number.isInteger(cardCount) || cardCount < 1 || cardCount > 50) {
      return res.status(400).json({
        success: false,
        message: "count must be an integer between 1 and 50",
        statusCode: 400,
      });
    }

    const document = await Document.findOne({
      _id: documentId,
      userId: req.user._id,
      status: "ready",
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        error: "Document not found or not ready",
        statusCode: 404,
      });
    }

    if (!document.extractedText?.trim()) {
      return res.status(422).json({
        success: false,
        message: "Document has no extracted text to generate flashcards from",
        statusCode: 422,
      });
    }

    //generate flashcards using gemini

    const cards = await geminiService.generateFlashcards(
      document.extractedText,
      cardCount,
    );

    if (cards.length === 0) {
      throw new Error("Gemini did not return any valid flashcards");
    }

    //save to database
    const flashcardSet = await Flashcard.create({
      userId: req.user._id,
      documentId: document._id,
      cards: cards.map((card) => ({
        question: card.question,
        answer: card.answer,
        difficulty: card.difficulty,
        reviewCount: 0,
        isStarred: false,
      })),
    });

    res.status(201).json({
      success: true,
      data: flashcardSet,
      message: "Flashcards generated sucessfully",
    });
  } catch (error) {
    next(error);
  }
};

//api/ai/generate-quiz
//generate quiz from docs
export const generateQuiz = async (req, res, next) => {
  try {
    const { documentId, numQuestions = 5, title } = req.body;

    if (!documentId) {
      return res.status(400).json({
        success: false,
        error: "please provide document id",
        statusCode: 400,
      });
    }

    const questionCount = Number(numQuestions);
    if (
      !Number.isInteger(questionCount) ||
      questionCount < 1 ||
      questionCount > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "numQuestions must be an integer between 1 and 50",
        statusCode: 400,
      });
    }

    const document = await Document.findOne({
      _id: documentId,
      userId: req.user._id,
      status: "ready",
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        error: "Document not foun or not ready",
        statusCode: 404,
      });
    }

    if (!document.extractedText?.trim()) {
      return res.status(422).json({
        success: false,
        message: "Document has no extracted text to generate a quiz from",
        statusCode: 422,
      });
    }

    //generate quiz using gemini

    const questions = await geminiService.generateQuiz(
      document.extractedText,
      questionCount,
    );

    //save to db
    const quiz = await Quiz.create({
      userId: req.user._id,
      documentId: document._id,
      title: title || `${document.title} - Quiz`,
      questions: questions,
      totalQuestions: questions.length,
      userAnswers: [],
      score: 0,
    });

    res.status(201).json({
      success: true,
      data: quiz,
      message: "Quiz generated sucessfully",
    });
  } catch (error) {
    next(error);
  }
};

//generate doc summary
// api/ai/generate-summary
export const generateSummary = async (req, res, next) => {
  try {
    const { documentId } = req.body;
    if (!documentId) {
      return res.status(400).json({
        success: false,
        error: "provide a document id",
        statusCode: 400,
      });
    }

    const document = await Document.findOne({
      _id: documentId,
      userId: req.user._id,
      status: "ready",
    });
    if (!document) {
      return res.status(404).json({
        success: false,
        error: "document not found or not ready",
        statusCode: 404,
      });
    }

    if (!document.extractedText?.trim()) {
      return res.status(422).json({
        success: false,
        message: "Document has no extracted text to summarize",
        statusCode: 422,
      });
    }

    //generate summary using model

    const summary = await geminiService.generateSummary(document.extractedText);

    res.status(200).json({
      success: true,
      data: {
        documentId: document._id,
        title: document.title,
        summary,
      },
      message: "summary is generated sucessfully",
    });
  } catch (error) {
    next(error);
  }
};

//chat with doc
//api/ai/chat
export const chat = async (req, res, next) => {
  try {
    const { documentId, question } = req.body;

    if (!documentId || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        success: false,
        error: "please provide documentId and question",
        statusCode: 400,
      });
    }

    const document = await Document.findOne({
      _id: documentId,
      userId: req.user._id,
      status: "ready",
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        error: "document not found or not ready",
        statusCode: 404,
      });
    }

    //find relevant chunks
    const rankedChunks = findRelevantChunks(document.chunks, question, 3);
    const relevantChunks =
      rankedChunks.length > 0
        ? rankedChunks
        : (document.chunks || []).slice(0, 3).map((chunk) => ({
            content: chunk.content,
            chunkIndex: chunk.chunkIndex,
          }));
    if (relevantChunks.length === 0 && document.extractedText?.trim()) {
      relevantChunks.push({
        content: document.extractedText.substring(0, 15000),
        chunkIndex: 0,
      });
    }

    if (relevantChunks.length === 0) {
      return res.status(422).json({
        success: false,
        message: "Document has no text available to chat about",
        statusCode: 422,
      });
    }

    const chunkIndices = relevantChunks.map((c) => c.chunkIndex);

    //get or create chat history
    let chatHistory = await ChatHistory.findOne({
      userId: req.user._id,
      documentId: document._id,
    });

    if (!chatHistory) {
      chatHistory = await ChatHistory.create({
        userId: req.user._id,
        documentId: document._id,
        messages: [],
      });
    }

    //generate response using model
    const answer = await geminiService.chatWithContext(
      question,
      relevantChunks,
    );

    //save convo
    chatHistory.messages.push({
      role: "user",
      content: question,
      timestamp: new Date(),
      relevantChunks: chunkIndices,
    });
    chatHistory.messages.push({
      role: "assistant",
      content: answer,
      timestamp: new Date(),
      relevantChunks: chunkIndices,
    });

    await chatHistory.save();

    res.status(200).json({
      success: true,
      data: {
        question,
        answer,
        relevantChunks: chunkIndices,
        chatHistoryId: chatHistory._id,
      },
      message: "response generated sucessfully",
    });
  } catch (error) {
    next(error);
  }
};

//explain concept from doc

export const explainConcept = async (req, res, next) => {
  try {
    const { documentId, concept } = req.body;
    if (
      !documentId ||
      typeof concept !== "string" ||
      !concept.trim()
    ) {
      return res.status(400).json({
        success: false,
        error: "please provide documentId and concept",
        statusCode: 400,
      });
    }

    const document = await Document.findOne({
      _id: documentId,
      userId: req.user._id,
      status: "ready",
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        error: "Document not found or not ready",
        statusCode: 404,
      });
    }

    //find relevant chunks for the concept
    const rankedChunks = findRelevantChunks(
      document.chunks,
      concept.trim(),
      3,
    );
    const relevantChunks =
      rankedChunks.length > 0
        ? rankedChunks
        : (document.chunks || []).slice(0, 3).map((chunk) => ({
            content: chunk.content,
            chunkIndex: chunk.chunkIndex,
          }));
    if (relevantChunks.length === 0 && document.extractedText?.trim()) {
      relevantChunks.push({
        content: document.extractedText.substring(0, 10000),
        chunkIndex: 0,
      });
    }

    if (relevantChunks.length === 0) {
      return res.status(422).json({
        success: false,
        message: "Document has no text available to explain concepts from",
        statusCode: 422,
      });
    }

    const context = relevantChunks.map((c) => c.content).join("\n\n");

    //gen explanation using model
    const normalizedConcept = concept.trim();
    const explanation = await geminiService.explainConcept(
      normalizedConcept,
      context,
    );

    res.status(200).json({
      success: true,
      data: {
        concept: normalizedConcept,
        explanation,
        relevantChunks: relevantChunks.map((c) => c.chunkIndex),
      },
      message: "Explanation generated sucesfully",
    });
  } catch (error) {
    next(error);
  }
};

//get caht history for docs

export const getChatHistory = async (req, res, next) => {
  try {
    const { documentId } = req.params;
    if (!documentId) {
      return res.status(400).json({
        success: false,
        error: "please provde documen id",
        statusCode: 400,
      });
    }

    const chatHistory = await ChatHistory.findOne({
      userId: req.user._id,
      documentId: documentId,
    }).select("messages"); //message array only

    if (!chatHistory) {
      return res.status(200).json({
        success: true,
        data: [], //return empty if no array
        message: "no chat history found for this doc",
      });
    }
    res.status(200).json({
      success: true,
      data: chatHistory.messages,
      message: "chat history retreived sucessfully",
    });
  } catch (error) {
    next(error);
  }
};

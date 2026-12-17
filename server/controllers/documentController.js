import Document from "../models/Document.js";
import Flashcard from "../models/Flashcard.js";
import Quiz from "../models/Quiz.js";
import { extractTextFromPDF } from "../utils/pdfParser.js";
import { chunkText } from "../utils/textChunker.js";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "node:url";

const controllerDirectory = path.dirname(fileURLToPath(import.meta.url));

//upload document
//post
//private
// /api/documents/uploads
export const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        sucess: false,
        error: "please upload a PDF file",
        statusCode: 400,
      });
    }

    const { title } = req.body;
    if (!title) {
      // no title provided then adelete the file
      await fs.unlink(req.file.path);
      return res.status(400).json({
        sucess: false,
        error: "please provide document title",
        statusCode: 400,
      });
    }

    //construct URL for file upload
    const baseUrl = `http://localhost:${process.env.PORT || 5000}`;
    const fileUrl = `${baseUrl}/uploads/documents/${req.file.filename}`;

    //create document record
    const document = await Document.create({
      userId: req.user._id,
      title,
      fileName: req.file.originalname,
      filePath: fileUrl,
      fileSize: req.file.size,
      status: "processing",
    });

    //process PDF in bgrnd
    processPDF(document._id, req.file.path).catch((err) => {
      console.error("PDF processing error: ", err);
    });

    res.status(201).json({
      sucess: true,
      data: document,
      message: "Document uploaded sucessfully, processing in progress",
    });
  } catch (error) {
    //clean up file on error
    if (req.file) {
      await fs.unlink(req.file.path).catch(() => {});
    }
    next(error);
  }
};

//helper to process PDf
const processPDF = async (documentId, filePath) => {
  try {
    const { text } = await extractTextFromPDF(filePath);
    if (!text.trim()) {
      throw new Error(
        "No extractable text found in PDF; scanned PDFs require OCR.",
      );
    }

    //create chunks
    const chunks = chunkText(text, 500, 50);
    if (chunks.length === 0) {
      throw new Error(
        "PDF text was extracted, but no text chunks were created.",
      );
    }

    //update document
    await Document.findByIdAndUpdate(documentId, {
      extractedText: text,
      chunks: chunks,
      status: "ready",
    });
    console.log(` document ${documentId} processed sucessfully`);
  } catch (error) {
    console.error(`Error processing document${documentId}:`, error);
    await Document.findByIdAndUpdate(documentId, { status: "failed" });
  }
};

//get all user documents
//get
//private
// /api/documents

export const getDocuments = async (req, res, next) => {
  try {
    const [documents, flashcardSetCounts, quizCounts] = await Promise.all([
      Document.find({ userId: req.user._id })
        .select("-extractedText -chunks")
        .sort({ uploadDate: -1 })
        .lean(),
      Flashcard.aggregate([
        { $match: { userId: req.user._id } },
        { $group: { _id: "$documentId", count: { $sum: 1 } } },
      ]),
      Quiz.aggregate([
        { $match: { userId: req.user._id } },
        { $group: { _id: "$documentId", count: { $sum: 1 } } },
      ]),
    ]);

    const flashcardCountsByDocument = new Map(
      flashcardSetCounts.map(({ _id, count }) => [String(_id), count]),
    );
    const quizCountsByDocument = new Map(
      quizCounts.map(({ _id, count }) => [String(_id), count]),
    );
    const documentsWithCounts = documents.map((document) => ({
      ...document,
      flashcardSetCount:
        flashcardCountsByDocument.get(String(document._id)) ?? 0,
      quizCount: quizCountsByDocument.get(String(document._id)) ?? 0,
    }));

    res.status(200).json({
      success: true,
      count: documents.length,
      data: documentsWithCounts,
    });
  } catch (error) {
    next(error);
  }
};

//get single document with chunks
//get
//private
// /api/documents/:id
export const getDocument = async (req, res, next) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).lean();

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
        statusCode: 404,
      });
    }

    const [flashcardCount, quizCount] = await Promise.all([
      Flashcard.countDocuments({
        documentId: document._id,
        userId: req.user._id,
      }),
      Quiz.countDocuments({
        documentId: document._id,
        userId: req.user._id,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: { ...document, flashcardCount, quizCount },
    });
  } catch (error) {
    next(error);
  }
};

//delete document
//delete
//private
// /api/documents/:id
export const deleteDocument = async (req, res, next) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!document) {
      return res.status(404).json({
        success: false,
        error: "Document not found",
        statusCode: 404,
      });
    }

    const uploadedFileName = path.basename(
      decodeURIComponent(new URL(document.filePath).pathname),
    );
    const uploadedFilePath = path.join(
      controllerDirectory,
      "../uploads/documents",
      uploadedFileName,
    );

    try {
      await fs.unlink(uploadedFilePath);
    } catch (fileError) {
      if (fileError.code !== "ENOENT") throw fileError;
    }

    await Promise.all([
      Flashcard.deleteMany({ documentId: document._id, userId: req.user._id }),
      Quiz.deleteMany({ documentId: document._id, userId: req.user._id }),
    ]);
    await document.deleteOne();
    res.status(200).json({
      success: true,
      message: "Document deleted sucessfully",
    });
  } catch (error) {
    next(error);
  }
};

//update document
//put
//private
// /api/documents/:id

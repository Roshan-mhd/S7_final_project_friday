import Flashcard from "../models/Flashcard.js";

export const getFlashcardSet = async (req, res, next) => {
  try {
    const flashcardSet = await Flashcard.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).populate("documentId", "title");

    if (!flashcardSet) {
      return res.status(404).json({
        success: false,
        error: "Flashcard set not found",
        statusCode: 404,
      });
    }

    res.status(200).json({
      success: true,
      data: flashcardSet,
    });
  } catch (error) {
    next(error);
  }
};

export const setFlashcardSetFavorite = async (req, res, next) => {
  try {
    const { isFavorite } = req.body;
    if (typeof isFavorite !== "boolean") {
      return res.status(400).json({
        success: false,
        error: "isFavorite must be a boolean",
        statusCode: 400,
      });
    }

    const flashcardSet = await Flashcard.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: { isFavorite } },
      { new: true, runValidators: true },
    ).select("_id isFavorite");

    if (!flashcardSet) {
      return res.status(404).json({
        success: false,
        error: "Flashcard set not found",
        statusCode: 404,
      });
    }

    res.status(200).json({
      success: true,
      data: flashcardSet,
    });
  } catch (error) {
    next(error);
  }
};

//get all flashcards for a doc
//private
//get
//api/flashcards/:documentId

export const getFlashcards = async (req, res, next) => {
  try {
    const flashcards = await Flashcard.find({
      userId: req.user._id,
      documentId: req.params.documentId,
    })
      .populate("documentId", "title fileName")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: flashcards.length,
      data: flashcards,
    });
  } catch (error) {
    next(error);
  }
};

//get all flashcards sets for user
//get
//private
//api/flashcards

export const getAllFlashcardSets = async (req, res, next) => {
  try {
    const flashcardSets = await Flashcard.find({
      userId: req.user._id,
    })
      .populate("documentId", "title")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: flashcardSets.length,
      data: flashcardSets,
    });
  } catch (error) {
    next(error);
  }
};
//Mark as reviewed
//post
//private
//api/flashcards/:cardId/review

export const reviewFlashcard = async (req, res, next) => {
  try {
    const flashcardSet = await Flashcard.findOne({
      "cards._id": req.params.cardId,
      userId: req.user._id,
    });

    if (!flashcardSet) {
      return res.status(404).json({
        success: false,
        error: "Flashcard set or card not found",
        statusCode: 404,
      });
    }

    const cardIndex = flashcardSet.cards.findIndex(
      (card) => card._id.toString() === req.params.cardId,
    );

    if (cardIndex === -1) {
      return res.status(404).json({
        success: false,
        error: "cards not found in set",
        statusCode: 404,
      });
    }

    //update rewie info
    flashcardSet.cards[cardIndex].lastReviewed = new Date();
    flashcardSet.cards[cardIndex].reviewCount += 1;
    await flashcardSet.save();

    res.status(200).json({
      success: true,
      data: flashcardSet,
      message: "Flashcar reviewwd sucessfully",
    });
  } catch (error) {
    next(error);
  }
};

//star
//put
//private
//api/flashcards/:cardID/star
export const toggleStarFlashcard = async (req, res, next) => {
  try {
    const flashcardSet = await Flashcard.findOne({
      "cards._id": req.params.cardId,
      userId: req.user._id,
    });

    if (!flashcardSet) {
      return res.status(404).json({
        sucess: false,
        error: "flashcard set or card not found",
        statusCode: 404,
      });
    }

    const cardIndex = flashcardSet.cards.findIndex(
      (card) => card._id.toString() === req.params.cardId,
    );

    if (cardIndex === -1) {
      return res.status(404).json({
        success: false,
        error: "card not found in set",
        statusCode: 404,
      });
    }

    //toggle star

    flashcardSet.cards[cardIndex].isStarred =
      !flashcardSet.cards[cardIndex].isStarred;

    await flashcardSet.save();

    res.status(200).json({
      success: true,
      data: flashcardSet,
      message: `Flascard ${flashcardSet.cards[cardIndex].isStarred ? "starred" : "unstarred"}`,
    });
  } catch (error) {
    next(error);
  }
};

//delete
//private
//api/flashcards/:id

export const deleteFlashcardSet = async (req, res, next) => {
  try {
    const flashcardSet = await Flashcard.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!flashcardSet) {
      return res.status(404).json({
        sucess: false,
        error: "flashcard set not found",
        statusCode: 404,
      });
    }

    await flashcardSet.deleteOne();

    res.status(200).json({
      sucess: true,
      message: "flashcard set deleted sucessfully",
    });
  } catch (error) {
    next(error);
  }
};

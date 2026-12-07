import mongoose from "mongoose";
import Game from "../models/game.model.js";
import GameSession from "../models/gameSession.model.js";
import GameResult from "../models/gameResult.model.js";
import User from "../models/user.model.js";

export const createGame = async (data) => {
  const game = await Game.create(data);
  return game;
};

export const getGames = async () => {
  return await Game.find();
};

export const getGameById = async (id) => {
  const game = await Game.findById(id);
  if (!game) {
    const error = new Error("Game not found");
    error.statusCode = 404;
    throw error;
  }
  return game;
};

export const updateGameById = async (id, data) => {
  const game = await Game.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });
  if (!game) {
    const error = new Error("Game not found");
    error.statusCode = 404;
    throw error;
  }
  return game;
};

export const updateGameStatus = async (id, status) => {
  const game = await Game.findByIdAndUpdate(
    id,
    { status },
    { new: true, runValidators: true }
  );
  if (!game) {
    const error = new Error("Game not found");
    error.statusCode = 404;
    throw error;
  }
  return game;
};

export const deleteGameById = async (id) => {
  const game = await Game.findByIdAndDelete(id);
  if (!game) {
    const error = new Error("Game not found");
    error.statusCode = 404;
    throw error;
  }
  return game;
};

export const playGame = async (data) => {
  const session = await GameSession.create({
    studentId: data.studentId,
    gameId: data.gameId,
    status: "started",
  });
  return session;
};

export const completeGame = async (data) => {
  const session = await GameSession.findOneAndUpdate(
    { studentId: data.studentId, gameId: data.gameId, status: "started" },
    { status: "completed", score: data.score || 0 },
    { new: true }
  );
  if (!session) {
    const error = new Error("Game session not found");
    error.statusCode = 404;
    throw error;
  }
  return session;
};

export const getGameHistory = async (studentId) => {
  return await GameSession.find({ studentId: Number(studentId) });
};

const resolveUserByIdentifier = async (rawUserId) => {
  if (rawUserId === undefined || rawUserId === null || rawUserId === "") {
    const error = new Error("userId is required");
    error.statusCode = 400;
    throw error;
  }

  const numericUserId = Number(rawUserId);
  let userQuery;
  if (Number.isFinite(numericUserId)) {
    userQuery = { userId: numericUserId };
  } else if (mongoose.Types.ObjectId.isValid(rawUserId)) {
    userQuery = { _id: rawUserId };
  } else {
    const error = new Error("Invalid userId");
    error.statusCode = 400;
    throw error;
  }

  const user = await User.findOne(userQuery).select("_id userId").lean();
  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  return user;
};

export const saveGameResult = async (data = {}) => {
  const user = await resolveUserByIdentifier(data.userId);

  const rawCategoryName =
    data.gameCategoryName ??
    data.game_category_name ??
    data.categoryName ??
    data.gameCategory;
  const rawGameName = data.gameName ?? data.game_name;
  const rawFinishTime =
    data.finishTime ??
    data.gameFinishTime ??
    data.game_finish_time ??
    data.finish_time;
  const rawHintUsed = data.hintUsed ?? data.hint_used ?? data.hintsUsed;

  const gameCategoryName =
    typeof rawCategoryName === "string" ? rawCategoryName.trim() : "";
  const gameName = typeof rawGameName === "string" ? rawGameName.trim() : "";

  if (!gameCategoryName) {
    const error = new Error("gameCategoryName is required");
    error.statusCode = 400;
    throw error;
  }

  if (!gameName) {
    const error = new Error("gameName is required");
    error.statusCode = 400;
    throw error;
  }

  if (
    rawFinishTime === undefined ||
    rawFinishTime === null ||
    (typeof rawFinishTime === "string" && !rawFinishTime.trim())
  ) {
    const error = new Error("finishTime is required");
    error.statusCode = 400;
    throw error;
  }

  let finishTime = rawFinishTime;
  if (typeof rawFinishTime === "number") {
    if (!Number.isFinite(rawFinishTime) || rawFinishTime < 0) {
      const error = new Error("finishTime must be a valid non-negative number or time string");
      error.statusCode = 400;
      throw error;
    }
  } else if (typeof rawFinishTime === "string") {
    finishTime = rawFinishTime.trim();
  } else {
    const error = new Error("finishTime must be a number or string");
    error.statusCode = 400;
    throw error;
  }

  let hintUsed = 0;
  if (rawHintUsed !== undefined && rawHintUsed !== null && rawHintUsed !== "") {
    if (typeof rawHintUsed === "boolean") {
      hintUsed = rawHintUsed ? 1 : 0;
    } else {
      const parsedHintUsed = Number(rawHintUsed);
      if (!Number.isFinite(parsedHintUsed) || parsedHintUsed < 0) {
        const error = new Error("hintUsed must be a non-negative number");
        error.statusCode = 400;
        throw error;
      }
      hintUsed = parsedHintUsed;
    }
  }

  const gameResult = await GameResult.create({
    userId: user.userId,
    user: user._id,
    gameCategoryName,
    gameName,
    finishTime,
    hintUsed,
  });

  return gameResult;
};

export const getGameResultsByUserId = async (rawUserId) => {
  const user = await resolveUserByIdentifier(rawUserId);
  return await GameResult.find({ userId: user.userId }).sort({ createdAt: -1 });
};

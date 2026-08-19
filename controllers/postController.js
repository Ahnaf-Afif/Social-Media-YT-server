const HttpError = require("../models/errorModel");
const PostModel = require("../models/postModel");
const UserModel = require("../models/userModel");

const fs = require("fs");
const path = require("path");
const cloudinary = require("../utils/cloudinary");
const uuid = require("uuid").v4;

const createPost = async (req, res, next) => {
  try {
    res.json("create post");
  } catch (error) {
    return next(new HttpError(error));
  }
};

const getPost = async (req, res, next) => {
  try {
    res.json("get post");
  } catch (error) {
    return next(new HttpError(error));
  }
};

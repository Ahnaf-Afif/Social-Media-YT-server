const HttpError = require("../models/errorModel");
const PostModel = require("../models/postModel");
const UserModel = require("../models/userModel");

const fs = require("fs");
const path = require("path");
const cloudinary = require("../utils/cloudinary");
const uuid = require("uuid").v4;

const createPost = async (req, res, next) => {
  try {
    const { body } = req.body;

    if (!body) {
      return next(new HttpError("fill in all fields", 422));
    }

    if (!req.files?.image) {
      return next(new HttpError("please upload an image", 422));
    } else {
      const { image } = req.files;

      if (image.size > 1024 * 1024 * 5) {
        return next(new HttpError("image size must be less than 5MB", 422));
      }

      let fileName = image.name.split(".");

      const newFileName = `${fileName[0]}-${uuid()}.${
        fileName[fileName.length - 1]
      }`;

      const uploadPath = path.join(__dirname, "..", "uploads", newFileName);

      await image.mv(uploadPath);

      const result = await cloudinary.uploader.upload(uploadPath, {
        folder: "social-media/posts",
        public_id: `${uuid()}-${Date.now()}`,
      });

      if (!result.secure_url) {
        return next(new HttpError("failed to upload image", 500));
      }

      const newPost = await PostModel.create({
        body,
        image: result.secure_url,
        creator: req.user.id,
      });

      await UserModel.findByIdAndUpdate(req.user.id, {
        $push: { posts: newPost._id },
      });

      res.status(201).json(newPost);
    }
  } catch (error) {
    return next(new HttpError(error.message, 500));
  }
};

const getPost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const post = await PostModel.findById(id)
      .populate("creator")
      .populate({ path: "comments", options: { sort: { createdAt: -1 } } });
    res.json(post);
  } catch (error) {
    return next(new HttpError(error));
  }
};

const getPosts = async (req, res, next) => {
  try {
    const posts = await PostModel.find().sort({ createdAt: -1 });
    res.json(posts);
  } catch (error) {
    return next(new HttpError(error));
  }
};

const updatePost = async (req, res, next) => {
  try {
    res.json("update post");
  } catch (error) {
    return next(new HttpError(error));
  }
};

const deletePost = async (req, res, next) => {
  try {
    res.json("delete post");
  } catch (error) {
    return next(new HttpError(error));
  }
};

const getFollowingPosts = async (req, res, next) => {
  try {
    res.json("get following posts");
  } catch (error) {
    return next(new HttpError(error));
  }
};

const likeDislikePost = async (req, res, next) => {
  try {
    res.json("like/dislike post");
  } catch (error) {
    return next(new HttpError(error));
  }
};

const getUserPosts = async (req, res, next) => {
  try {
    res.json("get user posts");
  } catch (error) {
    return next(new HttpError(error));
  }
};

const createBookmark = async (req, res, next) => {
  try {
    res.json("create bookmark");
  } catch (error) {
    return next(new HttpError(error));
  }
};

const getUserBookmarks = async (req, res, next) => {
  try {
    res.json("get bookmarks");
  } catch (error) {
    return next(new HttpError(error));
  }
};

module.exports = {
  createPost,
  getPost,
  getPosts,
  updatePost,
  deletePost,
  getFollowingPosts,
  likeDislikePost,
  getUserPosts,
  createBookmark,
  getUserBookmarks,
};

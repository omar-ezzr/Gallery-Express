const PostRepository = require("../../../domain/repositories/PostRepository");
const PostModel = require("../PostModel");
const PostMapper = require("../PostMapper");

class MongoPostRepository extends PostRepository {
  async create(post) {
    const document = await PostModel.create(PostMapper.toPersistence(post));
    return PostMapper.toDomain(document);
  }

  async findPublicById(postId) {
    const document = await PostModel.findById(postId).select("-originalFilePath");
    return PostMapper.toDomain(document);
  }

  async findPrivateById(postId) {
    const document = await PostModel.findById(postId).select("+originalFilePath");
    return PostMapper.toDomain(document);
  }
}

module.exports = MongoPostRepository;

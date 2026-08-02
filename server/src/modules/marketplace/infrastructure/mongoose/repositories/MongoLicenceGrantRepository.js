const LicenceGrantRepository = require("../../../domain/repositories/LicenceGrantRepository");
const LicenceGrantModel = require("../LicenceGrantModel");
const LicenceGrantMapper = require("../LicenceGrantMapper");

class MongoLicenceGrantRepository extends LicenceGrantRepository {
  async create(licenceGrant) {
    const document = await LicenceGrantModel.create(LicenceGrantMapper.toPersistence(licenceGrant));
    return LicenceGrantMapper.toDomain(document);
  }

  async save(licenceGrant) {
    const document = await LicenceGrantModel.findByIdAndUpdate(
      licenceGrant.id,
      LicenceGrantMapper.toPersistence(licenceGrant),
      { new: true, runValidators: true }
    );
    return LicenceGrantMapper.toDomain(document);
  }

  async findByOrderId(orderId) {
    const document = await LicenceGrantModel.findOne({ orderId });
    return LicenceGrantMapper.toDomain(document);
  }

  async findActiveByBuyerAndPost(buyerId, postId) {
    const document = await LicenceGrantModel.findOne({ buyerId, postId, status: "active" });
    return LicenceGrantMapper.toDomain(document);
  }

  async findActiveByBuyerAndPosts(buyerId, postIds) {
    const documents = await LicenceGrantModel.find({ buyerId, postId: { $in: postIds }, status: "active" });
    return documents.map(LicenceGrantMapper.toDomain);
  }

  async findByOrderIds(orderIds) {
    const documents = await LicenceGrantModel.find({ orderId: { $in: orderIds } });
    return documents.map(LicenceGrantMapper.toDomain);
  }
}

module.exports = MongoLicenceGrantRepository;

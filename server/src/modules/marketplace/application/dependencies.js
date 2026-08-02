const MongoOrderRepository = require("../infrastructure/mongoose/repositories/MongoOrderRepository");
const MongoLicenceGrantRepository = require("../infrastructure/mongoose/repositories/MongoLicenceGrantRepository");

const orderRepository = new MongoOrderRepository();
const licenceGrantRepository = new MongoLicenceGrantRepository();

module.exports = {
  orderRepository,
  licenceGrantRepository,
};

const Money = require("../src/modules/marketplace/domain/Money");
const { Order } = require("../src/modules/marketplace/domain/Order");
const LicenceGrant = require("../src/modules/marketplace/domain/LicenceGrant");

describe("marketplace domain", () => {
  test("money uses integer minor units", () => {
    expect(Money.fromMajor(150, "MAD")).toMatchObject({
      amountMinor: 15000,
      currency: "MAD",
    });
    expect(() => new Money(10.5, "MAD")).toThrow("amountMinor");
    expect(() => new Money(100, "USD")).toThrow("currency");
  });

  test("order lifecycle rejects invalid transitions", () => {
    const order = new Order({
      buyerId: "buyer",
      sellerId: "seller",
      postId: "post",
      amountMinor: 10000,
      currency: "MAD",
      licenceType: "personal",
      status: "pending",
    });

    order.transitionTo("payment_processing").transitionTo("paid").transitionTo("licence_granted");
    expect(order.status).toBe("licence_granted");
    expect(() => order.transitionTo("paid")).toThrow("Invalid order transition");
  });

  test("licence grant authorization depends on active status", () => {
    const grant = new LicenceGrant({
      orderId: "order",
      buyerId: "buyer",
      sellerId: "seller",
      postId: "post",
      licenceType: "personal",
    });

    expect(grant.canAuthorizeDownload()).toBe(true);
    grant.revoke();
    expect(grant.canAuthorizeDownload()).toBe(false);
  });
});

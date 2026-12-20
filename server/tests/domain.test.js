const Money = require("../src/modules/marketplace/domain/Money");
const { Order } = require("../src/modules/marketplace/domain/Order");
const LicenceGrant = require("../src/modules/marketplace/domain/LicenceGrant");
const Reaction = require("../src/modules/social/domain/Reaction");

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

describe("social domain", () => {
  test("reaction is a heart-only user/post marker", () => {
    const reaction = Reaction.create({ userId: "user", postId: "post" });
    expect(reaction).toMatchObject({ userId: "user", postId: "post" });
    expect(reaction.type).toBeUndefined();
    expect(reaction.remove()).toMatchObject({ userId: "user", postId: "post" });
  });

  test("reaction persistence declares canonical unique user/post index", () => {
    const ReactionModel = require("../src/modules/social/infrastructure/mongoose/ReactionModel");
    const indexes = ReactionModel.schema.indexes();
    expect(indexes).toContainEqual([{ userId: 1, postId: 1 }, expect.objectContaining({ unique: true })]);
    expect(indexes.some(([keys, options]) => (
      keys.userId === 1 && keys.postId === 1 && keys.type === 1 && options?.unique
    ))).toBe(false);
    expect(indexes.some(([keys]) => keys.type === 1)).toBe(false);
  });
});

describe("catalog validation", () => {
  const { createPostBodySchema, listPostsQuerySchema, categories } = require("../src/modules/catalog/presentation/http/catalog.validation");

  test("accepts Desert & Dunes category and Essaouira city for post creation and filtering", () => {
    expect(categories).toContain("Desert & Dunes");

    const created = createPostBodySchema.parse({
      title: "Atlantic wind over Essaouira",
      city: "Essaouira",
      description: "Golden light across the coastal dunes.",
      category: "Desert & Dunes",
      tags: "dunes, essaouira",
      isForSale: "false",
      price: "0",
      currency: "MAD",
      licenseType: "personal",
    });

    expect(created).toMatchObject({
      city: "Essaouira",
      category: "Desert & Dunes",
      tags: ["dunes", "essaouira"],
    });

    const query = listPostsQuerySchema.parse({
      city: "Essaouira",
      category: "Desert & Dunes",
      sort: "mostLiked",
    });

    expect(query).toMatchObject({
      city: "Essaouira",
      category: "Desert & Dunes",
      sort: "mostFavorited",
    });
  });
});

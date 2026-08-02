const request = require("supertest");
const { createTestApp, closeTestApp, clearDatabase, graphQL, registerAndLogin, createPost } = require("./helpers");

let app;
let mongoServer;

beforeAll(async () => {
  ({ app, mongoServer } = await createTestApp());
});

afterEach(clearDatabase);

afterAll(async () => {
  await closeTestApp(mongoServer);
});

test("myPurchases and mySales require auth and expose canonical order shape", async () => {
  const unauth = await graphQL(app, "query { myPurchases { id } }").expect(200);
  expect(unauth.body.errors[0].extensions.code).toBe("UNAUTHENTICATED");

  const seller = await registerAndLogin(app, "seller");
  const buyer = await registerAndLogin(app, "buyer");
  const other = await registerAndLogin(app, "other");
  const post = await createPost(app, seller.token, { price: 80, isForSale: true });

  await request(app)
    .post("/marketplace/purchases/manual")
    .set("Authorization", `Bearer ${buyer.token}`)
    .send({ postId: post._id, idempotencyKey: "graphql-marketplace-1" })
    .expect(201);

  const query = `
    query {
      myPurchases {
        id
        post { id city }
        buyer { id username }
        seller { id username }
        money { amountMinor currency }
        licenceType
        status
        licenceGrant { id status licenceType downloadCount grantedAt lastDownloadedAt }
      }
    }
  `;
  const purchases = await graphQL(app, query, {}, buyer.token).expect(200);
  expect(purchases.body.errors).toBeUndefined();
  expect(purchases.body.data.myPurchases).toHaveLength(1);
  expect(purchases.body.data.myPurchases[0].money).toEqual({ amountMinor: 8000, currency: "MAD" });
  expect(purchases.body.data.myPurchases[0].buyer.username).toBe("buyer");
  expect(purchases.body.data.myPurchases[0].seller.username).toBe("seller");
  expect(purchases.body.data.myPurchases[0].licenceGrant.status).toBe("active");
  expect(JSON.stringify(purchases.body.data)).not.toContain("paymentReference");
  expect(purchases.body.data.myPurchases[0]._id).toBeUndefined();
  expect(purchases.body.data.myPurchases[0].paymentReference).toBeUndefined();

  const sales = await graphQL(app, "query { mySales { id buyer { username } seller { username } } }", {}, seller.token).expect(200);
  expect(sales.body.data.mySales).toHaveLength(1);

  const otherPurchases = await graphQL(app, "query { myPurchases { id } }", {}, other.token).expect(200);
  expect(otherPurchases.body.data.myPurchases).toHaveLength(0);
});

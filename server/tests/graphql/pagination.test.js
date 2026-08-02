const { encodeCursor, decodeCursor } = require("../../src/shared/presentation/graphql/pagination/cursor");
const { createPageInfo } = require("../../src/shared/presentation/graphql/pagination/pageInfo");

test("cursor helpers encode opaque createdAt/id payloads and reject malformed cursors", () => {
  const cursor = encodeCursor({ createdAt: "2026-08-02T10:00:00.000Z", id: "abc123" });
  expect(cursor).not.toContain("abc123");
  expect(decodeCursor(cursor)).toEqual({
    createdAt: new Date("2026-08-02T10:00:00.000Z"),
    id: "abc123",
  });
  expect(() => decodeCursor("bad")).toThrow("Invalid pagination cursor");
});

test("pageInfo helper returns GraphQL shape", () => {
  expect(createPageInfo({ hasNextPage: true, endCursor: "cursor" })).toEqual({
    hasNextPage: true,
    endCursor: "cursor",
  });
});

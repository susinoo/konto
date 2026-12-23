// The transaction type is frozen: editing a transaction whose category was
// renamed or deleted must not change it.
const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { loadApp, register } = require("./helpers");

const { app } = loadApp();

let agent, other;

before(async () => {
  agent = await register(app, "dave");
  other = await register(app, "erin");
});

const body = (categoryName, fields) => ({
  date: "2026-03-01",
  amountCents: 5000,
  categoryName,
  ...fields,
});

async function createCategory(name, type = "income", client = agent) {
  const res = await client.post("/api/categories").send({ name, type });
  assert.equal(res.status, 201);
  return res.body.category;
}

async function createTransaction(categoryName, client = agent) {
  const res = await client.post("/api/transactions").send(body(categoryName));
  assert.equal(res.status, 201);
  return res.body.transaction;
}

const update = (id, categoryName, fields, client = agent) =>
  client.put(`/api/transactions/${id}`).send(body(categoryName, fields));

async function stored(id, client = agent) {
  const res = await client.get("/api/transactions");
  return res.body.find((t) => t.id === id);
}

const balance = async () => (await agent.get("/api/accounts")).body[0].balanceCents;

for (const [change, apply] of [
  ["renamed", (id) => agent.patch(`/api/categories/${id}`).send({ name: "Wages" }).expect(200)],
  ["deleted", (id) => agent.delete(`/api/categories/${id}`).expect(204)],
]) {
  test(`editing keeps type and balance after the income category is ${change}`, async () => {
    const category = await createCategory(`To be ${change}`);
    const transaction = await createTransaction(category.name);
    const balanceBefore = await balance();
    await apply(category.id);

    const res = await update(transaction.id, category.name, { description: "edited" });
    assert.equal(res.status, 200);
    assert.equal(res.body.transaction.type, "income");
    assert.equal(res.body.transaction.categoryName, category.name);
    assert.equal(res.body.transaction.description, "edited");
    assert.equal(await balance(), balanceBefore);
  });
}

test("moving to an existing category takes that category's type", async () => {
  await createCategory("Refunds");
  await createCategory("Books", "expense");
  const transaction = await createTransaction("Refunds");
  assert.equal((await update(transaction.id, "Books")).body.transaction.type, "expense");
  assert.equal((await update(transaction.id, "Refunds")).body.transaction.type, "income");
});

test("a category re-created with the other type does not change old transactions", async () => {
  const category = await createCategory("Gift money");
  const transaction = await createTransaction("Gift money");
  await agent.delete(`/api/categories/${category.id}`).expect(204);
  await createCategory("Gift money", "expense");

  assert.equal((await update(transaction.id, "Gift money")).body.transaction.type, "income");
  assert.equal((await createTransaction("Gift money")).type, "expense");
});

test("unknown category names are rejected on create and on change", async () => {
  await createCategory("Dividends");
  const transaction = await createTransaction("Dividends");
  const count = (await agent.get("/api/transactions")).body.length;

  for (const res of [
    await agent.post("/api/transactions").send(body("Nope")),
    await update(transaction.id, "Nope", { amountCents: 1 }),
  ]) {
    assert.equal(res.status, 400);
    assert.equal(res.body.code, "UNKNOWN_CATEGORY");
  }
  assert.equal((await agent.get("/api/transactions")).body.length, count);
  assert.deepEqual(await stored(transaction.id), transaction);
});

test("another user's categories and transactions stay invisible", async () => {
  await createCategory("Erin only", "income", other);
  const mine = await createTransaction((await createCategory("Dave only")).name);

  for (const res of [
    await agent.post("/api/transactions").send(body("Erin only")),
    await update(mine.id, "Erin only"),
  ]) {
    assert.equal(res.body.code, "UNKNOWN_CATEGORY");
  }
  // Someone else's row is "not found", whatever category is sent: the answer
  // must not reveal its category name.
  for (const categoryName of ["Dave only", "Erin only", "Nope"]) {
    const res = await update(mine.id, categoryName, {}, other);
    assert.equal(res.status, 404, categoryName);
  }
  assert.deepEqual(await stored(mine.id), mine);
});

test("transfer rows answer IS_TRANSFER, not UNKNOWN_CATEGORY", async () => {
  const main = (await agent.get("/api/accounts")).body[0];
  const savings = (await agent.post("/api/accounts").send({ name: "Savings" })).body.account;
  await agent
    .post("/api/transfers")
    .send({ date: "2026-03-02", amountCents: 100, fromAccountId: main.id, toAccountId: savings.id })
    .expect(201);
  const row = (await agent.get("/api/transactions")).body.find((t) => t.transferId);
  assert.equal((await update(row.id, "Nope")).body.code, "IS_TRANSFER");
});

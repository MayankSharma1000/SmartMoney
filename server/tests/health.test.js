const { app, request } = require("./helpers");

test("GET /api/health says the API and its database are working", async () => {
  await request(app).get("/api/health").expect(200, { success: true, message: "SmartMoney is running" });
});

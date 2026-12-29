process.env.JWT_SECRET =
  "smart-expense-tracker-test-secret";

const mongoose = require("mongoose");
const {
  MongoMemoryServer
} = require("mongodb-memory-server");

let mongoServer;

beforeAll(async () => {
  mongoServer =
    await MongoMemoryServer.create();

  const mongoUri =
    mongoServer.getUri();

  /* Jest cannot run the import() the driver uses to load "os". */
  await mongoose.connect(mongoUri, {
    runtimeAdapters: { os: require("os") }
  });
});

afterEach(async () => {
  const collections =
    mongoose.connection.collections;

  for (
    const collection of
    Object.values(collections)
  ) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();

  if (mongoServer) {
    await mongoServer.stop();
  }
});

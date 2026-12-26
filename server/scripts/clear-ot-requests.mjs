import "dotenv/config";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI || process.env.MONGO_URI || "mongodb://127.0.0.1:27017/vemsio";
const client = new MongoClient(uri);

try {
  await client.connect();
  const db = client.db();
  const collections = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name));
  const name = "overtimerequests";

  if (!collections.has(name)) {
    console.log(`Collection '${name}' was not found. No data was changed.`);
    process.exitCode = 1;
  } else {
    const count = await db.collection(name).countDocuments();
    console.log(`OT requests found: ${count}`);
    const rl = readline.createInterface({ input, output });
    const answer = await rl.question("Delete ONLY overtime requests? Type DELETE OT to continue: ");
    rl.close();
    if (answer !== "DELETE OT") {
      console.log("Cancelled. No data was changed.");
    } else {
      const result = await db.collection(name).deleteMany({});
      console.log(`Deleted ${result.deletedCount} overtime requests.`);
      console.log("Normal work entries, users, projects, leave and payroll were not touched.");
    }
  }
} finally {
  await client.close();
}

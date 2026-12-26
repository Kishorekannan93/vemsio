import "dotenv/config";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI || process.env.MONGO_URI || "mongodb://127.0.0.1:27017/vemsio";
const client = new MongoClient(uri);
const targets = ["operatorentries", "moduleworks"];

try {
  await client.connect();
  const db = client.db();
  const collections = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name));

  console.log(`Database: ${db.databaseName}`);
  for (const name of targets) {
    if (collections.has(name)) {
      console.log(`${name}: ${await db.collection(name).countDocuments()} records`);
    } else {
      console.log(`${name}: collection not found (skipped)`);
    }
  }

  const rl = readline.createInterface({ input, output });
  const answer = await rl.question("Delete ONLY these work-entry collections? Type DELETE to continue: ");
  rl.close();
  if (answer !== "DELETE") {
    console.log("Cancelled. No data was changed.");
    process.exitCode = 0;
  } else {
    for (const name of targets) {
      if (collections.has(name)) {
        const result = await db.collection(name).deleteMany({});
        console.log(`${name}: deleted ${result.deletedCount}`);
      }
    }
    console.log("Done. Users, projects, leaves, overtime requests and payroll were not touched.");
  }
} finally {
  await client.close();
}

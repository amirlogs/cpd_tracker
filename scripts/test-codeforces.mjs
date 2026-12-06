import { getSolvedCF, validateCFHandle } from "../services/codeforces.js";

const handle = process.argv[2] || "tourist";

async function main() {
  console.log(`Validating Codeforces handle: ${handle}`);
  const validation = await validateCFHandle(handle);
  console.log("Validation:", validation);

  if (!validation.valid) {
    process.exit(1);
  }

  console.log(`Fetching solved problems for ${validation.handle}...`);
  const solved = await getSolvedCF(validation.handle);
  console.log(`Total unique solved problems: ${solved.size}`);

  const sample = Array.from(solved.entries()).slice(0, 5);
  console.log("First 5 solved (problemId -> solvedAt):");
  for (const [id, date] of sample) {
    console.log(`  ${id}: ${date.toISOString()}`);
  }
}

main().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});

import { getSolvedLC, validateLC } from "../services/leetcode.js";

const username = process.argv[2] || "neal_wu";

async function main() {
  console.log(`Validating LeetCode username: ${username}`);
  const validation = await validateLC(username);
  console.log("Validation:", validation);

  if (!validation.valid) {
    console.log("Validation failed (handled gracefully).");
    process.exit(0);
  }

  console.log(`Fetching recent AC submissions for ${validation.username}...`);
  try {
    const solved = await getSolvedLC(validation.username);
    console.log(`Recent unique solved problems: ${solved.size}`);
    for (const [slug, date] of Array.from(solved.entries()).slice(0, 5)) {
      console.log(`  ${slug}: ${date.toISOString()}`);
    }
  } catch (err) {
    console.error(
      "Fetch failed gracefully:",
      err instanceof Error ? err.message : err
    );
  }
}

main();

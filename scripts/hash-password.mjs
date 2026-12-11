import readline from "node:readline";
import bcrypt from "bcryptjs";

function promptHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    if (process.stdin.isTTY) {
      process.stdout.write(question);
      let muted = true;
      const origWrite = rl._writeToOutput;
      rl._writeToOutput = function writeMasked(str) {
        if (!muted) origWrite.call(rl, str);
      };
      rl.question("", (answer) => {
        muted = false;
        rl.close();
        process.stdout.write("\n");
        resolve(answer);
      });
    } else {
      rl.question("", (answer) => {
        rl.close();
        resolve(answer);
      });
    }
  });
}

async function main() {
  const argPassword = process.argv.slice(2).join(" ");
  const password = argPassword || (await promptHidden("Enter admin password: "));

  if (!password || password.length < 8) {
    console.error("Password must be at least 8 characters long.");
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 12);
  console.log("\nCopy this into ADMIN_PASSWORD_HASH in .env.local and Vercel:\n");
  console.log(hash);
  console.log("");
}

main().catch((err) => {
  console.error("Failed to hash password:", err?.message || "Unknown error");
  process.exit(1);
});

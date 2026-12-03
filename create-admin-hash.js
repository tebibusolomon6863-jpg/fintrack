const { randomBytes, scryptSync } = require("crypto");
const readline = require("readline");

readline.emitKeypressEvents(process.stdin);
process.stdin.setRawMode(true);

let password = "";

process.stdout.write("Enter Administrator password (hidden): ");

process.stdin.on("keypress", (char, key) => {
  if (key.ctrl && key.name === "c") {
    process.exit();
  }

  if (key.name === "return") {
    process.stdin.setRawMode(false);
    process.stdin.pause();

    if (password.length < 8) {
      console.log("\nPassword must be at least 8 characters.");
      process.exit(1);
    }

    const salt = randomBytes(16).toString("hex");
    const hash = scryptSync(password, salt, 64).toString("hex");

    console.log("\nYour password hash:");
    console.log(`${salt}:${hash}`);
    process.exit(0);
  }

  if (key.name === "backspace") {
    password = password.slice(0, -1);
    return;
  }

  if (char && !key.ctrl && !key.meta) {
    password += char;
  }
});
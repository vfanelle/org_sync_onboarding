import chalk from "chalk";
import * as readline from "readline";

/**
 * Checks if a tool response indicates OAuth is required
 * Arcade returns responses like:
 * {
 *   "authorization_url": "https://...",
 *   "llm_instructions": "Please show the following link...",
 *   "message": "The tool was not executed because it requires authorization..."
 * }
 */
export function isAuthRequired(response: unknown): response is ArcadeAuthResponse {
  if (typeof response !== "object" || response === null) return false;
  const obj = response as Record<string, unknown>;
  return (
    typeof obj.authorization_url === "string" &&
    typeof obj.message === "string" &&
    obj.message.toString().includes("requires authorization")
  );
}

export interface ArcadeAuthResponse {
  authorization_url: string;
  llm_instructions: string;
  message: string;
}

/**
 * Prompts the user to complete OAuth authorization
 */
export async function promptForAuth(authResponse: ArcadeAuthResponse): Promise<void> {
  console.log(chalk.yellow("\n🔐 Authorization required\n"));
  console.log(chalk.white("Please open this link to authorize:"));
  console.log(chalk.cyan.underline(authResponse.authorization_url));
  console.log();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(chalk.gray("Press Enter once you've completed authorization..."), () => {
      rl.close();
      resolve();
    });
  });
}

/**
 * Extracts service name from auth URL for better UX
 */
export function getServiceFromAuthUrl(url: string): string {
  if (url.includes("github.com")) return "GitHub";
  if (url.includes("google.com")) return "Google (Calendar/Gmail)";
  if (url.includes("linear.app")) return "Linear";
  return "External Service";
}

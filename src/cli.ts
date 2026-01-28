#!/usr/bin/env node
import "dotenv/config";
import { Command } from "commander";
import chalk from "chalk";
import * as readline from "readline";
import { createDailyPlannerAgent, createSyncAgent } from "./agent.js";

// Handle Arcade OAuth flow when services need authorization
// Arcade returns auth URLs on auth.arcade.com or api.arcade.dev domains
function checkForAuthUrls(text: string): string[] {
  const urlPattern = /https:\/\/(?:auth\.arcade\.com|api\.arcade(?:-ai)?\.(?:com|dev)\/v\d+\/auth)[^\s)"]+/g;
  return text.match(urlPattern) || [];
}

async function promptContinue(): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(chalk.yellow("\nPress Enter to retry after authorizing (or 'q' to quit): "), (answer) => {
      rl.close();
      resolve(answer.toLowerCase() !== "q");
    });
  });
}

const program = new Command();

program
  .name("org-sync")
  .description("Sync GitHub, Linear, Calendar, and Email into org-mode files")
  .version("0.1.0");

program
  .command("plan")
  .description("Create a daily plan for a specific date")
  .argument("[date]", "Date to plan (YYYY-MM-DD), defaults to tomorrow")
  .option("-m, --manual <tasks...>", "Additional manual tasks to include")
  .action(async (date?: string, options?: { manual?: string[] }) => {
    // Default to tomorrow if no date provided
    const targetDate =
      date ||
      new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split("T")[0];

    console.log(chalk.blue(`\n📅 Planning day: ${targetDate}\n`));

    try {
      const agent = await createDailyPlannerAgent();

      let prompt = `Create a daily plan for ${targetDate}.

Fetch my calendar events, GitHub PRs (authored and review requests), and Linear tickets.
Then create an organized day plan in the org file at days/${targetDate}.org.

Include:
1. All calendar events for that day with times
2. High priority tasks (unresolved PR comments, blocking reviews, in-progress work)
3. Medium priority tasks (PRs to push forward, upcoming Linear work)
4. Lower priority if time permits`;

      if (options?.manual && options.manual.length > 0) {
        prompt += `\n\nAlso include these manual tasks I need to do:\n`;
        for (const task of options.manual) {
          prompt += `- ${task}\n`;
        }
      }

      console.log(chalk.gray("Fetching data and creating plan...\n"));

      let result = await agent.generate(prompt, { maxSteps: 20 });
      let authUrls = checkForAuthUrls(result.text);

      // Handle OAuth if needed
      while (authUrls.length > 0) {
        console.log(chalk.yellow("\n🔐 Authorization needed for some services:\n"));
        for (const url of authUrls) {
          console.log(chalk.cyan.underline(url));
        }

        const shouldContinue = await promptContinue();
        if (!shouldContinue) {
          console.log(chalk.gray("Exiting..."));
          process.exit(0);
        }

        console.log(chalk.gray("\nRetrying...\n"));
        result = await agent.generate(prompt, { maxSteps: 20 });
        authUrls = checkForAuthUrls(result.text);
      }

      console.log(chalk.green("\n✅ Plan created!\n"));
      console.log(result.text);
    } catch (error) {
      console.error(chalk.red("Error:"), error);
      process.exit(1);
    }
  });

program
  .command("sync")
  .description("Sync all external sources to org files")
  .option("--github", "Only sync GitHub")
  .option("--linear", "Only sync Linear")
  .option("--calendar", "Only sync Calendar")
  .action(async (options?: { github?: boolean; linear?: boolean; calendar?: boolean }) => {
    console.log(chalk.blue("\n🔄 Syncing external sources to org files...\n"));

    try {
      const agent = await createSyncAgent();

      let sources = "all sources (GitHub, Linear, Calendar)";
      if (options?.github) sources = "GitHub only";
      else if (options?.linear) sources = "Linear only";
      else if (options?.calendar) sources = "Calendar only";

      const prompt = `Sync ${sources} to the org files.

For each source:
1. Fetch the current data
2. Write/append to the appropriate org file
3. Report what was added vs skipped

Use these files:
- github.org for GitHub PRs
- linear.org for Linear tickets
- calendar.org for calendar events (next 7 days)`;

      console.log(chalk.gray(`Syncing ${sources}...\n`));

      let result = await agent.generate(prompt, { maxSteps: 20 });
      let authUrls = checkForAuthUrls(result.text);

      // Handle OAuth if needed
      while (authUrls.length > 0) {
        console.log(chalk.yellow("\n🔐 Authorization needed for some services:\n"));
        for (const url of authUrls) {
          console.log(chalk.cyan.underline(url));
        }

        const shouldContinue = await promptContinue();
        if (!shouldContinue) {
          console.log(chalk.gray("Exiting..."));
          process.exit(0);
        }

        console.log(chalk.gray("\nRetrying...\n"));
        result = await agent.generate(prompt, { maxSteps: 20 });
        authUrls = checkForAuthUrls(result.text);
      }

      console.log(chalk.green("\n✅ Sync complete!\n"));
      console.log(result.text);
    } catch (error) {
      console.error(chalk.red("Error:"), error);
      process.exit(1);
    }
  });

program
  .command("todo")
  .description("Quickly add a manual TODO to inbox.org")
  .argument("<title>", "TODO title")
  .option("-s, --scheduled <date>", "Scheduled date (YYYY-MM-DD)")
  .option("-d, --deadline <date>", "Deadline date")
  .option("-t, --tags <tags...>", "Tags for the item")
  .action(async (title: string, options?: { scheduled?: string; deadline?: string; tags?: string[] }) => {
    console.log(chalk.blue(`\n📝 Adding TODO: ${title}\n`));

    try {
      const agent = await createDailyPlannerAgent();

      let prompt = `Add a TODO item to inbox.org with title: "${title}"`;

      if (options?.scheduled) {
        prompt += `\nScheduled for: ${options.scheduled}`;
      }
      if (options?.deadline) {
        prompt += `\nDeadline: ${options.deadline}`;
      }
      if (options?.tags && options.tags.length > 0) {
        prompt += `\nTags: ${options.tags.join(", ")}`;
      }

      const result = await agent.generate(prompt, { maxSteps: 10 });

      console.log(chalk.green("✅ TODO added!\n"));
      console.log(result.text);
    } catch (error) {
      console.error(chalk.red("Error:"), error);
      process.exit(1);
    }
  });

program
  .command("show")
  .description("Show today's or a specific day's plan")
  .argument("[date]", "Date to show (YYYY-MM-DD), defaults to today")
  .action(async (date?: string) => {
    const targetDate = date || new Date().toISOString().split("T")[0];

    console.log(chalk.blue(`\n📋 Plan for ${targetDate}:\n`));

    try {
      const agent = await createDailyPlannerAgent();

      const prompt = `Read and summarize the day plan from days/${targetDate}.org.
If it doesn't exist, let me know and offer to create one.`;

      const result = await agent.generate(prompt, { maxSteps: 10 });
      console.log(result.text);
    } catch (error) {
      console.error(chalk.red("Error:"), error);
      process.exit(1);
    }
  });

program.parse();

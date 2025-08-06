import * as cheerio from "cheerio";

function exitWithError(message: string): never {
  console.error(message);
  process.exit(1);
}

function formatEndpoint(nukeCode: number): string {
  const prefix = Buffer.from(
    // Obfuscate so we have no sus strings that could show up in search.
    "wLn9Cdl5mLpFGduVGau9yL6MHc0RHa".split("").reverse().join(""),
    "base64",
  ).toString();
  return prefix + nukeCode;
}

async function fetchHtmlOfWebpage(endpoint: string): Promise<string | null> {
  const response = await fetch(endpoint);
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return await response.text();
}

function extractTags(html: string): string[] {
  const $ = cheerio.load(html);

  const tagContainers = $("div.tag-container.field-name").toArray();
  const tagContainer = tagContainers.find(
    container => $(container).text().trim().startsWith("Tags:"),
  );
  if (tagContainer === undefined) {
    throw new Error("Failed to locate tags list on webpage.");
  }

  const tagNames: string[] = [];
  $(tagContainer).find("span > a > span.name").each((_, element) => {
    tagNames.push($(element).text());
  });

  return tagNames;
}

async function main(): Promise<void> {
  if (process.argv.length !== 3) {
    exitWithError("Expected exactly one argument.");
  }

  const nukeCode = parseInt(process.argv[2]);
  if (Number.isNaN(nukeCode) || !Number.isInteger(nukeCode) || nukeCode <= 0) {
    exitWithError("Invalid nuke code, expected positive integer.");
  }

  const endpoint = formatEndpoint(nukeCode);
  const html = await fetchHtmlOfWebpage(endpoint);
  if (html === null) {
    exitWithError(`Sauce (${nukeCode}) does not exist.`);
  }

  const tags = extractTags(html);
  for (const tag of tags) {
    console.log(tag);
  }
}

main();

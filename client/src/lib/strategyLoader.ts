/**
 * Strategy Loader — fetches strategies from /strategies/examples/ and /strategies/students/
 * Strategies in /strategies/archived/ are NOT loaded into the game UI.
 */

export interface StrategyEntry {
  id: string;
  name: string;
  file: string;
  style?: string;
  author?: string;
  source: "example" | "student";
  code?: string;
}

export async function loadStrategies(): Promise<StrategyEntry[]> {
  const [examples, students] = await Promise.all([
    loadManifest("/strategies/examples/manifest.json", "example"),
    loadManifest("/strategies/students/manifest.json", "student"),
  ]);

  // Load code for each strategy
  const allStrategies = [...examples, ...students];
  await Promise.all(
    allStrategies.map(async (entry) => {
      const folder = entry.source === "example" ? "examples" : "students";
      try {
        const res = await fetch(`/strategies/${folder}/${entry.file}`);
        if (res.ok) {
          entry.code = await res.text();
        }
      } catch (e) {
        console.warn(`Failed to load strategy: ${entry.file}`, e);
      }
    })
  );

  return allStrategies.filter((s) => s.code);
}

async function loadManifest(
  path: string,
  source: "example" | "student"
): Promise<StrategyEntry[]> {
  try {
    const res = await fetch(path);
    if (!res.ok) return [];
    const data = await res.json();
    return data.map((entry: any) => ({ ...entry, source }));
  } catch (e) {
    console.warn(`Failed to load manifest: ${path}`, e);
    return [];
  }
}

/**
 * Execute a strategy code string and return the strategy function.
 * The code must define a `function strategy(state) { ... }` at the top level.
 */
export function createStrategyFunction(
  code: string
): (state: any) => string {
  try {
    // Wrap in a function that returns the strategy function
    const wrapped = `${code}\nreturn strategy;`;
    const fn = new Function(wrapped);
    return fn();
  } catch (e) {
    console.error("Failed to compile strategy:", e);
    // Return a fallback that just blocks
    return () => "block";
  }
}

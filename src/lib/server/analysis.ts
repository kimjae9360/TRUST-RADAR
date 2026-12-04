import { matchTerms } from "../domain";
export type AnalysisInput = {
  text: string;
  classification: "public" | "internal" | "confidential";
  sourceUrl: string;
};
export interface LlmProvider {
  name: string;
  analyze(input: AnalysisInput): Promise<{
    summary: string;
    evidence: { quote: string; sourceUrl: string }[];
  }>;
}
export async function analyzePublic(
  input: AnalysisInput,
  provider?: LlmProvider,
) {
  if (input.classification !== "public")
    throw new Error(
      "Internal and confidential material cannot be sent to external AI",
    );
  if (!provider)
    return {
      status: "not-configured" as const,
      matchedTerms: matchTerms(input.text),
      summary: null,
    };
  return { status: "complete" as const, ...(await provider.analyze(input)) };
}

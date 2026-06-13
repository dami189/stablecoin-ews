import Anthropic from '@anthropic-ai/sdk';
import { AttestationDataSchema, AttestationData } from './schemas';

const { PDFParse } = require('pdf-parse');

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const EXTRACTION_PROMPT = "Extract data from this stablecoin attestation report. Return ONLY valid JSON with these fields: report_date (YYYY-MM-DD), auditor_name, auditor_opinion (unqualified|qualified|adverse|disclaimer|unknown), total_assets (number), total_liabilities (number), tokens_outstanding (number), composition (object with cash_and_bank_deposits, us_treasury_bills, reverse_repo_agreements, commercial_paper, corporate_bonds, other as percentages 0-100), custodians (array of {name, percentage}), segregation_mentioned (boolean), segregation_details (string or null), extraction_confidence (0-1). Use 0 for missing numbers. No markdown. Document: ";

export async function extractAttestationData(
  pdfBuffer: Buffer
): Promise<AttestationData | null> {
  try {
    const parser = new PDFParse();
    const pdfData = await parser.loadPDF(pdfBuffer);
    const text = pdfData.text;

    console.log("[PDFExtractor] Extracted " + text.length + " chars, sending to Claude...");

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2048,
      temperature: 0,
      messages: [
        {
          role: "user",
          content: EXTRACTION_PROMPT + text.slice(0, 20000),
        },
      ],
    });

    const content = response.content[0];
    if (content.type !== "text") return null;

    let jsonText = content.text.trim();
    jsonText = jsonText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();

    const parsed = JSON.parse(jsonText);
    const validated = AttestationDataSchema.parse(parsed);

    console.log("[PDFExtractor] Success! Confidence: " + validated.extraction_confidence);
    return validated;
  } catch (error) {
    console.error("[PDFExtractor] Extraction failed:", error);
    return null;
  }
}

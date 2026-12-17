import fs from "fs/promises";
import { PDFParse } from "pdf-parse";

//extract txt from pdf

export const extractTextFromPDF = async (filePath) => {
  let parser;
  try {
    const dataBuffer = await fs.readFile(filePath);
    parser = new PDFParse({ data: new Uint8Array(dataBuffer) });
    const result = await parser.getText();

    return { text: result.text, numPages: result.total };
  } catch (error) {
    console.error("Error parsing PDF:", error);
    throw new Error("Failed to parse PDF file");
  } finally {
    if (parser) {
      await parser.destroy();
    }
  }
};

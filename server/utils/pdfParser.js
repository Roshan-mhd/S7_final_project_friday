import { PDFParse } from "pdf-parse";

//extract txt from pdf

export const extractTextFromPDF = async (pdfBuffer) => {
  let parser;
  try {
    parser = new PDFParse({ data: new Uint8Array(pdfBuffer) });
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

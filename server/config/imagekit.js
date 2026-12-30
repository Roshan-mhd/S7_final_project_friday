import { randomUUID } from "node:crypto";
import ImageKit, { toFile } from "@imagekit/nodejs";

let imageKitClient;

const getImageKitConfig = () => {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY?.trim();
  const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT?.trim();

  if (!privateKey || !urlEndpoint) {
    throw new Error(
      "IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT must be configured",
    );
  }

  imageKitClient ??= new ImageKit({ privateKey });
  return { client: imageKitClient, urlEndpoint };
};

export const uploadDocumentFile = async (fileBuffer, userId) => {
  const { client } = getImageKitConfig();
  const fileName = `document-${randomUUID()}.pdf`;
  const uploadedFile = await client.files.upload({
    file: await toFile(fileBuffer, fileName),
    fileName,
    folder: `friday/documents/${userId}`,
    isPrivateFile: true,
    useUniqueFileName: false,
  });

  if (!uploadedFile.fileId || !uploadedFile.filePath) {
    throw new Error("ImageKit upload response did not include file details");
  }

  return {
    fileId: uploadedFile.fileId,
    filePath: uploadedFile.filePath,
  };
};

export const deleteDocumentFile = async (fileId) => {
  const { client } = getImageKitConfig();
  await client.files.delete(fileId);
};

export const downloadDocumentFile = async (filePath) => {
  const { client, urlEndpoint } = getImageKitConfig();
  const signedUrl = client.helper.buildSrc({
    urlEndpoint,
    src: filePath,
    signed: true,
    expiresIn: 60,
  });

  if (!signedUrl) {
    throw new Error("Could not create a signed ImageKit URL");
  }

  const response = await fetch(signedUrl);
  if (!response.ok) {
    throw new Error(`ImageKit file request failed with status ${response.status}`);
  }

  return Buffer.from(await response.arrayBuffer());
};

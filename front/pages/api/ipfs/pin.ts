import type { NextApiRequest, NextApiResponse } from 'next';
import formidable from 'formidable';
import fs from 'fs';
import crypto from 'crypto';
import { PinataSDK } from 'pinata';

// Disable default body parser to handle multipart/form-data
export const config = {
  api: {
    bodyParser: false,
  },
};

const pinata = new PinataSDK({
  pinataJwt: process.env.PINATA_JWT!,
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Parse form data
    const form = formidable({});
    const [fields, files] = await form.parse(req);

    const imageFile = files.image?.[0];
    if (!imageFile) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const metadataStr = fields.metadata?.[0];
    const arcType = fields.arcType?.[0];
    const isTokenLogo = fields.isTokenLogo?.[0] === 'true';

    // For token logos, we only need to pin the image
    if (isTokenLogo) {
      const imageBuffer = fs.readFileSync(imageFile.filepath);
      const file = new File([imageBuffer], imageFile.originalFilename || 'logo.png', {
        type: imageFile.mimetype || 'image/png',
      });
      const { cid } = await pinata.upload.public.file(file)
      const url = await pinata.gateways.public.convert(cid);
      return res.status(200).json({ imageCid: url });
    }

    // For NFTs, continue with metadata
    if (!metadataStr || !arcType) {
      return res.status(400).json({ error: 'Missing metadata or arcType' });
    }

    const metadata = JSON.parse(metadataStr);

    // Read image file
    const imageBuffer = fs.readFileSync(imageFile.filepath);

    // Calculate SHA-256 hash for ARC-19
    let sha256Bytes: string | undefined;
    if (arcType === 'arc19') {
      const hash = crypto.createHash('sha256').update(imageBuffer).digest('hex');
      sha256Bytes = hash;
    }

    // Pin image to IPFS
    const file = new File([imageBuffer], imageFile.originalFilename || 'image.png', {
      type: imageFile.mimetype || 'image/png',
    });
    const { cid } = await pinata.upload.public.file(file)
    const imageCid = await pinata.gateways.public.convert(cid);

    // Create ARC-3 or ARC-19 metadata
    interface NFTMetadata {
      name: string;
      description: string;
      image: string;
      image_integrity?: string;
      image_mimetype: string;
      properties: Record<string, string | number>;
    }

    const nftMetadata: NFTMetadata = {
      name: metadata.name,
      description: metadata.description,
      image: imageCid,
      image_integrity: sha256Bytes ? `sha256-${sha256Bytes}` : undefined,
      image_mimetype: imageFile.mimetype || 'image/png',
      properties: {},
    };

    // Add traits if provided
    if (metadata.traits && Array.isArray(metadata.traits) && metadata.traits.length > 0) {
      nftMetadata.properties = metadata.traits.reduce((acc: Record<string, string | number>, trait: { trait_type: string; value: string | number }) => {
        acc[trait.trait_type] = trait.value;
        return acc;
      }, {});
    }

    // Remove undefined fields
    Object.keys(nftMetadata).forEach((key) => {
      if (nftMetadata[key] === undefined) {
        delete nftMetadata[key];
      }
    });

    // Pin metadata JSON to IPFS
    const { cid: cid2 } = await pinata.upload.public.json(nftMetadata)
    const metadataCid = await pinata.gateways.public.convert(cid2);

    // Clean up temp file
    fs.unlinkSync(imageFile.filepath);

    return res.status(200).json({
      imageCid: imageCid,
      metadataCid,
      sha256Bytes,
    });
  } catch (error) {
    console.error('IPFS pinning error:', error);
    const message = error instanceof Error ? error.message : 'Failed to pin to IPFS';
    return res.status(500).json({ error: message });
  }
}

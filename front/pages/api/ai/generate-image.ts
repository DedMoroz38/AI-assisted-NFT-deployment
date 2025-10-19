import type { NextApiRequest, NextApiResponse } from 'next';
import OpenAI from 'openai';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { prompt, style, history } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

    if (!OPENAI_API_KEY) {
      return res.status(500).json({ error: 'OpenAI API not configured' });
    }

    const openai = new OpenAI({
      apiKey: OPENAI_API_KEY,
    });

    // Build enhanced prompt with history context
    let enhancedPrompt = prompt;
    
    // If there's history, add it as context to improve generation
    if (history && Array.isArray(history) && history.length > 0) {
      const historyContext = history
        .slice(-3) // Use only last 3 prompts to avoid token limits
        .map((h, i) => `Previous request ${i + 1}: ${h}`)
        .join('. ');
      
      enhancedPrompt = `${historyContext}. Current request: ${prompt}. Generate an image that builds upon or relates to the previous context.`;
    }
    
    // Add style if provided
    if (style) {
      enhancedPrompt = `${enhancedPrompt}, style: ${style}`;
    }

    // Generate image using DALL-E 3 with b64_json format
    const response = await openai.images.generate({
      model: 'dall-e-3',
      prompt: enhancedPrompt,
      n: 1,
      size: '1024x1024',
      quality: 'standard',
      response_format: 'b64_json',
    });

    const b64Json = response.data[0]?.b64_json;

    if (!b64Json) {
      throw new Error('No image data returned from OpenAI');
    }

    // Return base64 image data with data URL format for easy display
    const imageDataUrl = `data:image/png;base64,${b64Json}`;

    // Expected response format:
    // { imageDataUrl: string, b64Json: string }

    return res.status(200).json({
      imageDataUrl,
      b64Json,
    });
  } catch (error) {
    console.error('AI image generation error:', error);
    const message = error instanceof Error ? error.message : 'Failed to generate image';
    return res.status(500).json({ error: message });
  }
}

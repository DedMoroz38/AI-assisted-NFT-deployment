/**
 * Extracts the latest image generation prompt from localStorage chat history
 *
 * The chat history format is:
 * user: fill the fields
 * agent: The fields have been filled.
 * user: can you name the traits please
 * agent: The traits for the NFT are 'Trait 1' and 'Trait 2'.
 * user: Generate a futuristic cyberpunk city at sunset
 * agent: Image generated
 *
 * This function finds the last user message before "Image generated" response
 */
export function extractImagePromptFromLocalStorage(): string | null {
    const raw = localStorage.getItem('chatMessageHistory');
    console.log(1001, raw);

    if (!raw) {
        console.warn('No chat history found in localStorage');
        return null;
    }

    // Normalize escaped or slashed newlines to real newlines
    const text = raw.replace(/\\n|\/n/g, '\n');

    // Find all blocks that start with "user:" and end right before the next "agent:" (or end of string)
    const re = /user:\s*([\s\S]*?)(?=\n\s*agent:|$)/gi;
    let match: RegExpExecArray | null;
    let lastUserMsg: string | null = null;

    while ((match = re.exec(text)) !== null) {
        lastUserMsg = match[1].trim();
    }

    console.log("lastUserMsg:", lastUserMsg)

    return lastUserMsg && lastUserMsg.length > 0 ? lastUserMsg : null;
}


/**
 * Alternative method: Extract from imagePromptHistory if available
 * This is a backup method that uses the imagePromptHistory array stored separately
 */
export function extractLatestImagePromptFromHistory(): string | null {
  try {
    const imageHistoryStr = localStorage.getItem('imagePromptHistory');

    console.log('Extracted image prompt:', imageHistoryStr);

    if (!imageHistoryStr) {
      return null;
    }

    const imageHistory = JSON.parse(imageHistoryStr);

    if (Array.isArray(imageHistory) && imageHistory.length > 0) {
      // Return the last prompt from the history
      return imageHistory[imageHistory.length - 1];
    }

    return null;
  } catch (error) {
    console.error('Error extracting prompt from imagePromptHistory:', error);
    return null;
  }
}

/**
 * Main function that tries both methods to extract the prompt
 */
export function getImageGenerationPrompt(): string {
  // Fallback to parsing chat history
  const promptFromChat = extractImagePromptFromLocalStorage();
  console.log('promptFromChat:', promptFromChat);
  if (promptFromChat) {
    return promptFromChat;
  }

  // Default fallback
  return 'AI Generated NFT';
}